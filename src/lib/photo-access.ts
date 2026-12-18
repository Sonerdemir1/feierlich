// Wer darf die Gaeste-Fotos sehen? EINE Stelle fuer Gaeste-Seite, Gaestebuch
// und Live-Diashow. Immer serverseitig pruefen: was nicht erlaubt ist, wird
// gar nicht erst geladen.

import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export type PhotoAccess = "all" | "selected" | "couple";

// Unbekannte Werte sperren (im Zweifel privat).
export function normalizePhotoAccess(value: string | null | undefined): PhotoAccess {
  return value === "all" || value === "selected" ? value : "couple";
}

export const viewerCookieName = (eventId: string) => `einladi_fotos_${eventId}`;

export async function canSeePhotos(event: { id: string; photoAccess: string }, isOwner: boolean): Promise<boolean> {
  if (isOwner) return true;
  const access = normalizePhotoAccess(event.photoAccess);
  if (access === "all") return true;
  if (access === "couple") return false;
  const token = (await cookies()).get(viewerCookieName(event.id))?.value;
  if (!token) return false;
  const viewer = await prisma.photoViewer.findFirst({ where: { eventId: event.id, token }, select: { id: true } });
  return viewer !== null;
}
