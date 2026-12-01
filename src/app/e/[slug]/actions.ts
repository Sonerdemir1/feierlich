"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { clientIp, rateLimited, MINUTE } from "@/lib/rate-limit";
import { validateMediaFile, saveEventMedia, mediaKindFromMime } from "@/lib/uploads";
import { aiTranslateConfigured, detectAndTranslate } from "@/lib/ai-translate";
import { AI_CONSENT_TEXT_VERSION, revokeAiConsent } from "@/lib/ai-consent";
import { moderateMediaContent } from "@/lib/ai-moderation";
import { ADDONS_FOR_FEATURES, eventHasFeature } from "@/lib/event-features";

// Serverseitige Tier-Sperre fuer Sitzplan-Suche/Gaestebuch/Galerie (siehe
// event-features.ts) — die Sichtbarkeit der Abschnitte auf der Seite selbst
// ist bereits ueber isModuleOn()+eventHasFeature() in page.tsx gesperrt,
// dieser Check verhindert zusaetzlich ein direktes, am UI vorbei gesendetes
// POST gegen die jeweilige Action. redirectTo ist bewusst dieselbe Adresse,
// zu der die Aktion sonst auch weiterleiten wuerde — ohne die Aktion
// tatsaechlich auszufuehren.
async function requireEventFeature(eventId: string, featureKey: string, redirectTo: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { order: { select: { status: true, package: { select: { features: true } } } }, addOns: ADDONS_FOR_FEATURES },
  });
  if (!eventHasFeature(event ?? { order: null }, featureKey)) {
    redirect(redirectTo);
  }
}

// Gaeste duerfen nur auf veroeffentlichten Seiten schreiben und lesen (der
// Gastgeber auch vorher, zum Testen). Die Grenzen sind grosszuegig, weil im
// Saal viele Gaeste denselben Internetanschluss teilen.
async function isOpenForGuests(eventId: string): Promise<boolean> {
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { status: true, ownerId: true } });
  if (!event) return false;
  if (event.status === "PUBLISHED") return true;
  const session = await auth();
  return session?.user?.id === event.ownerId;
}

async function requireGuestAccess(eventId: string, slug: string, action: string, maxPer10Min: number) {
  const tooMany = rateLimited(`guest:${action}:${eventId}:${await clientIp()}`, maxPer10Min, 10 * MINUTE);
  if (tooMany || !(await isOpenForGuests(eventId))) redirect(`/e/${slug}`);
}

export async function submitRsvp(eventId: string, slug: string, formData: FormData) {
  await requireGuestAccess(eventId, slug, "rsvp", 60);
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  if (!name) redirect(`/e/${slug}?rsvp=error`);

  // Drei Zustaende statt nur Ja/Nein — "Noch unsicher" nutzt den bereits
  // vorhandenen RsvpStatus.PENDING (bisher nur als impliziter Default vor
  // jeder Antwort genutzt, jetzt auch aktiv waehlbar).
  const attendingRaw = String(formData.get("attending") ?? "yes");
  const status = attendingRaw === "no" ? "NO" : attendingRaw === "unsure" ? "PENDING" : "YES";
  const countRaw = Number(formData.get("count") ?? 1);
  const count = Number.isFinite(countRaw) && countRaw > 0 ? Math.min(countRaw, 20) : 1;
  const message = String(formData.get("message") ?? "").trim().slice(0, 1000) || null;

  // Nie den rohen String uebernehmen — nur echte Hauptgang-Namen dieses
  // Events akzeptieren, sonst koennte ein manipuliertes Formular beliebigen
  // Text in menuChoice schreiben.
  const menuChoiceRaw = String(formData.get("menuChoice") ?? "").trim();
  const menuChoice = menuChoiceRaw
    ? (await prisma.menuItem.findFirst({ where: { eventId, course: "MAIN", name: menuChoiceRaw } }))?.name ?? null
    : null;

  const guest = await prisma.guest.create({
    data: { eventId, firstName: name, invitedCount: count },
  });
  await prisma.rSVP.create({
    data: {
      guestId: guest.id,
      status,
      attendingCount: status === "YES" ? count : null,
      message,
      menuChoice,
      respondedAt: new Date(),
    },
  });

  revalidatePath(`/e/${slug}`);
  redirect(`/e/${slug}?rsvp=success`);
}

export async function findSeat(eventId: string, slug: string, formData: FormData) {
  await requireGuestAccess(eventId, slug, "seat", 200);
  await requireEventFeature(eventId, "seating", `/e/${slug}#sitzplatz`);

  const name = String(formData.get("seatName") ?? "").trim().slice(0, 80);
  if (!name) redirect(`/e/${slug}#sitzplatz`);

  // `contains` statt exakter Treffer, damit Tippfehler/Teilnamen noch
  // funktionieren — bei mehreren passenden Gaesten (z.B. "Anna" matcht
  // sowohl "Anna" als auch "Anna-Lena") aber NIE einfach den ersten
  // nehmen: das koennte den falschen Tisch zeigen. Stattdessen um einen
  // vollstaendigeren Namen bitten. `take: 2` reicht, um "mehr als einer"
  // festzustellen, ohne alle Treffer zu laden.
  const matches = await prisma.guest.findMany({
    where: { eventId, firstName: { contains: name } },
    include: { seat: { include: { table: true } } },
    take: 2,
  });
  if (matches.length > 1) redirect(`/e/${slug}?seat=ambiguous#sitzplatz`);

  const guest = matches[0];
  const result = guest?.seat ? encodeURIComponent(guest.seat.table.name) : "notfound";
  redirect(`/e/${slug}?seat=${result}#sitzplatz`);
}

export async function uploadGalleryPhoto(eventId: string, slug: string, formData: FormData) {
  await requireGuestAccess(eventId, slug, "upload", 300);
  await requireEventFeature(eventId, "gallery", `/e/${slug}#galerie`);

  const file = formData.get("file");
  const error = validateMediaFile(file);
  if (error) redirect(`/e/${slug}?galleryError=${error}#galerie`);

  const { url, mimeType, sizeBytes } = await saveEventMedia(eventId, file as File);

  // tableId kommt aus einem versteckten Formularfeld — im Browser
  // manipulierbar, daher hier erneut gegen das eigene Event geprueft statt
  // blind uebernommen (sonst liesse sich fremden Events eine tableId
  // unterschieben).
  const tableIdRaw = String(formData.get("tableId") ?? "").trim();
  const table = tableIdRaw ? await prisma.table.findFirst({ where: { id: tableIdRaw, eventId } }) : null;

  // DSGVO-Einwilligung zur KI-Verarbeitung (siehe lib/ai-consent.ts) — beide
  // Haekchen unabhaengig, standardmaessig NICHT angehakt (Checkbox fehlt im
  // FormData = "aus", HTML-Standardverhalten). Wird bei JEDEM Upload
  // gesetzt, auch wenn beide Haekchen leer bleiben (Koppelungsverbot: der
  // Upload selbst haengt nie von diesen beiden Feldern ab) — aiConsentGivenAt
  // dokumentiert dann, dass die Wahl vorgelegt und bewusst nicht erteilt wurde.
  const aiConsentGeneral = formData.get("aiConsentGeneral") === "on";
  const aiConsentFace = formData.get("aiConsentFace") === "on";
  const mediaType = mediaKindFromMime(mimeType);

  // Inhalts-Moderation (Schritt B) laeuft nur bei erteilter Einwilligung UND
  // nur fuer Fotos (siehe moderateMediaContent()-Kommentar zu Videos) — der
  // Status steht schon HIER auf "pending", nicht erst nach dem eigentlichen
  // API-Aufruf, damit ein sofortiger Fehler (Anforderung 9) den Datensatz
  // korrekt auf "pending" stehen laesst statt auf null.
  const willModerate = aiConsentGeneral && mediaType === "IMAGE";

  // Kein Name im Upload-Formular selbst (Ziel: maximal drei Beruehrungen
  // vom QR-Scan bis zum hochgeladenen Foto, ohne Pflichtfeld) — die
  // mediaId geht mit in den Redirect, damit setUploaderName() den Namen
  // danach optional nachtragen kann, siehe Erfolgs-Zustand weiter unten
  // auf der Seite.
  const media = await prisma.media.create({
    data: {
      eventId,
      tableId: table?.id,
      type: mediaType,
      url,
      mimeType,
      sizeBytes,
      status: "PENDING",
      aiConsentGeneral,
      aiConsentFace,
      aiConsentGivenAt: new Date(),
      aiConsentTextVersion: AI_CONSENT_TEXT_VERSION,
      moderationCheckStatus: willModerate ? "pending" : null,
    },
  });
  await prisma.galleryItem.create({ data: { eventId, mediaId: media.id, status: "PENDING" } });

  // Bewusst NICHT awaited — der Gast soll sein Foto sofort sehen, ohne auf
  // die KI-Pruefung zu warten (Anforderung 1). Laeuft im Hintergrund weiter,
  // auch nachdem redirect() unten die Antwort ausgeloest hat (dieser Prozess
  // ist ein dauerhaft laufender Node-Server, kein Kurzzeit-Serverless-
  // Handler, der sofort nach der Antwort beendet wuerde).
  if (willModerate) moderateMediaContent(media.id).catch((err) => console.error("[ai-moderation] Hintergrund-Aufruf fehlgeschlagen:", err));

  revalidatePath(`/e/${slug}`);
  redirect(`/e/${slug}?gallery=success&mediaId=${media.id}#galerie`);
}

// Nachtraeglicher, komplett optionaler Name-Eintrag NACH dem Hochladen —
// siehe uploadGalleryPhoto oben. Leerer Name ist kein Fehler, einfach
// zurueck zum Erfolgs-Zustand ohne mediaId (kein erneutes Nachtragen beim
// Zurueck-Navigieren/Neuladen moeglich).
export async function setUploaderName(eventId: string, slug: string, formData: FormData) {
  const mediaId = String(formData.get("mediaId") ?? "").trim();
  const uploaderName = String(formData.get("uploaderName") ?? "").trim().slice(0, 80);

  if (mediaId && uploaderName) {
    const media = await prisma.media.findFirst({ where: { id: mediaId, eventId } });
    if (media) await prisma.media.update({ where: { id: mediaId }, data: { uploaderName } });
  }

  revalidatePath(`/e/${slug}`);
  redirect(`/e/${slug}?gallery=success#galerie`);
}

// Widerruf der KI-Einwilligung (siehe lib/ai-consent.ts) — nur im selben
// Erfolgs-Zustand direkt nach dem eigenen Upload erreichbar (mediaId kommt
// aus dem Redirect von uploadGalleryPhoto), da Gaeste kein Login haben und
// es keine andere Moeglichkeit gibt, "mein eigenes Foto" wiederzuerkennen —
// gleiche Einschraenkung wie beim nachtraeglichen Namens-Eintrag oben. Das
// Foto selbst bleibt sichtbar, nur die beiden KI-Haekchen werden
// zurueckgesetzt (Koppelungsverbot gilt auch beim Widerruf: kein Foto wird
// geloescht).
export async function revokeGalleryMediaConsent(eventId: string, slug: string, formData: FormData) {
  const mediaId = String(formData.get("mediaId") ?? "").trim();
  if (mediaId) {
    const media = await prisma.media.findFirst({ where: { id: mediaId, eventId } });
    if (media) await revokeAiConsent(mediaId);
  }

  revalidatePath(`/e/${slug}`);
  redirect(`/e/${slug}?gallery=success#galerie`);
}

// Anders als die Actions oben: werden aus einer interaktiven Client-
// Komponente (PhotoTagger) per useTransition aufgerufen, nicht aus einem
// <form action={...}> ohne JS. Ein redirect() wuerde dort das optimistische
// Update im Client-State durch einen vollen Reload wieder ueberschreiben —
// daher hier bewusst ein einfaches Ergebnisobjekt statt redirect()/throw().
export type PhotoTagResult = { success: true } | { success: false; error: string };

export async function addPhotoTag(mediaId: string, guestId: string): Promise<PhotoTagResult> {
  const media = await prisma.media.findUnique({ where: { id: mediaId }, include: { event: true } });
  if (!media || !media.event) return { success: false, error: "Foto nicht gefunden." };
  const { slug } = media.event;
  if (rateLimited(`guest:tag:${await clientIp()}`, 300, 10 * MINUTE) || !(await isOpenForGuests(media.event.id))) {
    return { success: false, error: "Das ist gerade nicht möglich." };
  }

  const guest = await prisma.guest.findUnique({ where: { id: guestId } });
  if (!guest || guest.eventId !== media.eventId) {
    return { success: false, error: "Gast gehört nicht zu diesem Event." };
  }

  try {
    await prisma.photoTag.create({ data: { mediaId, guestId } });
  } catch {
    return { success: false, error: "Markierung konnte nicht gespeichert werden." };
  }

  revalidatePath(`/e/${slug}#galerie`);
  return { success: true };
}

export async function removePhotoTag(mediaId: string, guestId: string): Promise<PhotoTagResult> {
  const media = await prisma.media.findUnique({ where: { id: mediaId }, include: { event: true } });
  if (!media || !media.event) return { success: false, error: "Foto nicht gefunden." };
  const { slug } = media.event;
  if (rateLimited(`guest:tag:${await clientIp()}`, 300, 10 * MINUTE) || !(await isOpenForGuests(media.event.id))) {
    return { success: false, error: "Das ist gerade nicht möglich." };
  }

  try {
    await prisma.photoTag.delete({ where: { mediaId_guestId: { mediaId, guestId } } });
  } catch {
    return { success: false, error: "Markierung konnte nicht entfernt werden." };
  }

  revalidatePath(`/e/${slug}#galerie`);
  return { success: true };
}

// Gaestelisten sind ueberschaubar (typischerweise unter 300 Personen) —
// eine einfache sortierte Liste reicht, das Filtern nach Tipp-Eingabe
// passiert clientseitig in der Tagging-Komponente statt per serverseitiger
// Suche mit Debounce.
export async function getEventGuestsForTagging(eventId: string) {
  // Die Gaesteliste ist persoenlich: nur bei offener Seite mit Foto-Galerie.
  if (rateLimited(`guest:list:${await clientIp()}`, 300, 10 * MINUTE) || !(await isOpenForGuests(eventId))) return [];
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { order: { select: { status: true, package: { select: { features: true } } } }, addOns: ADDONS_FOR_FEATURES },
  });
  if (!event || !eventHasFeature(event, "gallery")) return [];
  return prisma.guest.findMany({
    where: { eventId },
    select: { id: true, firstName: true, groupLabel: true },
    orderBy: { firstName: "asc" },
  });
}

export async function submitGuestbookEntry(eventId: string, slug: string, formData: FormData) {
  await requireGuestAccess(eventId, slug, "guestbook", 60);
  await requireEventFeature(eventId, "guestbook", `/e/${slug}#gaestebuch`);

  const authorName = String(formData.get("authorName") ?? "").trim().slice(0, 80);
  const message = String(formData.get("message") ?? "").trim().slice(0, 1000) || null;
  if (!authorName) redirect(`/e/${slug}?guestbookError=no-name#gaestebuch`);

  const file = formData.get("file");
  let mediaId: string | undefined;
  if (file instanceof File && file.size > 0) {
    const error = validateMediaFile(file);
    if (error) redirect(`/e/${slug}?guestbookError=${error}#gaestebuch`);
    const { url, mimeType, sizeBytes } = await saveEventMedia(eventId, file);
    const media = await prisma.media.create({
      data: { eventId, type: mediaKindFromMime(mimeType), url, mimeType, sizeBytes, uploaderName: authorName, status: "PENDING" },
    });
    mediaId = media.id;
  }

  // Best-effort: Sprache erkennen + ins Deutsche uebersetzen, damit alle
  // Familienmitglieder (tuerkisch-/kurdisch-/deutschsprachig) mitlesen
  // koennen. Scheitert die Uebersetzung (oder ist kein Key konfiguriert),
  // wird die Einreichung trotzdem ganz normal gespeichert — nie blockieren.
  let detectedLanguage: string | null = null;
  let translatedMessage: string | null = null;
  if (message && aiTranslateConfigured) {
    try {
      const translation = await detectAndTranslate(message);
      detectedLanguage = translation.detectedLanguage;
      translatedMessage = translation.translatedText;
    } catch {
      // stumm ignorieren — Original-Nachricht wird trotzdem gespeichert
    }
  }

  await prisma.guestbookEntry.create({
    data: { eventId, authorName, message, mediaId, detectedLanguage, translatedMessage, status: "PENDING" },
  });

  revalidatePath(`/e/${slug}`);
  redirect(`/e/${slug}?guestbook=success#gaestebuch`);
}

// Anders als Gaestebuch/Galerie werden Musikwuensche nie oeffentlich an
// andere Gaeste zurueckgegeben (siehe Sektion in page.tsx) — deshalb kein
// ModerationStatus noetig, Loeschen im Dashboard ist der einzige (und
// ausreichende) Hebel, da nur der Organisator die Liste je zu sehen bekommt.
export async function submitMusicRequest(eventId: string, slug: string, formData: FormData) {
  await requireGuestAccess(eventId, slug, "music", 60);
  const guestName = String(formData.get("guestName") ?? "").trim().slice(0, 80);
  const song = String(formData.get("song") ?? "").trim().slice(0, 160);
  const artist = String(formData.get("artist") ?? "").trim().slice(0, 160);
  const message = String(formData.get("message") ?? "").trim().slice(0, 500) || null;

  if (!guestName) redirect(`/e/${slug}?musicError=no-name#musikwuensche`);
  if (!song || !artist) redirect(`/e/${slug}?musicError=no-song#musikwuensche`);

  await prisma.musicRequest.create({ data: { eventId, guestName, song, artist, message } });

  revalidatePath(`/e/${slug}`);
  redirect(`/e/${slug}?music=success#musikwuensche`);
}

// Gast bestaetigt den eigenen Check-in ueber seinen persoenlichen Link
// (?g=<inviteToken>) — das Personal an der Tuer scannt das QR-Bild dieses
// Links mit der normalen Handy-Kamera, landet hier, tippt einmal.
export async function confirmCheckIn(eventId: string, slug: string, guestId: string) {
  await requireGuestAccess(eventId, slug, "checkin", 300);
  const guest = await prisma.guest.findUnique({ where: { id: guestId } });
  if (!guest || guest.eventId !== eventId) redirect(`/e/${slug}`);

  // @@unique auf guestId in CheckIn — bereits-eingecheckt-Fall einfach
  // ignorieren statt einen Fehler zu zeigen (z.B. doppelt gescannt).
  await prisma.checkIn.upsert({
    where: { guestId },
    update: {},
    create: { eventId, guestId },
  });

  revalidatePath(`/e/${slug}`);
  redirect(`/e/${slug}?g=${guest.inviteToken}`);
}

// Ausweichweg fuers Personal ohne den persoenlichen Link des Gasts zur
// Hand (z.B. Gast hat sein Handy nicht dabei) — Namenssuche, gleiches
// Muster wie findSeat(), nur ueber den dedizierten CHECK_IN-QR-Code
// erreichbar (?checkin=staff), nicht an isOwner gekoppelt.
export async function checkInGuestByName(eventId: string, slug: string, formData: FormData) {
  await requireGuestAccess(eventId, slug, "checkin", 300);
  const name = String(formData.get("checkinName") ?? "").trim().slice(0, 80);
  if (!name) redirect(`/e/${slug}?checkin=staff`);

  // Gleiche Absicherung wie in findSeat() oben: bei mehreren passenden
  // Gaesten nicht blind den ersten einchecken (koennte die falsche
  // Person sein), sondern nach einem vollstaendigeren Namen fragen.
  const matches = await prisma.guest.findMany({ where: { eventId, firstName: { contains: name } }, take: 2 });
  if (matches.length > 1) redirect(`/e/${slug}?checkin=staff&result=ambiguous`);

  const guest = matches[0];
  if (!guest) redirect(`/e/${slug}?checkin=staff&result=notfound`);

  await prisma.checkIn.upsert({ where: { guestId: guest.id }, update: {}, create: { eventId, guestId: guest.id } });

  revalidatePath(`/e/${slug}`);
  redirect(`/e/${slug}?checkin=staff&result=${encodeURIComponent(guest.firstName)}`);
}
