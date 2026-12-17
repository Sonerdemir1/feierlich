import type { CSSProperties, ReactNode } from "react";
import styles from "./polaroid.module.css";

// Leichte, aber feste Drehung je Position — nicht zufaellig pro Render
// (sonst springt es bei jedem Neuladen).
const TILTS = [-2.4, 1.6, -0.9, 2.2, -1.7, 0.8, 2.6, -2, 1.2, -1.2];
export function tiltFor(index: number): number {
  return TILTS[index % TILTS.length];
}

export function Polaroid({
  children,
  caption,
  index = 0,
  delay = 0,
}: {
  children: ReactNode;
  caption?: string;
  index?: number;
  delay?: number;
}) {
  return (
    <figure className={styles.frame} style={{ ["--r" as string]: `${tiltFor(index)}deg`, ["--d" as string]: `${delay}s`, margin: 0 } as CSSProperties}>
      <div className={styles.photo}>
        {children}
        <span className={styles.developer} aria-hidden="true" />
      </div>
      <figcaption className={styles.caption}>{caption ?? ""}</figcaption>
    </figure>
  );
}
