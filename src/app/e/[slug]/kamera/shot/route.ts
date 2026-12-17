import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { clientIp, rateLimited, MINUTE } from "@/lib/rate-limit";
import { saveEventMedia } from "@/lib/uploads";
import { ADDONS_FOR_FEATURES, eventHasFeature } from "@/lib/event-features";
import { validShooterKey } from "@/lib/film";

// Einwegkamera: ein Bild entgegennehmen (POST) bzw. den Rest-Zaehler liefern
// (GET). Das Limit pro Gast gilt HIER, nicht nur in der Anzeige.
// Sicherheitsnetz gegen Missbrauch: Mengenbremse je IP und je Geraet, Groessen-
// grenze, Pruefung der echten Datei (JPEG/PNG/WEBP-Kennung) und eine
// Obergrenze pro Event, damit niemand mit erfundenen Schluesseln den Speicher
// fuellt.
const MAX_BYTES = 6 * 1024 * 1024;
const MAX_CAMERA_MEDIA_PER_EVENT = 8000;
const NO_STORE = { "Cache-Control": "no-store" };

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: NO_STORE });
}

async function loadEvent(slug: string) {
  const event = await prisma.event.findUnique({
    where: { slug },
    select: {
      id: true,
      status: true,
      ownerId: true,
      cameraEnabled: true,
      cameraShotLimit: true,
      order: { select: { status: true, package: { select: { features: true } } } },
      addOns: ADDONS_FOR_FEATURES,
    },
  });
  if (!event || !event.cameraEnabled || !eventHasFeature(event, "gallery")) return null;
  if (event.status !== "PUBLISHED") {
    const session = await auth();
    if (session?.user?.id !== event.ownerId) return null;
  }
  return event;
}

function looksLikeImage(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57) return "image/webp";
  return null;
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const key = new URL(request.url).searchParams.get("key");
  if (rateLimited(`cam:count:${await clientIp()}`, 600, 10 * MINUTE)) return json({ error: "Zu viele Anfragen." }, 429);
  const event = await loadEvent(slug);
  if (!event) return json({ error: "Kamera nicht verfügbar." }, 404);
  const used = validShooterKey(key) ? await prisma.media.count({ where: { eventId: event.id, shooterKey: key, viaCamera: true } }) : 0;
  return json({ limit: event.cameraShotLimit, used, left: Math.max(0, event.cameraShotLimit - used) });
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ip = await clientIp();
  if (rateLimited(`cam:shot:ip:${ip}`, 400, 10 * MINUTE)) return json({ error: "Zu viele Bilder auf einmal. Bitte kurz warten." }, 429);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const key = form?.get("key");
  if (!form || !(file instanceof File) || file.size === 0 || !validShooterKey(key)) return json({ error: "Ungültige Anfrage." }, 400);
  if (file.size > MAX_BYTES) return json({ error: "Das Bild ist zu groß." }, 413);
  if (rateLimited(`cam:shot:key:${key}`, 60, 10 * MINUTE)) return json({ error: "Langsam, bitte kurz warten." }, 429);

  const event = await loadEvent(slug);
  if (!event) return json({ error: "Kamera nicht verfügbar." }, 404);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = looksLikeImage(bytes);
  if (!mimeType) return json({ error: "Das ist kein gültiges Bild." }, 415);

  const [used, total] = await Promise.all([
    prisma.media.count({ where: { eventId: event.id, shooterKey: key, viaCamera: true } }),
    prisma.media.count({ where: { eventId: event.id, viaCamera: true } }),
  ]);
  if (used >= event.cameraShotLimit) return json({ error: "Dein Film ist voll.", left: 0 }, 409);
  if (total >= MAX_CAMERA_MEDIA_PER_EVENT) return json({ error: "Für diese Feier sind keine weiteren Bilder möglich." }, 409);

  // Tisch nur uebernehmen, wenn er zu DIESEM Event gehoert.
  const tableRaw = form.get("table");
  const table = typeof tableRaw === "string" && tableRaw ? await prisma.table.findFirst({ where: { id: tableRaw, eventId: event.id }, select: { id: true } }) : null;

  const stored = await saveEventMedia(event.id, new File([bytes], "shot", { type: mimeType }));
  // Kamerabilder sind echte Live-Aufnahmen (kein Datei-Upload) und gehen ohne
  // Einzelfreigabe in die Galerie — bei 300 Gaesten x 25 Bildern waere
  // manuelles Freigeben unmoeglich. Das Paar kann jedes Bild jederzeit
  // verstecken oder loeschen. Gezeigt wird erst nach der "Entwicklung".
  const media = await prisma.media.create({
    data: {
      eventId: event.id,
      tableId: table?.id,
      type: "IMAGE",
      url: stored.url,
      mimeType: stored.mimeType,
      sizeBytes: stored.sizeBytes,
      status: "APPROVED",
      shooterKey: key,
      viaCamera: true,
    },
  });
  await prisma.galleryItem.create({ data: { eventId: event.id, mediaId: media.id, status: "APPROVED" } });

  return json({ ok: true, used: used + 1, left: Math.max(0, event.cameraShotLimit - used - 1) });
}
