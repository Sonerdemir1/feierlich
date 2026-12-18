import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { isDeveloped } from "@/lib/film";
import { publicHost } from "@/lib/site";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Schickt dem Paar GENAU EINMAL die Mail "Euer Film ist entwickelt".
// Doppelversand ist ausgeschlossen: ein einziger atomarer Datenbank-Schritt
// setzt die Marke nur, wenn sie noch leer ist. Nur wer ihn gewinnt, sendet.
// Schlaegt der Versand fehl, wird die Marke zurueckgenommen (naechster Versuch).
export async function sendFilmDevelopedMailOnce(eventId: string): Promise<boolean> {
  const claimed = await prisma.event.updateMany({
    where: { id: eventId, revealMailSentAt: null, cameraEnabled: true },
    data: { revealMailSentAt: new Date() },
  });
  if (claimed.count !== 1) return false;

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { title: true, slug: true, owner: { select: { email: true } } },
  });
  const to = event?.owner?.email;
  if (!event || !to) return false;

  const shots = await prisma.media.count({ where: { eventId, viaCamera: true } });
  const url = `https://${publicHost()}/e/${event.slug}`;
  try {
    await sendEmail({
      to,
      subject: `Euer Film ist entwickelt – ${event.title}`,
      html: `<div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;padding:24px;color:#2b211a">
<h2 style="font-weight:500">Euer Film ist entwickelt!</h2>
<p>Eure Gäste haben <strong>${shots}</strong> Bilder mit der Einwegkamera gemacht. Ihr findet sie in eurer Galerie. Wer sie sonst noch sehen darf, bestimmt ihr selbst.</p>
<p><a href="${esc(url)}" style="display:inline-block;background:#6e1f33;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none">Bilder ansehen</a></p>
<p style="font-size:12px;color:#8a7f73">Ihr bekommt diese Nachricht nur einmal.</p></div>`,
    });
    return true;
  } catch (err) {
    console.error("Film-Mail fehlgeschlagen, wird erneut versucht:", err);
    await prisma.event.updateMany({ where: { id: eventId }, data: { revealMailSentAt: null } });
    return false;
  }
}

// Wird regelmaessig vom Zeitgeber aufgerufen: schickt die Mail fuer alle
// Events, deren geplanter Zeitpunkt erreicht ist.
export async function processDueFilms(now: Date = new Date()): Promise<number> {
  const due = await prisma.event.findMany({
    where: { cameraEnabled: true, revealMailSentAt: null, revealMode: { in: ["scheduled", "manual"] } },
    select: { id: true, revealMode: true, revealAt: true, revealedAt: true },
    take: 50,
  });
  let sent = 0;
  for (const e of due) {
    if (isDeveloped(e, now) && (await sendFilmDevelopedMailOnce(e.id))) sent++;
  }
  return sent;
}
