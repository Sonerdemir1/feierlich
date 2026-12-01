// Sicherungskopie von Datenbank und hochgeladenen Dateien (nur lesend).
// Aufruf: npx tsx scripts/backup-db.ts — laeuft ausserdem taeglich ueber den
// macOS-Dienst de.einladi.backup. Ablage ausserhalb des Projekts, da die
// Dateien persoenliche Daten enthalten.
import "dotenv/config";
import { execFile } from "child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, unlinkSync, writeFileSync } from "fs";
import { homedir } from "os";
import path from "path";
import { prisma } from "../src/lib/prisma";
import { Prisma } from "../src/generated/prisma/client";

const LIVE_ORIGIN = "https://www.einladi.de";
// So viele Datenbank-Staende bleiben liegen, aeltere werden entfernt.
// Gesicherte Dateien (Fotos, Videos) werden nie geloescht.
const KEEP_DUMPS = 60;
const ROOT = path.join(homedir(), "Backups", "einladi");
const FILES = path.join(ROOT, "dateien");

async function backupDatabase() {
  const data: Record<string, unknown[]> = {};
  for (const model of Object.values(Prisma.ModelName) as string[]) {
    const delegate = (prisma as unknown as Record<string, { findMany: () => Promise<unknown[]> }>)[
      model[0].toLowerCase() + model.slice(1)
    ];
    data[model] = await delegate.findMany();
  }
  const json = JSON.stringify(data, (_k, v) => (typeof v === "bigint" ? v.toString() : v));
  const file = path.join(ROOT, `datenbank-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.json`);
  // Erst fertig schreiben, dann umbenennen: nie eine halbe Sicherung.
  writeFileSync(`${file}.teil`, json, { mode: 0o600 });
  renameSync(`${file}.teil`, file);
  const rows = Object.values(data).reduce((n, list) => n + list.length, 0);
  console.log(`Datenbank: ${Object.keys(data).length} Tabellen, ${rows} Zeilen -> ${file}`);
  return json;
}

// Alle in der Datenbank erwaehnten Uploads holen, die noch nicht gesichert sind.
async function backupFiles(json: string) {
  const urls = new Set(json.match(/\/uploads\/[A-Za-z0-9._\-/]+/g) ?? []);
  let fetched = 0;
  let present = 0;
  const missing: string[] = [];
  for (const url of urls) {
    const target = path.resolve(FILES, url.slice("/uploads/".length));
    if (!target.startsWith(FILES + path.sep)) continue;
    if (existsSync(target)) {
      present++;
      continue;
    }
    mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
    const response = await fetch(LIVE_ORIGIN + url, { signal: AbortSignal.timeout(120_000) });
    if (response.ok) {
      writeFileSync(`${target}.teil`, Buffer.from(await response.arrayBuffer()), { mode: 0o600 });
      renameSync(`${target}.teil`, target);
      fetched++;
      continue;
    }
    if (response.status !== 404) throw new Error(`Datei nicht abrufbar (${response.status}): ${url}`);
    // Lokal beim Testen hochgeladene Dateien liegen nur auf diesem Mac.
    const local = path.join(__dirname, "..", "public", url);
    if (existsSync(local)) {
      copyFileSync(local, target);
      chmodSync(target, 0o600);
      fetched++;
    } else {
      missing.push(url);
    }
  }
  console.log(`Dateien: ${urls.size} bekannt, ${fetched} neu gesichert, ${present} schon vorhanden, ${missing.length} nirgends gefunden`);
  for (const url of missing) console.log(`  fehlt: ${url}`);
}

function removeOldDumps() {
  const dumps = readdirSync(ROOT).filter((name) => /^datenbank-.*\.json$/.test(name)).sort();
  for (const name of dumps.slice(0, -KEEP_DUMPS)) unlinkSync(path.join(ROOT, name));
}

async function main() {
  mkdirSync(FILES, { recursive: true, mode: 0o700 });
  chmodSync(ROOT, 0o700);
  const json = await backupDatabase();
  await backupFiles(json);
  removeOldDumps();
  console.log(`Fertig: ${new Date().toLocaleString("de-DE")}`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(new Date().toISOString(), err);
  // Sichtbare Meldung auf dem Mac, damit ein Ausfall nicht unbemerkt bleibt.
  execFile(
    "/usr/bin/osascript",
    ["-e", 'display notification "Die Sicherung hat nicht geklappt. Bitte Claude Bescheid geben." with title "einladi Sicherung"'],
    () => process.exit(1),
  );
});
