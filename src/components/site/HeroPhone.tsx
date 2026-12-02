"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LOOKS, lookName, type LookKey } from "@/lib/looks";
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
  const [round, setRound] = useState(0);
  const [opened, setOpened] = useState(false);

  // Die Vorschau meldet, sobald der Umschlag offen ist: dann entfaellt der Tipp-Hinweis.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === "einladi-opened") setOpened(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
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
        <div className={styles.phone}>
          <iframe key={`${look}-${round}`} src={`/beispiel/vorschau?look=${look}`} title={copy.frame} />
        </div>
        {!opened && (
          <span className={styles.tapHint} aria-hidden="true">
            {copy.tap}
          </span>
        )}
        <div className={styles.dots} role="group" aria-label={copy.look}>
          {(Object.keys(LOOKS) as LookKey[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={look === key}
              aria-label={lookName(key, locale)}
              title={lookName(key, locale)}
              onClick={() => {
                setLook(key);
                setOpened(false);
              }}
              style={{ ["--dot" as string]: LOOKS[key].envelope.background }}
            />
          ))}
        </div>
        <button type="button" className={styles.replay} onClick={() => {
            setRound((r) => r + 1);
            setOpened(false);
          }}>
          ↻ {copy.replay}
        </button>
      </div>
    </section>
  );
}
