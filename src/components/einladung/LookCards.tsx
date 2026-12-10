import Link from "next/link";
import { LOOKS, lookName, type LookKey } from "@/lib/looks";
import styles from "./look-cards.module.css";

// Auswahl der Looks (ersetzt den frueheren Katalog einzelner Karten).
const TR_HINTS: Record<LookKey, string> = { bordeaux: "Kına ve Düğün için", creme: "Aydınlık ve klasik", nachtblau: "Asil ve şenlikli", smaragd: "Yeşilin asaleti", onyx: "Siyah ve altın", rose: "Zarif ve romantik", salbei: "Doğal, açık hava kutlamaları için", perle: "Aydınlık ve zamansız" };

export function LookCards({ locale = "de" }: { locale?: "de" | "tr" }) {
  return (
    <ul className={styles.grid}>
      {(Object.keys(LOOKS) as LookKey[]).map((key) => (
        <li key={key}>
          <Link href={`/erstellen?look=${key}`} className={styles.card}>
            {/* eslint-disable-next-line @next/next/no-img-element -- statisches Umschlagbild */}
            <img src={LOOKS[key].cover} alt={`${locale === "tr" ? "Zarf" : "Umschlag"} ${lookName(key, locale)}`} loading="lazy" />
            <strong>{lookName(key, locale)}</strong>
            <span>{locale === "tr" ? TR_HINTS[key] : LOOKS[key].hint}</span>
            <em>{locale === "tr" ? "Bu görünümle başla" : "Mit diesem Look starten"}</em>
          </Link>
        </li>
      ))}
    </ul>
  );
}
