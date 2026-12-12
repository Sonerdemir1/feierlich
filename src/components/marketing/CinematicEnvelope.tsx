"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Umschlag-Oeffnung, bildschirmfuellend. Mit Video: Startbild →
// Antippen → Siegel bricht, Umschlag geht auf → warmes Licht → Karte.
// Auf der Gaeste-Seite bildschirmfuellend, im Handy-Rahmen von /gestalten
// auf den Rahmen begrenzt (reine CSS-Unterscheidung, siehe .cine-* in
// globals.css).
// Ohne Video: dasselbe Foto zweimal uebereinander, die obere Lasche (flap,
// CSS-Polygon samt Siegel) klappt auf und gibt die Karte im Inneren frei.
// tone: Flaeche neben dem Hochkant-Bild auf breiten Bildschirmen.
export type EnvelopeScene = { poster: string; tone: string } & (
  | { video: string }
  | { video?: undefined; flap: string; opening: string; seal: string; inside: string }
);

// closed → playing → revealing (Licht blendet in die Karte ueber) → done
type Phase = "closed" | "playing" | "revealing" | "done";

// So frueh vor Videoende beginnt das Licht, den Bildschirm zu fuellen.
const LIGHT_LEAD_SECONDS = 0.45;
const REVEAL_MS = 800;
// Falls das Video haengt (schlechtes Netz), kommt die Karte trotzdem.
const STALL_TIMEOUT_MS = 7000;
// Programmierte Oeffnung: wann das Licht kommt und wann die Karte folgt.
const FLAP_LIGHT_MS = 1150;
const FLAP_MS = 1650;

// Untere Kante der Oeffnung (alle Punkte nach den beiden oberen Ecken).
function edgePoints(polygon: string) {
  return polygon.slice("polygon(".length, -1).split(",").slice(2).join(" ").replaceAll("%", "");
}

// Die Umrisse sind von Hand am Foto nachgezeichnet und links/rechts nie ganz
// gleich. Fuer eine saubere Oeffnung wird die rechte Haelfte exakt gespiegelt:
// Lasche und Oeffnung klappen dadurch voellig symmetrisch auf.
function mirrored(polygon: string, half = false) {
  const pts = polygon
    .slice("polygon(".length, -1)
    .split(",")
    .map((p) => p.trim().replaceAll("%", "").split(/\s+/).map(Number) as [number, number]);
  const chain: [number, number][] = [];
  let center: [number, number] | undefined;
  for (const p of pts.slice(1)) {
    if (p[0] > 50.6) chain.push(p);
    else {
      center = [50, p[1]];
      break;
    }
  }
  if (!center || chain.length < 2) return polygon;
  const left = chain
    .slice(1)
    .reverse()
    .map(([x, y]) => [100 - x, y] as [number, number]);
  const fmt = (all: [number, number][]) => `polygon(${all.map(([x, y]) => `${+x.toFixed(2)}% ${+y.toFixed(2)}%`).join(", ")})`;
  return half ? fmt([[50, 0], ...chain, center]) : fmt([[0, 0], ...chain, center, ...left]);
}

export function CinematicEnvelope({
  scene,
  children,
  onOpened,
  tapLabel = "Zum Öffnen antippen",
}: {
  scene: EnvelopeScene;
  children: ReactNode;
  onOpened?: () => void;
  tapLabel?: string;
}) {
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

  const hasVideo = Boolean(scene.video);
  const flap = scene.video === undefined ? mirrored(scene.flap, true) : "";
  const opening = scene.video === undefined ? mirrored(scene.opening) : "";

  useEffect(() => {
    if (phase === "done") onOpened?.();
  }, [phase, onOpened]);

  useEffect(() => {
    if (phase !== "playing" && phase !== "revealing") return;
    const timer = setTimeout(
      () => setPhase(phase === "playing" ? "revealing" : "done"),
      phase === "playing" ? (hasVideo ? STALL_TIMEOUT_MS : FLAP_MS) : REVEAL_MS,
    );
    const light = phase === "playing" && !hasVideo ? setTimeout(() => setLit(true), FLAP_LIGHT_MS) : undefined;
    return () => {
      clearTimeout(timer);
      clearTimeout(light);
    };
  }, [phase, hasVideo]);

  function open() {
    if (phase !== "closed") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("done");
      return;
    }
    setPhase("playing");
    if (!hasVideo) return;
    // play() direkt im Klick — iOS erlaubt es nur innerhalb der Nutzergeste.
    videoRef.current?.play().catch(() => setPhase("done"));
  }

  return (
    <div ref={wrapRef} className={`cine-wrap is-${phase}`}>
      {phase !== "done" && (
        <div className="cine-stage" data-envelope-stage style={{ background: scene.tone }}>
          <button type="button" className="cine-media" onClick={open} aria-label="Umschlag öffnen" data-envelope-open>
            {scene.video === undefined ? (
              <span className="env-box">
                {/* eslint-disable-next-line @next/next/no-img-element -- Umschlagfoto, deckungsgleich mit der Lasche */}
                <img src={scene.poster} alt="" />
                <span className="env-inside" style={{ clipPath: opening, background: scene.inside }}>
                  <span className="env-card" />
                  {/* Schatten entlang der Taschenkante, damit die Karte darin liegt */}
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                    <polyline points={edgePoints(opening)} />
                  </svg>
                </span>
                <span className="env-flap">
                  {/* Rechte Haelfte der Lasche samt Siegel, links gespiegelt noch einmal: exakt symmetrisch */}
                  {/* eslint-disable-next-line @next/next/no-img-element -- dasselbe Foto, auf die halbe Lasche beschnitten */}
                  <img src={scene.poster} alt="" style={{ clipPath: flap }} />
                  <span className="env-flap-mirror">
                    {/* eslint-disable-next-line @next/next/no-img-element -- gespiegelte Haelfte */}
                    <img src={scene.poster} alt="" style={{ clipPath: flap }} />
                  </span>
                </span>
                <span
                  className="env-glow"
                  style={{ left: scene.seal.split(" ")[0], top: scene.seal.split(" ")[1] }}
                />
              </span>
            ) : (
              <>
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
              </>
            )}
            {phase === "closed" && <span className="cine-hint">{tapLabel}</span>}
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
