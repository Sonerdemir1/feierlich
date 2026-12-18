import styles from "./polaroid.module.css";

type Lang = "de" | "tr";

const T = {
  de: {
    title: "Der Film wird entwickelt",
    manual: "Das Brautpaar entwickelt den Film nach der Feier. Dann erscheinen hier alle Bilder.",
    scheduled: (when: string) => `Eure Bilder erscheinen am ${when}.`,
    waiting: (n: number) => (n === 1 ? "1 Bild wartet schon" : `${n} Bilder warten schon`),
  },
  tr: {
    title: "Film develope ediliyor",
    manual: "Çift, düğünden sonra filmi develope edecek. Sonra tüm fotoğraflar burada görünecek.",
    scheduled: (when: string) => `Fotoğraflar ${when} tarihinde görünecek.`,
    waiting: (n: number) => `${n} fotoğraf bekliyor`,
  },
} as const;

export function FilmLocked({
  count,
  mode,
  revealAt,
  lang = "de",
}: {
  count: number;
  mode: "manual" | "scheduled";
  revealAt: Date | null;
  lang?: Lang;
}) {
  const t = T[lang];
  const when =
    mode === "scheduled" && revealAt
      ? new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "de-DE", {
          dateStyle: "long",
          timeStyle: "short",
          timeZone: "Europe/Berlin",
        }).format(revealAt)
      : null;
  return (
    <div className={styles.locked}>
      <div className={styles.stack} aria-hidden="true">
        <i />
        <i />
        <i />
        <svg className={styles.lock} viewBox="0 0 48 48" fill="none">
          <rect x="9" y="21" width="30" height="21" rx="4" fill="#d9bd7c" stroke="#8a6f2e" strokeWidth="2" />
          <path d="M15 21v-6a9 9 0 0 1 18 0v6" stroke="#8a6f2e" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="24" cy="31" r="3" fill="#8a6f2e" />
        </svg>
      </div>
      <h3 className={styles.lockedTitle}>{t.title}</h3>
      <p className={styles.lockedText}>{when ? t.scheduled(when) : t.manual}</p>
      {count > 0 && <span className={styles.pill}>{t.waiting(count)}</span>}
    </div>
  );
}
