"use client";

import Link from "next/link";
import { useState } from "react";
import { PHONE_COPY, PhonePreview } from "@/components/site/PhonePreview";
import { LOOKS, lookName, type LookKey } from "@/lib/looks";
import { LookTiles } from "./LookTiles";
import styles from "./look-cards.module.css";

const TR_HINTS: Record<LookKey, string> = { bordeaux: "Kına ve Düğün için", creme: "Aydınlık ve klasik", nachtblau: "Asil ve şenlikli", smaragd: "Yeşilin asaleti", onyx: "Siyah ve altın", rose: "Zarif ve romantik", salbei: "Doğal, açık hava kutlamaları için", perle: "Aydınlık ve zamansız", elfenbein: "Kurdeleli kabartma", puder: "Pudra pembesi kabartma", lindgruen: "Doğal ve aydınlık kabartma", taube: "Serin maviye kabartma" };

// Auswahl der Looks mit Handy daneben: Look antippen, im Handy den
// Umschlag oeffnen, mit diesem Look starten. Gleicher Aufbau wie beim Erstellen.
export function LookCards({ locale = "de" }: { locale?: "de" | "tr" }) {
  const [look, setLook] = useState<LookKey>("bordeaux");
  const tr = locale === "tr";
  return (
    <div className={styles.picker}>
      <div className={styles.tiles}>
        <LookTiles value={look} onChange={setLook} locale={locale} label={tr ? "Görünüm seç" : "Look wählen"} />
      </div>
      <div className={styles.phone}>
        <PhonePreview look={look} copy={PHONE_COPY[locale]} size="md" />
      </div>
      <div className={styles.choose}>
        <div className={styles.chosen}>
          <strong>{lookName(look, locale)}</strong>
          <span>{tr ? TR_HINTS[look] : LOOKS[look].hint}</span>
        </div>
        <Link href={`/erstellen?look=${look}`} className={styles.cta}>
          {tr ? `${lookName(look, locale)} ile başla` : `Mit ${lookName(look, locale)} starten`} →
        </Link>
      </div>
    </div>
  );
}
