// Sicherungskopie der Datenbank (nur lesend). Aufruf: npx tsx scripts/backup-db.ts
// Ablage ausserhalb des Projekts, da die Datei persoenliche Daten enthaelt.
import "dotenv/config";
import { mkdirSync, writeFileSync } from "fs";
import { homedir } from "os";
import path from "path";
import { prisma } from "../src/lib/prisma";
import { Prisma } from "../src/generated/prisma/client";

async function main() {
  const data: Record<string, unknown[]> = {};
  for (const model of Object.values(Prisma.ModelName) as string[]) {
    const delegate = (prisma as unknown as Record<string, { findMany: () => Promise<unknown[]> }>)[
      model[0].toLowerCase() + model.slice(1)
    ];
    data[model] = await delegate.findMany();
  }
  const dir = path.join(homedir(), "Backups", "einladi");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const file = path.join(dir, `datenbank-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.json`);
  writeFileSync(file, JSON.stringify(data, (_k, v) => (typeof v === "bigint" ? v.toString() : v)), { mode: 0o600 });
  const rows = Object.values(data).reduce((n, list) => n + list.length, 0);
  console.log(`Gesichert: ${Object.keys(data).length} Tabellen, ${rows} Zeilen -> ${file}`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
