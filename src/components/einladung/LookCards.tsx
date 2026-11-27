import Link from "next/link";
import { LOOKS, type LookKey } from "@/lib/looks";
import styles from "./look-cards.module.css";

// Auswahl der drei Looks (ersetzt den frueheren Katalog einzelner Karten).
export function LookCards() {
  return (
    <ul className={styles.grid}>
      {(Object.keys(LOOKS) as LookKey[]).map((key) => (
        <li key={key}>
          <Link href={`/erstellen?look=${key}`} className={styles.card}>
            {/* eslint-disable-next-line @next/next/no-img-element -- statisches Umschlagbild */}
            <img src={LOOKS[key].cover} alt={`Umschlag ${LOOKS[key].name}`} loading="lazy" />
            <strong>{LOOKS[key].name}</strong>
            <span>{LOOKS[key].hint}</span>
            <em>Mit diesem Look starten</em>
          </Link>
        </li>
      ))}
    </ul>
  );
}
