"use client";

import { useEffect, useRef, useState } from "react";
import type { LookKey } from "@/lib/looks";
import styles from "./phone.module.css";

export type PhoneCopy = { tap: string; replay: string; frame: string };

export const PHONE_COPY: Record<"de" | "tr", PhoneCopy> = {
  de: { tap: "Tippt auf den Umschlag", replay: "Nochmal ansehen", frame: "Beispiel einer fertigen Einladung" },
  tr: { tap: "Zarfa dokunun", replay: "Tekrar izle", frame: "Hazır davetiye örneği" },
};

// Ein Handy mit dem geschlossenen Umschlag des gewaehlten Looks. Antippen
// oeffnet ihn genau so, wie es die Gaeste erleben. Wird auf der Startseite,
// bei den Looks und beim Erstellen gleich verwendet.
export function PhonePreview({
  look,
  copy,
  size = "lg",
  names,
}: {
  look: LookKey;
  copy: PhoneCopy;
  size?: "lg" | "md" | "duo";
  // Eingetippte Namen (beim Erstellen): erscheinen im Siegel und auf der Karte.
  names?: [string, string];
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [round, setRound] = useState(0);
  const [opened, setOpened] = useState(false);
  const [shownLook, setShownLook] = useState(look);

  // Neuer Look = wieder geschlossener Umschlag mit Hinweis.
  if (shownLook !== look) {
    setShownLook(look);
    setOpened(false);
  }

  // Die Vorschau meldet, sobald der Umschlag offen ist: dann entfaellt der Hinweis.
  // Nur Meldungen aus dem eigenen Handy zaehlen (auf der Startseite gibt es zwei).
  const namesRef = useRef(names);
  useEffect(() => {
    namesRef.current = names;
    frameRef.current?.contentWindow?.postMessage({ type: "einladi-names", names }, window.location.origin);
  }, [names]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || !e.source || e.source !== frameRef.current?.contentWindow) return;
      if (e.data?.type === "einladi-opened") setOpened(true);
      // Neu geladenes Handy: aktuelle Namen gleich mitgeben.
      if (e.data?.type === "einladi-ready" && namesRef.current) {
        frameRef.current.contentWindow.postMessage({ type: "einladi-names", names: namesRef.current }, window.location.origin);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <div className={styles.stage} data-size={size}>
      <div className={styles.phone}>
        <iframe
          key={`${look}-${round}`}
          ref={frameRef}
          src={`/beispiel/vorschau?look=${look}${copy === PHONE_COPY.tr ? "&lang=tr" : ""}`}
          title={copy.frame}
        />
      </div>
      <div className={styles.below}>
        {opened ? (
          <button
            type="button"
            className={styles.replay}
            onClick={() => {
              setRound((r) => r + 1);
              setOpened(false);
            }}
          >
            ↻ {copy.replay}
          </button>
        ) : (
          <span className={styles.tapHint} aria-hidden="true">
            {copy.tap}
          </span>
        )}
      </div>
    </div>
  );
}
