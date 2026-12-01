import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { prisma } from "./prisma";

// Anmeldecode: 6 Ziffern, 15 Minuten gültig. Wird in der bestehenden Tabelle
// VerificationToken abgelegt (Kennung "code:<mail>") — nur als Prüfsumme,
// niemals im Klartext. So braucht es keine Änderung an der Datenbank.
export const CODE_VALID_MS = 15 * 60 * 1000;

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET fehlt");
  return s;
}

const idOf = (email: string) => `code:${email.trim().toLowerCase()}`;
const hashOf = (email: string, code: string) =>
  createHmac("sha256", secret()).update(`${idOf(email)}|${code}`).digest("hex");

export async function createLoginCode(email: string): Promise<string> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const identifier = idOf(email);
  // Ein neuer Code macht alle älteren ungültig.
  await prisma.verificationToken.deleteMany({ where: { identifier } });
  await prisma.verificationToken.create({
    data: { identifier, token: hashOf(email, code), expires: new Date(Date.now() + CODE_VALID_MS) },
  });
  return code;
}

export async function clearLoginCodes(email: string): Promise<void> {
  await prisma.verificationToken.deleteMany({ where: { identifier: idOf(email) } });
}

// true nur, wenn der Code stimmt und noch gültig ist. Bei Erfolg wird er
// sofort verbraucht (einmalig verwendbar).
export async function consumeLoginCode(email: string, rawCode: string): Promise<boolean> {
  const code = rawCode.replace(/\D/g, "");
  if (code.length !== 6) return false;
  const row = await prisma.verificationToken.findFirst({ where: { identifier: idOf(email) } });
  if (!row || row.expires.getTime() < Date.now()) return false;
  const a = Buffer.from(row.token, "hex");
  const b = Buffer.from(hashOf(email, code), "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  await clearLoginCodes(email);
  return true;
}
