"use client";

import { EnvelopeOpen } from "@/components/marketing/EnvelopeOpen";
import Link from "next/link";
import { CouplePage } from "@/components/einladung/CouplePage";
import { SAMPLE } from "./sample";
import styles from "./beispiel.module.css";

export function BeispielClient() {
  return (
    <>
      <EnvelopeOpen background="#6B1420" accent="#C9A227" primary="#6B1420">
        <CouplePage data={SAMPLE} demo />
      </EnvelopeOpen>
      {/* Liegt unter dem Umschlag und erscheint, sobald er offen ist. */}
      <nav className={styles.bar} aria-label="Beispielseite">
        <Link href="/">← Startseite</Link>
        <Link href="/erstellen" className={styles.go}>
          Eigene Seite erstellen
        </Link>
      </nav>
    </>
  );
}
