"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { normalizePhotoAccess } from "@/lib/photo-access";

const MAX_VIEWERS = 300;

async function requireOwnedEvent(eventId: string) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true, ownerId: true } });
  if (!event || event.ownerId !== session.user.id) throw new Error("Event nicht gefunden oder kein Zugriff.");
}

export async function savePhotoAccess(eventId: string, formData: FormData) {
  await requireOwnedEvent(eventId);
  const photoAccess = normalizePhotoAccess(String(formData.get("photoAccess") ?? ""));
  await prisma.event.update({ where: { id: eventId }, data: { photoAccess } });
  revalidatePath(`/dashboard/events/${eventId}/memories`);
}

export async function addPhotoViewer(eventId: string, formData: FormData) {
  await requireOwnedEvent(eventId);
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const contact = String(formData.get("contact") ?? "").trim().slice(0, 80) || null;
  if (!name) return;
  if ((await prisma.photoViewer.count({ where: { eventId } })) >= MAX_VIEWERS) return;
  await prisma.photoViewer.create({ data: { eventId, name, contact, token: randomBytes(24).toString("base64url") } });
  revalidatePath(`/dashboard/events/${eventId}/memories`);
}

export async function removePhotoViewer(eventId: string, viewerId: string) {
  await requireOwnedEvent(eventId);
  await prisma.photoViewer.deleteMany({ where: { id: viewerId, eventId } });
  revalidatePath(`/dashboard/events/${eventId}/memories`);
}
