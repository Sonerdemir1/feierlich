"use client";

import { EnvelopeOpen } from "@/components/marketing/EnvelopeOpen";
import Link from "next/link";
import { CouplePage } from "@/components/einladung/CouplePage";
import { LOOKS, type LookKey } from "@/lib/looks";
import { SAMPLE, samplePhotoFor } from "./sample";
import styles from "./beispiel.module.css";

export function BeispielClient({ look }: { look: LookKey }) {
  const { envelope, colors } = LOOKS[look];
  return (
    <>
      <EnvelopeOpen look={look} background={envelope.background} accent={envelope.accent} primary={envelope.primary}>
        <CouplePage data={{ ...SAMPLE, photoUrl: samplePhotoFor(look) }} demo veil={colors.background} />
      </EnvelopeOpen>
      {/* Liegt unter dem Umschlag und erscheint, sobald er offen ist. */}
      <nav className={styles.bar} aria-label="Beispielseite">
        <Link href="/">← Startseite</Link>
        <Link href={`/erstellen?look=${look}`} className={styles.go}>
          Eigene Seite erstellen
        </Link>
      </nav>
    </>
  );
}
