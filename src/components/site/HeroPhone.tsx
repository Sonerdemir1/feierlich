"use client";

import Link from "next/link";
import { useState } from "react";
import { LOOKS, lookName, type LookKey } from "@/lib/looks";
import { PhonePreview } from "./PhonePreview";
import styles from "./hero.module.css";

export type HeroCopy = {
  badge: string;
  title: string;
  accent: string;
  sub: string;
  cta: string;
  photos: string;
  tap: string;
  replay: string;
  look: string;
  frame: string;
};

// Erster Bildschirm: links die Botschaft, rechts ein Handy mit dem
// geschlossenen Umschlag zum Ausprobieren. Antippen oeffnet ihn genau so,
// wie es die Gaeste erleben.
export function HeroPhone({ copy, trust, locale }: { copy: HeroCopy; trust: string; locale: "de" | "tr" }) {
  const [look, setLook] = useState<LookKey>("bordeaux");
  return (
    <section className={styles.hero} id="beispiel">
      <div className={styles.text}>
        <span className={styles.badge}>{copy.badge}</span>
        <h1>
          {copy.title}
          <em>{copy.accent}</em>
        </h1>
        <p>{copy.sub}</p>
        <div className={styles.actions}>
          <Link href={`/erstellen?look=${look}`} className={styles.primary}>
            {copy.cta} →
          </Link>
          <Link href="/erstellen?ziel=fotos" className={styles.ghost}>
            {copy.photos}
          </Link>
        </div>
        <p className={styles.trust}>{trust}</p>
      </div>

      <div className={styles.stage}>
        <PhonePreview look={look} copy={copy} />
        <div className={styles.dots} role="group" aria-label={copy.look}>
          {(Object.keys(LOOKS) as LookKey[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={look === key}
              aria-label={lookName(key, locale)}
              title={lookName(key, locale)}
              onClick={() => setLook(key)}
              style={{ ["--dot" as string]: LOOKS[key].envelope.background }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
