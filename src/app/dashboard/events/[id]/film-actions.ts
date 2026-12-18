"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { clampShotLimit, normalizeRevealMode } from "@/lib/film";
import { sendFilmDevelopedMailOnce } from "@/lib/film-mail";
import { cameraStyleFrom } from "@/lib/camera-styles";

async function requireOwnedEvent(eventId: string) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.ownerId !== session.user.id) {
    throw new Error("Event nicht gefunden oder kein Zugriff.");
  }
  return event;
}

function done(eventId: string, slug: string) {
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${slug}`);
  redirect(`/dashboard/events/${eventId}?filmSaved=1`);
}

export async function saveCameraSettings(eventId: string, formData: FormData) {
  const event = await requireOwnedEvent(eventId);
  const enabled = formData.get("cameraEnabled") === "on";
  const limit = clampShotLimit(Number(formData.get("cameraShotLimit")));
  const mode = normalizeRevealMode(String(formData.get("revealMode") ?? ""));

  // Zeitpunkt kommt als Berliner Ortszeit ("2026-12-19T09:00"), gespeichert wird UTC.
  let revealAt: Date | null = null;
  if (mode === "scheduled") {
    const raw = String(formData.get("revealAt") ?? "");
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw)) throw new Error("Bitte einen Zeitpunkt wählen.");
    revealAt = berlinLocalToDate(raw);
    if (Number.isNaN(revealAt.getTime())) throw new Error("Ungültiger Zeitpunkt.");
  }

  // Kamera zum ersten Mal an und noch keine Fotos sichtbar: erst einmal nur
  // fuer das Paar. Bestehende, schon sichtbare Galerien bleiben unveraendert.
  const firstStart =
    enabled && !event.cameraEnabled && (await prisma.galleryItem.count({ where: { eventId, status: "APPROVED" } })) === 0;

  await prisma.event.update({
    where: { id: eventId },
    data: {
      ...(firstStart && event.photoAccess === "all" ? { photoAccess: "couple" } : {}),
      cameraEnabled: enabled,
      cameraShotLimit: limit,
      cameraStyle: cameraStyleFrom(formData.get("cameraStyle")).id,
      revealMode: mode,
      revealAt,
      // Wer den Modus aendert, startet die Freigabe neu (sonst bliebe ein
      // frueheres "entwickelt" haengen). Bei "sofort" ist alles sichtbar.
      ...(mode !== event.revealMode || revealAt?.getTime() !== event.revealAt?.getTime()
        ? { revealedAt: null, revealMailSentAt: null }
        : {}),
    },
  });
  done(eventId, event.slug);
}

// Knopf "Film jetzt entwickeln".
export async function developFilmNow(eventId: string) {
  const event = await requireOwnedEvent(eventId);
  if (!event.cameraEnabled) throw new Error("Die Kamera ist nicht aktiviert.");
  await prisma.event.update({ where: { id: eventId }, data: { revealedAt: event.revealedAt ?? new Date() } });
  await sendFilmDevelopedMailOnce(eventId);
  done(eventId, event.slug);
}

// "2026-12-19T09:00" in Europe/Berlin -> Date (UTC). Ohne Zusatzbibliothek:
// Offset fuer genau diesen Zeitpunkt ueber Intl bestimmen.
function berlinLocalToDate(local: string): Date {
  const asUtc = new Date(local + ":00Z");
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Berlin",
    hour12: false,
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(asUtc);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const shown = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
  const offset = shown - asUtc.getTime();
  return new Date(asUtc.getTime() - offset);
}
