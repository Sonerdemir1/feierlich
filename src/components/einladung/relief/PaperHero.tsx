import type { CSSProperties, ReactNode } from "react";
import { script } from "../fonts";
import relief from "./relief.module.css";
import styles from "./paper.module.css";

const delay = (d: number) => ({ ["--d" as string]: `${d}s` }) as CSSProperties;

// Karte mit gepraegtem Bogenrahmen: der erste Bildschirm der Relief-Looks.
// Liegt beim Oeffnen unter dem Tuell; Text erscheint, waehrend er aufgeht.
export function PaperHero({
  art,
  intro,
  title,
  dateText,
  detail,
  scrollLabel = "Nach unten scrollen",
}: {
  art: string;
  intro: string;
  title: ReactNode;
  dateText: string;
  detail?: string;
  scrollLabel?: string;
}) {
  return (
    <header className={styles.hero}>
      {/* eslint-disable-next-line @next/next/no-img-element -- gezeichneter Rahmen */}
      <img className={styles.frame} src={`${art}/frame.webp`} alt="" />
      <div className={styles.card}>
        <p className={`${styles.intro} ${relief.reveal}`} style={delay(0)}>
          {intro}
        </p>
        <h1 className={`${styles.names} ${script.className} ${relief.reveal}`} style={delay(0.25)}>
          {title}
        </h1>
        <span className={`${styles.rule} ${relief.reveal}`} style={delay(0.55)} aria-hidden="true" />
        <p className={`${styles.date} ${relief.reveal}`} style={delay(0.7)}>
          {dateText}
        </p>
        {detail && (
          <p className={`${styles.detail} ${relief.reveal}`} style={delay(0.85)}>
            {detail}
          </p>
        )}
      </div>
      <span className={`${styles.scroll} ${relief.reveal}`} style={delay(1.3)}>
        {scrollLabel}
      </span>
    </header>
  );
}

export function PaperNames({ one, two }: { one: string; two: string }) {
  return (
    <>
      <span>{one}</span>
      <span className={styles.amp}>&amp;</span>
      <span>{two}</span>
    </>
  );
}
