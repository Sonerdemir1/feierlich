"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Umschlag-Oeffnung als vorproduziertes Hochkant-Video: Startbild →
// Antippen → Siegel bricht, Umschlag geht auf → warmes Licht → Karte.
// Auf der Gaeste-Seite bildschirmfuellend, im Handy-Rahmen von /gestalten
// auf den Rahmen begrenzt (reine CSS-Unterscheidung, siehe .cine-* in
// globals.css).
// tone: Flaeche neben dem Hochkant-Video auf breiten Bildschirmen.
export type EnvelopeScene = { video: string; poster: string; tone: string };

// closed → playing → revealing (Licht blendet in die Karte ueber) → done
type Phase = "closed" | "playing" | "revealing" | "done";

// So frueh vor Videoende beginnt das Licht, den Bildschirm zu fuellen.
const LIGHT_LEAD_SECONDS = 0.45;
const REVEAL_MS = 800;
// Falls das Video haengt (schlechtes Netz), kommt die Karte trotzdem.
const STALL_TIMEOUT_MS = 7000;

export function CinematicEnvelope({ scene, children }: { scene: EnvelopeScene; children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("closed");
  const [lit, setLit] = useState(false);
  const [moving, setMoving] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const screen = wrap.closest<HTMLElement>(".studio-phone-screen");
    if (screen) {
      const fit = () => wrap.style.setProperty("--cine-height", `${screen.clientHeight}px`);
      fit();
      const observer = new ResizeObserver(fit);
      observer.observe(screen);
      return () => observer.disconnect();
    }
    if (phase === "done") return;
    // Vollbild: die Seite darunter darf nicht mitscrollen.
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing" && phase !== "revealing") return;
    const timer = setTimeout(
      () => setPhase(phase === "playing" ? "revealing" : "done"),
      phase === "playing" ? STALL_TIMEOUT_MS : REVEAL_MS,
    );
    return () => clearTimeout(timer);
  }, [phase]);

  function open() {
    if (phase !== "closed") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("done");
      return;
    }
    setPhase("playing");
    // play() direkt im Klick — iOS erlaubt es nur innerhalb der Nutzergeste.
    videoRef.current?.play().catch(() => setPhase("done"));
  }

  return (
    <div ref={wrapRef} className={`cine-wrap is-${phase}`}>
      {phase !== "done" && (
        <div className="cine-stage" style={{ background: scene.tone }}>
          <button type="button" className="cine-media" onClick={open} aria-label="Umschlag öffnen">
            <video
              ref={videoRef}
              src={scene.video}
              muted
              playsInline
              preload="auto"
              onPlaying={() => setMoving(true)}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration - v.currentTime < LIGHT_LEAD_SECONDS) setLit(true);
              }}
              onEnded={() => setPhase("revealing")}
              onError={() => setPhase((p) => (p === "playing" ? "done" : p))}
            />
            {/* eslint-disable-next-line @next/next/no-img-element -- Startbild deckungsgleich ueber dem Video */}
            <img className={`cine-poster${moving ? " is-hidden" : ""}`} src={scene.poster} alt="" />
            {phase === "closed" && <span className="cine-hint">Zum Öffnen antippen</span>}
          </button>
          <span className={`cine-light${lit || phase === "revealing" ? " is-on" : ""}`} aria-hidden="true" />
          {phase !== "revealing" && (
            <button type="button" className="cine-skip" onClick={() => setPhase("done")}>
              Überspringen
            </button>
          )}
        </div>
      )}
      <div className="cine-content">{children}</div>
    </div>
  );
}
