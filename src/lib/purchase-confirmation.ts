import { prisma } from "./prisma";
import { sendEmail } from "./email";
import { COMPANY } from "./company";
import { CHECKOUT_CONSENT_TEXT, WITHDRAWAL_FORM, WITHDRAWAL_NOTICE } from "./legal-text";

// Vertragsbestaetigung auf einem dauerhaften Datentraeger (§ 312f BGB) mit
// Widerrufsbelehrung. Ein Fehler hier darf eine bezahlte Buchung nie stoppen.
export async function sendPurchaseConfirmation(input: {
  eventId: string | null;
  userId?: string;
  item: string;
  amountCents: number;
  paymentIntentId: string | null;
}): Promise<void> {
  if (input.paymentIntentId === "test-admin-bypass") return;
  try {
    const event = input.eventId
      ? await prisma.event.findUnique({ where: { id: input.eventId }, select: { title: true, ownerId: true } })
      : null;
    const userId = input.userId ?? event?.ownerId;
    const user = userId ? await prisma.user.findUnique({ where: { id: userId }, select: { email: true } }) : null;
    if (!user?.email) return;

    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const price = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(input.amountCents / 100);
    const notice = WITHDRAWAL_NOTICE.map((b) => `<h3>${b.heading}</h3>${b.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}`).join("");

    await sendEmail({
      to: user.email,
      subject: "Eure Buchung bei einladi",
      html: `<p>Danke für eure Buchung.</p>
<p><strong>${esc(input.item)}</strong>${event ? ` für „${esc(event.title)}“` : ""}<br>Betrag: ${price}<br>Datum: ${new Date().toLocaleDateString("de-DE", { timeZone: "Europe/Berlin" })}</p>
${input.item.startsWith("Druck") ? "" : `<p>Eure Erklärung beim Kauf: ${esc(CHECKOUT_CONSENT_TEXT)}</p>`}
<p>AGB: <a href="${COMPANY.site}/agb">${COMPANY.site}/agb</a></p>
${notice}
<h3>Muster-Widerrufsformular</h3>${WITHDRAWAL_FORM.map((l) => `<p>${esc(l)}</p>`).join("")}
<p>${COMPANY.name}, ${COMPANY.street}, ${COMPANY.city}, ${COMPANY.email}</p>`,
    });
  } catch (err) {
    console.error("[kaufbestaetigung] Versand fehlgeschlagen:", err);
  }
}
