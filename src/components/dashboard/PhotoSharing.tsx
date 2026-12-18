import { prisma } from "@/lib/prisma";
import { normalizePhotoAccess } from "@/lib/photo-access";
import { addPhotoViewer, removePhotoViewer, savePhotoAccess } from "@/app/dashboard/events/[id]/photo-access-actions";
import { ViewerShare } from "./ViewerShare";
import s from "./photo-sharing.module.css";

const CHOICES = [
  ["couple", "Nur wir", "Gäste können Fotos aufnehmen und hochladen. Ansehen könnt nur ihr."],
  ["selected", "Wir und ausgewählte Personen", "Jede Person bekommt von euch einen eigenen Link, zum Beispiel per WhatsApp."],
  ["all", "Alle Gäste", "Wer eure Seite oder den QR-Code hat, sieht die freigegebenen Fotos."],
] as const;

export async function PhotoSharing({ event }: { event: { id: string; slug: string; title: string; photoAccess: string } }) {
  const access = normalizePhotoAccess(event.photoAccess);
  const viewers = access === "selected" ? await prisma.photoViewer.findMany({ where: { eventId: event.id }, orderBy: { createdAt: "asc" } }) : [];

  return (
    <section className={s.box} id="freigabe">
      <h2>Wer darf eure Fotos sehen?</h2>
      <p className={s.lead}>Ihr entscheidet. Ihr selbst seht immer alles, und ihr könnt das jederzeit ändern.</p>

      <form action={savePhotoAccess.bind(null, event.id)} key={access}>
        <div className={s.choices}>
          {CHOICES.map(([value, title, text]) => (
            <label key={value}>
              <input type="radio" name="photoAccess" value={value} defaultChecked={access === value} />
              <strong>{title}</strong>
              <span>{text}</span>
            </label>
          ))}
        </div>
        <button type="submit" className={s.primary}>Freigabe speichern</button>
      </form>

      {access === "selected" && (
        <div className={s.people}>
          <h3>Eingeladene Personen ({viewers.length})</h3>
          <form action={addPhotoViewer.bind(null, event.id)} className={s.add}>
            <input name="name" required maxLength={80} placeholder="Name, z. B. Tante Ayşe" aria-label="Name" />
            <input name="contact" maxLength={80} placeholder="WhatsApp-Nummer oder Instagram (optional)" aria-label="WhatsApp-Nummer oder Instagram" />
            <button type="submit" className={s.primary}>Person hinzufügen</button>
          </form>
          <ul>
            {viewers.map((v) => (
              <li key={v.id}>
                <div>
                  <strong>{v.name}</strong>
                  <span>
                    {[v.contact, v.lastSeenAt ? "Link geöffnet" : "noch nicht geöffnet"].filter(Boolean).join(" · ")}
                  </span>
                </div>
                <div className={s.actions}>
                  <ViewerShare path={`/e/${event.slug}/fotos/${v.token}`} name={v.name} title={event.title} contact={v.contact} />
                  <form action={removePhotoViewer.bind(null, event.id, v.id)}>
                    <button type="submit" className={s.remove}>Zugang entziehen</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
