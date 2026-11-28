"use client";

import { LOOKS, type LookKey } from "@/lib/looks";
import styles from "./look-panel.module.css";

// Schritt "Look" im Assistenten fuer neue Events.
export function LookChoice({ value, onChange }: { value: LookKey | ""; onChange: (look: LookKey) => void }) {
  return (
    <div className={styles.looks}>
      {(Object.keys(LOOKS) as LookKey[]).map((key) => (
        <button key={key} type="button" aria-pressed={value === key} className={styles.look} onClick={() => onChange(key)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- statisches Umschlagbild */}
          <img src={LOOKS[key].cover} alt="" />
          <span>{LOOKS[key].name}</span>
        </button>
      ))}
    </div>
  );
}
