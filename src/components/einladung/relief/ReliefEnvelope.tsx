"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { WaxSeal } from "./WaxSeal";
import styles from "./relief.module.css";

// Gepraegter Umschlag mit Wachssiegel (Initialen des Paares). Ablauf:
// antippen → Siegel gibt nach, Lasche klappt auf → Umschlag gleitet nach
// unten weg → Tuell mit Schleife → Schleife loest sich, der Tuell geht wie
// eine Gardine zur Seite → darunter liegt die Karte (= Anfang der Seite,
// children). Die Bilder erzeugt scripts/relief-art.mjs.
export type ReliefArt = { art: string; paper: string; wax: string; ink: string };

type Phase = "closed" | "flap" | "slide" | "curtain" | "done";

// Dauer jeder Phase bis zur naechsten (ms).
const NEXT: Partial<Record<Phase, [Phase, number]>> = {
  flap: ["slide", 1050],
  slide: ["curtain", 1000],
  curtain: ["done", 1900],
};

export function ReliefEnvelope({
  relief,
  initials,
  children,
  onOpened,
  tapLabel = "Zum Öffnen antippen",
}: {
  relief: ReliefArt;
  initials: [string, string];
  children: ReactNode;
  onOpened?: () => void;
  tapLabel?: string;
}) {
  const [phase, setPhase] = useState<Phase>("closed");
  const onOpenedRef = useRef(onOpened);
  useEffect(() => {
    onOpenedRef.current = onOpened;
  });

  useEffect(() => {
    const next = NEXT[phase];
    if (!next) return;
    const timer = setTimeout(() => setPhase(next[0]), next[1]);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === "done") {
      onOpenedRef.current?.();
      return;
    }
    // Solange der Umschlag zu sehen ist, scrollt die Seite darunter nicht.
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    window.scrollTo(0, 0);
    return () => {
      root.style.overflow = previous;
    };
  }, [phase]);

  function open() {
    if (phase !== "closed") return;
    setPhase(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "done" : "flap");
  }

  const src = (name: string) => `${relief.art}/${name}.webp`;

  return (
    <div className={styles.wrap} data-relief={phase}>
      {phase !== "done" && (
        <div className={styles.stage} data-envelope-stage style={{ ["--paper" as string]: relief.paper, ["--ink" as string]: relief.ink }}>
          <div className={styles.box}>
            <div className={styles.art}>
              <div className={styles.curtain} aria-hidden="true">
                <span className={styles.panelLeft}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- gezeichneter Tuell, linke Haelfte */}
                  <img src={src("curtain")} alt="" />
                </span>
                <span className={styles.panelRight}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- dieselbe Haelfte gespiegelt */}
                  <img src={src("curtain")} alt="" />
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element -- Schleife */}
                <img className={styles.bow} src={src("bow")} alt="" />
              </div>
              <button type="button" className={styles.envelope} onClick={open} aria-label="Umschlag öffnen" data-envelope-open>
                {/* eslint-disable-next-line @next/next/no-img-element -- Umschlag ohne Lasche */}
                <img className={styles.body} src={src("body")} alt="" />
                <span className={styles.flap}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- Lasche */}
                  <img src={src("flap")} alt="" />
                  <WaxSeal className={styles.seal} initials={initials} wax={relief.wax} />
                </span>
              </button>
            </div>
            {phase === "closed" && <span className={styles.hint}>{tapLabel}</span>}
          </div>
          {phase !== "curtain" && (
            <button type="button" className={styles.skip} onClick={() => setPhase("done")}>
              Überspringen
            </button>
          )}
        </div>
      )}
      <div className={styles.content}>{children}</div>
    </div>
  );
}
