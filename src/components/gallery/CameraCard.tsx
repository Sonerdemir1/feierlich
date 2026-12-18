import styles from "./polaroid.module.css";

// Einstieg in die Einwegkamera — auf der echten Gaeste-Seite und im Beispiel
// der Startseite dieselbe Karte.
export function CameraCard({ href, color, shots, mode, lang }: { href: string; color: string; shots: number; mode: "instant" | "film" | "private"; lang: "de" | "tr" }) {
  const tr = lang === "tr";
  const then = {
    instant: tr ? "Fotoğraflar hemen görünür." : "Sie erscheinen gleich in der Galerie.",
    film: tr ? "Düğünden sonra film develope edilir." : "Nach der Feier wird der Film entwickelt.",
    private: tr ? "Fotoğraflar çifte gider." : "Sie gehen an das Brautpaar.",
  }[mode];
  return (
    <a href={href} className={styles.cameraCard} style={{ color }}>
      <svg className={styles.cameraIcon} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="5" y="14" width="38" height="25" rx="5" stroke="currentColor" strokeWidth="2.4" />
        <path d="M16 14l2.5-5h11L32 14" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <circle cx="24" cy="26.5" r="7" stroke="currentColor" strokeWidth="2.4" />
        <circle cx="36" cy="20" r="1.6" fill="currentColor" />
      </svg>
      <div>
        <b>{tr ? "Tek kullanımlık kamera" : "Einwegkamera"}</b>
        <span>{tr ? `${shots} fotoğraf hakkın var.` : `Du hast ${shots} Bilder.`} {then}</span>
      </div>
    </a>
  );
}
