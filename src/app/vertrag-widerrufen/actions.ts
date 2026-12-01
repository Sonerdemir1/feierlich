"use server";

import { prisma } from "@/lib/prisma";
import { sendEmail, emailSendingConfigured } from "@/lib/email";
import { COMPANY } from "@/lib/company";
import { clientIp, rateLimited, HOUR } from "@/lib/rate-limit";

export type WithdrawalResult =
  | { ok: true; receivedAt: string; mailSent: boolean }
  | { ok: false; error: string };

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Elektronische Widerrufsfunktion (§ 356a BGB): Eingang speichern, sofort
// per E-Mail bestaetigen (Inhalt, Datum, Uhrzeit), Anbieter benachrichtigen.
export async function submitWithdrawal(input: { name: string; email: string; contract: string }): Promise<WithdrawalResult> {
  const name = String(input.name ?? "").trim().slice(0, 160);
  const email = String(input.email ?? "").trim().slice(0, 200);
  const contract = String(input.contract ?? "").trim().slice(0, 2000);
  if (!name || !contract || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) {
    return { ok: false, error: "Bitte füllt alle Felder aus und prüft die E-Mail-Adresse." };
  }
  if (rateLimited(`widerruf:${await clientIp()}`, 8, HOUR)) {
    return { ok: false, error: `Zu viele Versuche. Bitte schreibt direkt an ${COMPANY.email}.` };
  }

  const receivedAt = new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeStyle: "medium", timeZone: "Europe/Berlin" }).format(new Date());
  const body = `Name: ${name}\nE-Mail: ${email}\nVertrag: ${contract}\nEingang: ${receivedAt}`;

  // Zuerst dauerhaft speichern, damit kein Widerruf verloren geht, falls der
  // E-Mail-Versand ausfaellt.
  let stored = false;
  try {
    const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
    if (admins.length) {
      await prisma.notification.createMany({
        data: admins.map((a) => ({ userId: a.id, type: "WITHDRAWAL", title: `Widerruf von ${name}`, body })),
      });
      stored = true;
    }
  } catch (err) {
    console.error("[widerruf] Speichern fehlgeschlagen:", err);
  }

  const html = `<p>${escapeHtml(body).replace(/\n/g, "<br>")}</p>`;
  let mailSent = false;
  let notified = false;
  if (emailSendingConfigured) {
    try {
      await sendEmail({ to: COMPANY.email, subject: `Widerruf von ${name}`, html, replyTo: email });
      notified = true;
    } catch (err) {
      console.error("[widerruf] Benachrichtigung fehlgeschlagen:", err);
    }
    try {
      await sendEmail({
        to: email,
        subject: "Eingangsbestätigung eures Widerrufs — einladi",
        html: `<p>Wir haben folgende Widerrufserklärung erhalten:</p>${html}<p>${COMPANY.name}, ${COMPANY.street}, ${COMPANY.city}</p>`,
      });
      mailSent = true;
    } catch (err) {
      console.error("[widerruf] Bestätigung fehlgeschlagen:", err);
    }
  }

  if (!stored && !notified) {
    return { ok: false, error: `Das hat nicht geklappt. Bitte schickt euren Widerruf direkt an ${COMPANY.email}.` };
  }
  return { ok: true, receivedAt, mailSent };
}
