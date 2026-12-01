"use client";

import Link from "next/link";
import { useState } from "react";
import { LOOKS, type LookKey } from "@/lib/looks";
import styles from "./showcase.module.css";

export type ShowcaseCopy = { title: string; accent: string; text: string; envelope: string; create: string; frame: string };

// Zeigt das fertige Ergebnis: die echte Paar-Seite in einem Handy.
export function PhoneShowcase({ copy }: { copy: ShowcaseCopy }) {
  const [look, setLook] = useState<LookKey>("bordeaux");
  return (
    <section className={styles.section} id="beispiel">
      <h2>
        {copy.title}
        <em>{copy.accent}</em>
      </h2>
      <p>{copy.text}</p>
      <div className={styles.tabs} role="group" aria-label="Look">
        {(Object.keys(LOOKS) as LookKey[]).map((key) => (
          <button key={key} type="button" aria-pressed={look === key} onClick={() => setLook(key)}>
            <span style={{ background: LOOKS[key].envelope.background }} />
            {LOOKS[key].name}
          </button>
        ))}
      </div>
      <div className={styles.phone}>
        <iframe key={look} src={`/beispiel/vorschau?look=${look}`} title={copy.frame} loading="lazy" />
      </div>
      <div className={styles.actions}>
        <Link href={`/beispiel?look=${look}`} className={styles.ghost}>
          ▶ {copy.envelope}
        </Link>
        <Link href={`/erstellen?look=${look}`} className={styles.primary}>
          {copy.create} →
        </Link>
      </div>
    </section>
  );
}
