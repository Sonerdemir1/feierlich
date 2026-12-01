import { mkdir, readFile, writeFile, unlink } from "fs/promises";
import path from "path";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

// Zwei Speicher-Backends hinter einer Funktion:
//  - "local": Dateisystem unter public/uploads/... (Standard, ohne Setup
//    nutzbar, aber ueberlebt keine Redeploys auf Plattformen wie Vercel).
//  - "r2": Cloudflare R2 (S3-kompatibel) — sobald die drei R2_*-Variablen
//    gesetzt sind, wird automatisch umgeschaltet. Kein Code-Pfad-Wechsel
//    fuer Aufrufer noetig, saveEventImage() bleibt gleich.
const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME;
const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL;

const r2Configured = Boolean(R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET_NAME && R2_PUBLIC_URL);

let s3Client: S3Client | null = null;
function getS3Client(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({
      region: "auto",
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: R2_ACCESS_KEY_ID!, secretAccessKey: R2_SECRET_ACCESS_KEY! },
    });
  }
  return s3Client;
}

export const storageDriver: "local" | "r2" = r2Configured ? "r2" : "local";

// Auf Railway muss der Ordner auf einem Volume liegen, sonst loescht jedes
// neue Deployment alle Uploads. Ein angehaengtes Volume wird automatisch
// erkannt (RAILWAY_VOLUME_MOUNT_PATH).
export const UPLOAD_ROOT =
  process.env.UPLOAD_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(process.cwd(), "public", "uploads");

if (storageDriver === "local" && process.env.RAILWAY_ENVIRONMENT && !process.env.RAILWAY_VOLUME_MOUNT_PATH) {
  console.warn("[storage] ACHTUNG: Kein Railway-Volume und kein R2 — Uploads gehen beim naechsten Deployment verloren.");
}

// Wandelt "/uploads/..." in den Dateipfad um. null bei Pfaden, die aus dem
// Upload-Ordner ausbrechen wuerden.
export function localUploadPath(url: string): string | null {
  const root = path.resolve(UPLOAD_ROOT);
  const file = path.resolve(root, url.replace(/^\/uploads\//, ""));
  return file.startsWith(root + path.sep) ? file : null;
}

// `key` ist ein relativer Pfad wie "events/<eventId>/<uuid>.png".
export async function putObject(key: string, bytes: Buffer, mimeType: string): Promise<string> {
  if (storageDriver === "r2") {
    await getS3Client().send(
      new PutObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key, Body: bytes, ContentType: mimeType })
    );
    return `${R2_PUBLIC_URL!.replace(/\/$/, "")}/${key}`;
  }

  const file = localUploadPath(`/uploads/${key}`);
  if (!file) throw new Error("Ungueltiger Speicherpfad.");
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, bytes);
  return `/uploads/${key}`;
}

// Liest die Bytes einer zuvor per putObject() gespeicherten Datei wieder
// ein, anhand ihrer gespeicherten `url` (nicht des `key`s, da nur die URL
// in der DB vorliegt). Lokal: direkter Dateisystem-Zugriff (die URL ist
// ein relativer /uploads/...-Pfad). R2: HTTP-Fetch, da R2_PUBLIC_URL
// bereits eine vollstaendige, oeffentlich erreichbare Adresse ist.
export async function readObject(url: string): Promise<Buffer> {
  if (url.startsWith("/uploads/")) {
    const file = localUploadPath(url);
    if (!file) throw new Error("Ungueltiger Speicherpfad.");
    return readFile(file);
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Datei konnte nicht gelesen werden (${response.status}): ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

// Bewusst NEU (an keiner anderen Stelle im Projekt genutzt) — das etablierte
// Muster ist sonst durchgaengig "beim Ersetzen/Entfernen bleibt die alte
// Datei als Datenleiche liegen" (z.B. removeEnvelopeVideo()), weil ein
// bezahltes Event einen echten Verlauf hat. Verwaiste anonyme Entwurfs-
// Uploads (siehe cleanupExpiredDraftMedia() in gestalten/upload-media/
// route.ts) haben dagegen NIE einen Wert, wenn sie nie zu einem echten
// Event wurden — dort deshalb bewusst eine echte Loeschung, um die
// Speicherkosten anonymer, nie abgeschlossener Entwuerfe begrenzt zu
// halten (siehe Kosten-Einordnung im entsprechenden Bericht).
export async function deleteObject(url: string): Promise<void> {
  if (url.startsWith("/uploads/")) {
    const file = localUploadPath(url);
    if (!file) return;
    await unlink(file).catch(() => {
      // Datei bereits weg (z.B. doppelter Aufruf) — kein Fehler.
    });
    return;
  }
  if (!R2_PUBLIC_URL || !url.startsWith(R2_PUBLIC_URL)) return;
  const key = url.slice(R2_PUBLIC_URL.replace(/\/$/, "").length + 1);
  await getS3Client().send(new DeleteObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key }));
}
