import Link from "next/link";
import { LOOKS, lookFromStyleJson } from "@/lib/looks";
import styles from "./event-list.module.css";

export type EventListItem = {
  id: string;
  title: string;
  status: string;
  typeName: string;
  templateName: string;
  styleJson: string | null;
  coverUrl: string | null;
  previewUrl: string | null;
  eventDate: Date;
};

const STATUS: Record<string, string> = { DRAFT: "Entwurf", PUBLISHED: "Veröffentlicht", ARCHIVED: "Archiviert" };

export function EventList({ events }: { events: EventListItem[] }) {
  return (
    <ul className={styles.grid}>
      {events.map((e) => {
        const look = lookFromStyleJson(e.styleJson);
        const image = e.coverUrl ?? (look ? LOOKS[look].cover : e.previewUrl);
        return (
          <li key={e.id}>
            <Link href={`/dashboard/events/${e.id}`} className={styles.card}>
              <span className={styles.image} style={image ? { backgroundImage: `url(${JSON.stringify(image)}), var(--card-fallback)` } : undefined} />
              <span className={styles.body}>
                <span className={`${styles.status}${e.status === "PUBLISHED" ? ` ${styles.live}` : ""}`}>{STATUS[e.status] ?? e.status}</span>
                <strong>{e.title}</strong>
                <span>
                  {e.typeName} · {new Intl.DateTimeFormat("de-DE", { dateStyle: "long" }).format(e.eventDate)}
                </span>
                <span>{look ? `Look ${LOOKS[look].name}` : e.templateName}</span>
                <em>Öffnen →</em>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
