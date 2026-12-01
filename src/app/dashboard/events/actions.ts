"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { validateImageFile, saveEventImage, validateVideoFile, validateAudioFile, saveEventMedia, saveEventAudio } from "@/lib/uploads";
import { putObject, readObject } from "@/lib/storage";
import { removeImageBackground } from "@/lib/background-removal";
import { generateAiDesignImage, AI_DESIGN_ADDON_KEY, AI_DESIGN_ATTEMPT_QUOTA } from "@/lib/ai-design";
import { generateInvitationCopy } from "@/lib/ai-text";
import { generateSpeechAudio } from "@/lib/ai-audio-tts";
import { AiBudgetExceededError } from "@/lib/ai-budget-constants";
import { stripe, CHECKOUT_PAYMENT_METHOD_TYPES } from "@/lib/stripe";
import { markEventAddOnPaid } from "@/lib/checkout-fulfillment";
import { buildDesignUpdate } from "@/lib/design-style";
import { ADDONS_FOR_FEATURES, eventHasFeature, hasPaidPhotoAddOn } from "@/lib/event-features";
import { lookKeyFrom, lookOnlyStyleJson } from "@/lib/looks";

const REFERRAL_COOKIE = "ref_partner";

// Ordnet einen Kunden bei seinem ersten Event dem Partner zu, ueber
// dessen Empfehlungslink (/p/<slug>) er gekommen ist. Einmalig: ein
// bereits zugeordneter Kunde behaelt seinen Partner dauerhaft.
async function attachReferralPartner(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (user?.partnerId) return;

  const jar = await cookies();
  const slug = jar.get(REFERRAL_COOKIE)?.value;
  if (!slug) return;

  const partner = await prisma.partner.findUnique({ where: { slug } });
  if (!partner) return;

  await prisma.user.update({ where: { id: userId }, data: { partnerId: partner.id } });
}

function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || "event"}-${suffix}`;
}

function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function requireOwnedEvent(eventId: string) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.ownerId !== session.user.id) {
    throw new Error("Event nicht gefunden oder kein Zugriff.");
  }
  return { session, event };
}

export async function createEvent(formData: FormData) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const title = String(formData.get("title") ?? "").trim();
  const eventTypeId = String(formData.get("eventTypeId") ?? "");
  const templateId = String(formData.get("templateId") ?? "");
  const eventDate = String(formData.get("eventDate") ?? "");
  const eventTime = String(formData.get("eventTime") ?? "").trim() || null;
  const locationName = String(formData.get("locationName") ?? "").trim() || null;
  const locationAddress = String(formData.get("locationAddress") ?? "").trim() || null;
  const locationLatRaw = formData.get("locationLat");
  const locationLngRaw = formData.get("locationLng");
  const locationLat = locationLatRaw ? Number(locationLatRaw) : null;
  const locationLng = locationLngRaw ? Number(locationLngRaw) : null;
  const description = String(formData.get("description") ?? "").trim() || null;

  const look = lookKeyFrom(formData.get("look"));

  if (!title || !eventTypeId || !templateId || !eventDate) {
    throw new Error("Bitte Eventtyp, Template, Titel und Datum ausfüllen.");
  }

  await attachReferralPartner(session.user.id);

  const event = await prisma.event.create({
    data: {
      title,
      slug: slugify(title),
      eventTypeId,
      templateId,
      eventDate: new Date(eventDate),
      eventTime,
      locationName,
      locationAddress,
      locationLat,
      locationLng,
      description,
      styleJson: look ? JSON.stringify({ look }) : null,
      ownerId: session.user.id,
    },
  });

  redirect(`/dashboard/events/${event.id}`);
}

// Wird direkt (nicht per <form action>) aus NewEventWizard.tsx aufgerufen,
// waehrend das Event noch gar nicht existiert — daher kein eventId/
// AiTextAttempt-Kontingent wie beim spaeteren Text-Assistenten, nur ein
// einfacher eingeloggt-Check. Gibt ein diskriminiertes Ergebnis zurueck
// statt den Fehler einfach durchzuwerfen — Next.js reicht Fehlermeldungen
// aus Server Actions nicht zuverlaessig unveraendert an den Client durch,
// daher hier dasselbe { ok, error }-Muster wie die JSON-Routen
// (suggest-description/route.ts), damit der Aufrufer die Budget-
// Ueberschreitung von einem echten Fehler unterscheiden kann.
export async function suggestEventDescription(
  input: { names: string; eventType: string; keyDetails: string }
): Promise<{ ok: true; description: string } | { ok: false; error: "budget" | "failed" }> {
  const session = await auth();
  if (!session?.user) throw new Error("Nicht angemeldet.");

  try {
    const result = await generateInvitationCopy({ names: input.names, eventType: input.eventType, tone: "herzlich-leger", keyDetails: input.keyDetails });
    return { ok: true, description: result.description };
  } catch (err) {
    if (err instanceof AiBudgetExceededError) return { ok: false, error: "budget" };
    return { ok: false, error: "failed" };
  }
}

export async function uploadCoverImage(eventId: string, formData: FormData) {
  const { event } = await requireOwnedEvent(eventId);

  const file = formData.get("file");
  const error = validateImageFile(file);
  if (error) redirect(`/dashboard/events/${eventId}?error=${error}`);

  const { url, mimeType, sizeBytes } = await saveEventImage(eventId, file as File);

  // Eigene Uploads des Gastgebers sind sofort freigegeben; Gaeste-Uploads
  // starten dagegen mit status: PENDING zur Moderation (siehe Gaestebuch/
  // Galerie-Actions).
  const media = await prisma.media.create({
    data: { eventId, type: "IMAGE", url, mimeType, sizeBytes, status: "APPROVED" },
  });
  await prisma.event.update({ where: { id: eventId }, data: { coverImageId: media.id } });

  // Fehlte hier bisher (im Unterschied zu z.B. uploadEnvelopeVideo direkt
  // darunter) — ohne diesen Aufruf blieb die oeffentliche Event-Seite nach
  // einem Titelbild-Upload in bestimmten Faellen ungueltig zwischengespeichert
  // (Next.js Router Cache bei clientseitiger Navigation dorthin). Live als Teil
  // der Titelbild-Vorschau-Fehlersuche gefunden.
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

// Video statt der Standard-Umschlag-Animation — beim Antippen spielt das
// Video, danach erscheint die eigentliche Einladung (siehe VideoEnvelope.tsx).
export async function uploadEnvelopeVideo(eventId: string, formData: FormData) {
  const { event } = await requireOwnedEvent(eventId);

  const file = formData.get("file");
  const error = validateVideoFile(file);
  if (error) redirect(`/dashboard/events/${eventId}?error=${error}`);

  const { url, mimeType, sizeBytes } = await saveEventMedia(eventId, file as File);
  const media = await prisma.media.create({ data: { eventId, type: "VIDEO", url, mimeType, sizeBytes, status: "APPROVED" } });
  await prisma.event.update({ where: { id: eventId }, data: { envelopeVideoId: media.id } });

  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

export async function removeEnvelopeVideo(eventId: string) {
  const { event } = await requireOwnedEvent(eventId);
  await prisma.event.update({ where: { id: eventId }, data: { envelopeVideoId: null } });
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

// Hintergrundmusik — kein Autoplay (Browser-Policy + respektiert die
// Gaeste), Gaeste schalten sie selbst per Button auf der Einladungsseite ein.
export async function uploadBackgroundMusic(eventId: string, formData: FormData) {
  const { event } = await requireOwnedEvent(eventId);

  const file = formData.get("file");
  const error = validateAudioFile(file);
  if (error) redirect(`/dashboard/events/${eventId}?error=${error}`);

  const { url, mimeType, sizeBytes } = await saveEventAudio(eventId, file as File);
  const media = await prisma.media.create({ data: { eventId, type: "AUDIO", url, mimeType, sizeBytes, status: "APPROVED" } });
  await prisma.event.update({ where: { id: eventId }, data: { backgroundMusicId: media.id } });

  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

export async function removeBackgroundMusic(eventId: string) {
  const { event } = await requireOwnedEvent(eventId);
  await prisma.event.update({ where: { id: eventId }, data: { backgroundMusicId: null } });
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

// Audio-Einladung (Schritt 7) — einmalige Sprachnachricht statt einer
// Endlosschleife, siehe AudioMessagePlayer.tsx. Gleiches Upload-Muster wie
// uploadBackgroundMusic oben, nur ein anderes Zielfeld.
export async function uploadAudioInvitation(eventId: string, formData: FormData) {
  const { event } = await requireOwnedEvent(eventId);

  const file = formData.get("file");
  const error = validateAudioFile(file);
  if (error) redirect(`/dashboard/events/${eventId}?error=${error}`);

  const { url, mimeType, sizeBytes } = await saveEventAudio(eventId, file as File);
  const media = await prisma.media.create({ data: { eventId, type: "AUDIO", url, mimeType, sizeBytes, status: "APPROVED" } });
  await prisma.event.update({ where: { id: eventId }, data: { audioInvitationId: media.id } });

  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

export async function removeAudioInvitation(eventId: string) {
  const { event } = await requireOwnedEvent(eventId);
  await prisma.event.update({ where: { id: eventId }, data: { audioInvitationId: null } });
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

// KI-Alternative zur eigenen Aufnahme (Roadmap-Punkt 4) — liest den
// bestehenden Beschreibungstext (Event.description, gleiche Quelle wie
// der KI-Vorschlag-Button dort) mit einer KI-Stimme vor und setzt das
// Ergebnis in dasselbe audioInvitationId-Feld wie uploadAudioInvitation()
// oben, damit Player/Modul-Schalter/Gast-Seite unveraendert funktionieren.
// Gating ab Premium Plus (Nutzer-Entscheidung: "audio-invitation" wurde
// dafuer zu PREMIUM_PLUS.features hinzugefuegt, siehe seed.ts) ueber
// eventHasFeature() — gleicher Mechanismus wie beim Tier-Gating-Schritt.
export async function generateAudioInvitationSpeech(eventId: string) {
  const { event: ownedEvent } = await requireOwnedEvent(eventId);

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { order: { include: { package: true } } },
  });
  if (!event) throw new Error("Event nicht gefunden.");
  if (!eventHasFeature(event, "audio-invitation")) {
    redirect(`/dashboard/events/${eventId}?error=audio-tts-not-included`);
  }

  const text = (event.description ?? "").trim();
  if (!text) redirect(`/dashboard/events/${eventId}?error=audio-tts-no-description`);

  let audioBytes: Buffer;
  try {
    audioBytes = await generateSpeechAudio(text);
  } catch (err) {
    if (err instanceof AiBudgetExceededError) redirect(`/dashboard/events/${eventId}?error=ai-budget`);
    redirect(`/dashboard/events/${eventId}?error=audio-tts-failed`);
  }

  const url = await putObject(`events/${eventId}/audio-invitation/${randomUUID()}.mp3`, audioBytes, "audio/mpeg");
  const media = await prisma.media.create({
    data: { eventId, type: "AUDIO", url, mimeType: "audio/mpeg", sizeBytes: audioBytes.length, status: "APPROVED" },
  });
  await prisma.event.update({ where: { id: eventId }, data: { audioInvitationId: media.id } });

  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${ownedEvent.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

// Video-Einladung (Schritt 7) — bewusst getrennt vom Umschlag-Video
// (envelopeVideoId), siehe Schema-Kommentar. Gleiches Upload-Muster wie
// uploadEnvelopeVideo oben, nur ein anderes Zielfeld.
export async function uploadVideoMessage(eventId: string, formData: FormData) {
  const { event } = await requireOwnedEvent(eventId);

  const file = formData.get("file");
  const error = validateVideoFile(file);
  if (error) redirect(`/dashboard/events/${eventId}?error=${error}`);

  const { url, mimeType, sizeBytes } = await saveEventMedia(eventId, file as File);
  const media = await prisma.media.create({ data: { eventId, type: "VIDEO", url, mimeType, sizeBytes, status: "APPROVED" } });
  await prisma.event.update({ where: { id: eventId }, data: { videoMessageId: media.id } });

  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

export async function removeVideoMessage(eventId: string) {
  const { event } = await requireOwnedEvent(eventId);
  await prisma.event.update({ where: { id: eventId }, data: { videoMessageId: null } });
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

// Erzeugt aus dem aktuellen Titelbild eine freigestellte Version (remove.bg)
// und setzt sie als neues Titelbild. Das Original bleibt als eigener
// Media-Eintrag erhalten (nicht ueberschrieben) — falls das Ergebnis nicht
// gefaellt, laesst sich einfach ein neues Bild hochladen.
export async function removeCoverImageBackground(eventId: string) {
  await requireOwnedEvent(eventId);

  const event = await prisma.event.findUnique({ where: { id: eventId }, include: { coverImage: true } });
  if (!event?.coverImage) redirect(`/dashboard/events/${eventId}?error=no-cover-image`);

  let freistehend: Buffer;
  try {
    const source = await readObject(event.coverImage.url);
    freistehend = await removeImageBackground(source, event.coverImage.mimeType);
  } catch {
    redirect(`/dashboard/events/${eventId}?error=bg-removal-failed`);
  }

  const url = await putObject(`events/${eventId}/${randomUUID()}.png`, freistehend, "image/png");
  const media = await prisma.media.create({
    data: { eventId, type: "IMAGE", url, mimeType: "image/png", sizeBytes: freistehend.length, status: "APPROVED" },
  });
  await prisma.event.update({ where: { id: eventId }, data: { coverImageId: media.id } });

  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

// Generischer Stripe-Checkout fuer ein beliebiges AddOn (aktuell "ai-design",
// aber genauso fuer z.B. "photo-video-collection" nutzbar) — legt/aktualisiert
// den EventAddOn-Datensatz als PENDING und schickt den Kunden zu Stripe.
// Das Kontingent fuer generateAiDesignForCover() greift erst, sobald der
// Webhook/die Success-Seite den Status auf PAID setzt.
export async function startAddOnCheckout(eventId: string, formData: FormData) {
  const { session, event } = await requireOwnedEvent(eventId);

  const addOnKey = String(formData.get("addOnKey") ?? "");
  const addOn = await prisma.addOn.findUnique({ where: { key: addOnKey } });
  if (!addOn || !addOn.active) redirect(`/dashboard/events/${eventId}?error=ai-design-unavailable`);

  const eventAddOn = await prisma.eventAddOn.upsert({
    where: { eventId_addOnId: { eventId, addOnId: addOn.id } },
    update: {},
    create: { eventId, addOnId: addOn.id, amountCents: addOn.priceCents },
  });

  if (eventAddOn.status === "PAID") redirect(`/dashboard/events/${eventId}`);
  if (formData.get("withdrawalConsent") !== "on") redirect(`/dashboard/events/${eventId}?error=consent-required`);

  // ADMIN-Testkonten (siehe publishEvent) sollen Zusatzpakete freischalten
  // koennen, ohne echtes Geld ueber Stripe zu bewegen — sonst gibt es
  // keine Moeglichkeit, kostenpflichtige Features gefahrlos durchzutesten.
  if (session.user.role === "ADMIN") {
    await markEventAddOnPaid(eventAddOn.id, "test-admin-bypass");
    revalidatePath(`/dashboard/events/${eventId}`);
    redirect(`/dashboard/events/${eventId}`);
  }

  if (!stripe) redirect(`/dashboard/events/${eventId}?error=stripe-not-configured`);

  const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const checkoutSession = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: CHECKOUT_PAYMENT_METHOD_TYPES,
    line_items: [
      {
        price_data: {
          currency: eventAddOn.currency.toLowerCase(),
          product_data: { name: `einladi – ${addOn.name}`, description: `Event: ${event.title}` },
          unit_amount: eventAddOn.amountCents,
        },
        quantity: 1,
      },
    ],
    metadata: { kind: "eventAddOn", eventAddOnId: eventAddOn.id, eventId },
    success_url: `${origin}/dashboard/events/${eventId}/billing/success?session_id={CHECKOUT_SESSION_ID}&kind=eventAddOn`,
    cancel_url: `${origin}/dashboard/events/${eventId}?error=addon-cancelled`,
  });

  if (!checkoutSession.url) {
    throw new Error("Stripe hat keine Checkout-URL zurückgegeben.");
  }

  redirect(checkoutSession.url);
}

// Bearbeitet das aktuelle Titelbild per KI-Prompt (gpt-image-2, Bild-zu-
// Bild) und setzt das Ergebnis als neues Titelbild — gleiches Muster wie
// removeCoverImageBackground(): Original bleibt als eigener Media-Eintrag
// erhalten. Kontingent (AI_DESIGN_ATTEMPT_QUOTA) wird pro Event anhand
// der AiDesignAttempt-Zeilen gezaehlt, unabhaengig vom Zahlungsstatus des
// AddOns, da jeder Versuch echte OpenAI-Kosten verursacht.
export async function generateAiDesignForCover(eventId: string, formData: FormData) {
  await requireOwnedEvent(eventId);

  const prompt = String(formData.get("prompt") ?? "").trim().slice(0, 500);
  if (!prompt) redirect(`/dashboard/events/${eventId}?error=ai-design-no-prompt`);

  const addOn = await prisma.addOn.findUnique({ where: { key: AI_DESIGN_ADDON_KEY } });
  const eventAddOn = addOn
    ? await prisma.eventAddOn.findUnique({ where: { eventId_addOnId: { eventId, addOnId: addOn.id } } })
    : null;
  if (!eventAddOn || eventAddOn.status !== "PAID") redirect(`/dashboard/events/${eventId}?error=ai-design-not-activated`);

  const attemptCount = await prisma.aiDesignAttempt.count({ where: { eventId } });
  if (attemptCount >= AI_DESIGN_ATTEMPT_QUOTA) redirect(`/dashboard/events/${eventId}?error=ai-design-quota`);

  const event = await prisma.event.findUnique({ where: { id: eventId }, include: { coverImage: true } });
  if (!event?.coverImage) redirect(`/dashboard/events/${eventId}?error=no-cover-image`);

  let result: Buffer;
  try {
    const source = await readObject(event.coverImage.url);
    result = await generateAiDesignImage(source, event.coverImage.mimeType, prompt);
  } catch {
    redirect(`/dashboard/events/${eventId}?error=ai-design-failed`);
  }

  const url = await putObject(`events/${eventId}/${randomUUID()}.png`, result, "image/png");
  const media = await prisma.media.create({
    data: { eventId, type: "IMAGE", url, mimeType: "image/png", sizeBytes: result.length, status: "APPROVED" },
  });
  await prisma.aiDesignAttempt.create({ data: { eventId, prompt, resultUrl: url } });
  await prisma.event.update({ where: { id: eventId }, data: { coverImageId: media.id } });

  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

// Module, die per AddOn.moduleKeys an ein kostenpflichtiges Zusatzpaket
// gebunden sind, duerfen nur aktiviert werden, wenn dieses AddOn fuer das
// Event bezahlt ist — sonst liesse sich z.B. "Foto & Video Sammlung"
// (49 EUR) einfach per Haekchen gratis freischalten. Client-seitig blendet
// page.tsx solche Module fuer nicht zahlende Events aus, aber das reicht
// nicht: ohne diese serverseitige Pruefung koennte man das Haekchen per
// manuell nachgebautem POST trotzdem durchschmuggeln.
export async function gatedModuleKeys(eventId: string): Promise<Set<string>> {
  const [event, activeAddOns, paidEventAddOns] = await Promise.all([
    prisma.event.findUnique({ where: { id: eventId }, include: { order: { include: { package: true } } } }),
    prisma.addOn.findMany({ where: { active: true } }),
    prisma.eventAddOn.findMany({ where: { eventId, status: "PAID" } }),
  ]);
  const paidAddOnIds = new Set(paidEventAddOns.map((ea) => ea.addOnId));

  const gated = new Set<string>();
  for (const addOn of activeAddOns) {
    if (paidAddOnIds.has(addOn.id)) continue;
    const keys: string[] = JSON.parse(addOn.moduleKeys || "[]");
    // Ein Modul, das bereits ueber das gebuchte Paket abgedeckt ist (z.B.
    // "gallery" ab Premium Plus), braucht KEIN zusaetzliches AddOn — sonst
    // wird ein bereits bezahltes Feature faelschlich als kostenpflichtiges
    // Zusatzpaket angezeigt (Bestandsaufnahme Punkt B). event kann nur dann
    // fehlen, wenn die Event-ID ungueltig ist — dann bleibt alles gegated,
    // wie bisher (sichere Default-Richtung).
    keys.forEach((k) => {
      if (event && eventHasFeature(event, k)) return;
      gated.add(k);
    });
  }
  return gated;
}

export async function saveModules(eventId: string, formData: FormData) {
  await requireOwnedEvent(eventId);

  const [modules, gated] = await Promise.all([prisma.module.findMany(), gatedModuleKeys(eventId)]);
  const selectedKeys = new Set(formData.getAll("modules").map(String));

  await prisma.$transaction(
    modules.map((m) =>
      prisma.eventModule.upsert({
        where: { eventId_moduleId: { eventId, moduleId: m.id } },
        update: { enabled: !gated.has(m.key) && selectedKeys.has(m.key) },
        create: { eventId, moduleId: m.id, enabled: !gated.has(m.key) && selectedKeys.has(m.key) },
      })
    )
  );

  revalidatePath(`/dashboard/events/${eventId}`);
  redirect(`/dashboard/events/${eventId}?modulesSaved=1`);
}

// Schaltet genau ein Modul an/aus, ohne die anderen anzufassen — im
// Unterschied zu saveModules() (das die komplette Checkbox-Liste als neuen
// Gesamtzustand behandelt und alles Fehlende deaktiviert). Fuer eigene,
// direkt bei der jeweiligen Funktion sitzende Ein/Aus-Schalter, z.B. bei der
// Digitalen Menuekarte, statt eines Umwegs ueber das Modul-Raster weiter
// oben auf der Seite.
export async function toggleModule(eventId: string, moduleKey: string, formData: FormData) {
  await requireOwnedEvent(eventId);

  const gated = await gatedModuleKeys(eventId);
  if (gated.has(moduleKey)) redirect(`/dashboard/events/${eventId}`);

  const mod = await prisma.module.findUnique({ where: { key: moduleKey } });
  if (!mod) redirect(`/dashboard/events/${eventId}`);

  const enabled = formData.get("enabled") === "1";
  await prisma.eventModule.upsert({
    where: { eventId_moduleId: { eventId, moduleId: mod.id } },
    update: { enabled },
    create: { eventId, moduleId: mod.id, enabled },
  });

  revalidatePath(`/dashboard/events/${eventId}`);
  redirect(`/dashboard/events/${eventId}?modulesSaved=1`);
}

// Non-JS-Fallback (progressive enhancement) fuer das Design-Formular —
// der normale Weg ist inzwischen die Live-Sync-Route
// (src/app/dashboard/events/[id]/design/route.ts), die dieselbe
// buildDesignUpdate()-Logik nutzt, aber ohne Redirect/Remount speichert.
export async function saveDesign(eventId: string, formData: FormData) {
  const { event } = await requireOwnedEvent(eventId);

  const { colorOverride, styleJson } = buildDesignUpdate(formData, event.styleJson);
  await prisma.event.update({ where: { id: eventId }, data: { colorOverride, styleJson } });
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

// Look der eigenen Paar-Seite setzen oder wechseln. Uebrige Einstellungen
// im styleJson (z. B. Abschnitts-Reihenfolge) bleiben erhalten.
export async function setEventLook(eventId: string, formData: FormData) {
  const { event } = await requireOwnedEvent(eventId);
  const look = lookKeyFrom(formData.get("look"));
  if (!look) redirect(`/dashboard/events/${eventId}`);
  let style: Record<string, unknown> = {};
  try {
    style = event.styleJson ? JSON.parse(event.styleJson) : {};
  } catch {
    // defektes JSON: neu beginnen
  }
  await prisma.event.update({ where: { id: eventId }, data: { styleJson: JSON.stringify({ ...style, look }) } });
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

export async function resetDesign(eventId: string) {
  const { event } = await requireOwnedEvent(eventId);
  await prisma.event.update({ where: { id: eventId }, data: { colorOverride: null, styleJson: lookOnlyStyleJson(event.styleJson) } });
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}`);
}

// Vorlage jederzeit wechseln, statt nur bei Erstellung festzulegen (siehe
// createEvent oben) — colorOverride/styleJson werden dabei zurueckgesetzt,
// sonst blieben Farben/Schriftart der alten Vorlage haengen, die zur neuen
// nicht mehr passen.
export async function changeTemplate(eventId: string, formData: FormData) {
  const { event } = await requireOwnedEvent(eventId);

  const templateId = String(formData.get("templateId") ?? "").trim();
  if (!templateId || templateId === event.templateId) {
    redirect(`/dashboard/events/${eventId}`);
  }

  const template = await prisma.template.findUnique({ where: { id: templateId } });
  if (!template || template.status !== "ACTIVE") {
    redirect(`/dashboard/events/${eventId}?error=template-not-found`);
  }

  await prisma.event.update({
    where: { id: eventId },
    data: { templateId, colorOverride: null, styleJson: lookOnlyStyleJson(event.styleJson) },
  });
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}?templateSaved=1`);
}

export async function publishEvent(eventId: string) {
  const { session, event } = await requireOwnedEvent(eventId);
  if (event.status === "PUBLISHED") {
    redirect(`/dashboard/events/${eventId}`);
  }

  // Veroeffentlichen macht die Seite oeffentlich erreichbar/teilbar — das
  // darf ohne bezahltes Einladungs-Paket nicht moeglich sein, sonst
  // umgeht man den kompletten Kauf-Flow. ADMIN-Accounts (eigenes Test-
  // Konto) sind ausgenommen, um frei durchtesten zu koennen.
  if (session.user.role !== "ADMIN") {
    const order = await prisma.order.findUnique({ where: { eventId } });
    const addOns = await prisma.eventAddOn.findMany({ where: { eventId }, ...ADDONS_FOR_FEATURES });
    if ((!order || order.status !== "PAID") && !hasPaidPhotoAddOn({ addOns })) {
      redirect(`/dashboard/events/${eventId}?error=payment-required`);
    }
  }

  await prisma.event.update({ where: { id: eventId }, data: { status: "PUBLISHED" } });
  revalidatePath(`/dashboard/events/${eventId}`);
  redirect(`/dashboard/events/${eventId}`);
}

// Eigener Link-Name statt des zufaellig generierten Vorschlags aus
// createEvent (slugify oben) — Kunden-Feedback (Konkurrenz-Screenshot
// "Davetiye Linkinizi Oluşturun") wollte den Link selbst waehlen koennen,
// bevor er geteilt wird.
export async function updateSlug(eventId: string, formData: FormData) {
  const { event } = await requireOwnedEvent(eventId);
  const clean = sanitizeSlug(String(formData.get("slug") ?? ""));

  if (!clean || clean.length < 3) {
    redirect(`/dashboard/events/${eventId}?error=slug-invalid`);
  }
  if (clean === event.slug) {
    redirect(`/dashboard/events/${eventId}`);
  }
  const existing = await prisma.event.findUnique({ where: { slug: clean } });
  if (existing) {
    redirect(`/dashboard/events/${eventId}?error=slug-taken`);
  }

  await prisma.event.update({ where: { id: eventId }, data: { slug: clean } });
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${clean}`);
  redirect(`/dashboard/events/${eventId}?slugSaved=1`);
}

// Bisher liessen sich Titel/Datum/Uhrzeit/Location nur bei der Event-
// Erstellung setzen (oder Untertitel/Beschreibung nur ueber den KI-Text-
// Assistenten ueberschreiben) — kein manueller Weg, einen Tippfehler im
// Titel zu korrigieren oder Datum/Ort nachtraeglich anzupassen. Diese
// Action schliesst genau diese Luecke.
export async function updateEventDetails(eventId: string, formData: FormData) {
  const { event } = await requireOwnedEvent(eventId);

  const title = String(formData.get("title") ?? "").trim();
  const eventDate = String(formData.get("eventDate") ?? "");
  if (!title || !eventDate) {
    redirect(`/dashboard/events/${eventId}?error=details-invalid`);
  }

  const subtitle = String(formData.get("subtitle") ?? "").trim() || null;
  const eventTime = String(formData.get("eventTime") ?? "").trim() || null;
  const locationName = String(formData.get("locationName") ?? "").trim() || null;
  const locationAddress = String(formData.get("locationAddress") ?? "").trim() || null;
  const locationLatRaw = formData.get("locationLat");
  const locationLngRaw = formData.get("locationLng");
  const locationLat = locationLatRaw ? Number(locationLatRaw) : null;
  const locationLng = locationLngRaw ? Number(locationLngRaw) : null;
  const description = String(formData.get("description") ?? "").trim() || null;
  // Leeres Feld = wieder auf Standard zurueck (EventType.name) bzw. Block
  // ausblenden — kein separater "entfernen"-Schalter noetig, das Leeren
  // des Textfelds selbst ist bereits das Entfernen.
  const eventLabel = String(formData.get("eventLabel") ?? "").trim() || null;
  const familyLeft = String(formData.get("familyLeft") ?? "").trim() || null;
  const familyRight = String(formData.get("familyRight") ?? "").trim() || null;

  await prisma.event.update({
    where: { id: event.id },
    data: {
      title,
      subtitle,
      eventDate: new Date(eventDate),
      eventTime,
      locationName,
      locationAddress,
      locationLat,
      locationLng,
      description,
      eventLabel,
      familyLeft,
      familyRight,
    },
  });
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${event.slug}`);
  redirect(`/dashboard/events/${eventId}?detailsSaved=1`);
}

// Bisher gab es im ganzen Projekt (weder Kunden-Dashboard noch Admin-
// Bereich) keine Moeglichkeit, ein Event wieder zu loeschen — gefunden bei
// der Vollstaendigkeitspruefung vor dem Kunden-Launch. Fast alle Event-
// Relationen im Schema haben bereits onDelete: Cascade (Guests, RSVPs,
// Media, Gaestebuch, etc.) — EXCEPT Order (bewusst kein Cascade, damit
// Zahlungs-/Rechnungsdaten auch nach dem Loeschen eines Events fuer die
// Buchhaltung erhalten bleiben, wird beim Cascade-Delete nur auf
// eventId: null gesetzt). Tatsaechliche Dateien in Storage (Fotos/Videos/
// Audio) werden hier NICHT mitgeloescht — die DB-Zeilen verschwinden per
// Cascade, die Dateien selbst blieben als verwaiste Objekte im Bucket
// liegen (kein Kostenproblem in relevanter Groessenordnung, aber fuer eine
// spaetere Aufraeum-Iteration vermerkt).
export async function deleteEvent(eventId: string, formData: FormData) {
  const { event } = await requireOwnedEvent(eventId);

  // Tippfehler-Sicherung gegen versehentliches Loeschen (Tippen des exakten
  // Event-Titels), zusaetzlich zum bestaetigenden Dialog im Client — bewusst
  // serverseitig nochmal geprueft, nicht nur im Formular selbst, da ein
  // <form action> auch ohne das clientseitige JS abgeschickt werden koennte.
  const confirmTitle = String(formData.get("confirmTitle") ?? "").trim();
  if (confirmTitle !== event.title) {
    redirect(`/dashboard/events/${eventId}?error=delete-confirm-mismatch`);
  }

  await prisma.event.delete({ where: { id: eventId } });

  redirect(`/dashboard?eventDeleted=1`);
}
