"use client";

import { LOOKS, lookName, type LookKey } from "@/lib/looks";
import styles from "./look-tiles.module.css";

// Auswahl der Looks: nicht gewaehlte Umschlaege sind grau und werden erst
// beim Darueberfahren farbig, der gewaehlte ist farbig und deutlich umrandet.
export function LookTiles({
  value,
  onChange,
  locale = "de",
  label,
}: {
  value: LookKey;
  onChange: (key: LookKey) => void;
  locale?: "de" | "tr";
  label: string;
}) {
  return (
    <div className={styles.tiles} role="group" aria-label={label}>
      {(Object.keys(LOOKS) as LookKey[]).map((key) => (
        <button key={key} type="button" className={styles.tile} aria-pressed={value === key} onClick={() => onChange(key)}>
          <span className={styles.frame}>
            {/* eslint-disable-next-line @next/next/no-img-element -- statisches Umschlagbild */}
            <img src={LOOKS[key].cover} alt="" loading="lazy" />
          </span>
          <span className={styles.name}>{lookName(key, locale)}</span>
        </button>
      ))}
    </div>
  );
}
