"use client";

import { useEffect, useState } from "react";
import { CinematicEnvelope } from "@/components/marketing/CinematicEnvelope";
import { LOOKS, type LookKey } from "@/lib/looks";
import { CouplePage } from "@/components/einladung/CouplePage";
import { SAMPLE } from "../sample";

// Scrollt von selbst durch die Seite, bis jemand sie beruehrt.
export function Preview({ look, veil, photoUrl }: { look: LookKey; veil: string; photoUrl: string }) {
  // Erst der geschlossene Umschlag zum Antippen, danach scrollt die Seite von selbst.
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    // Der Cookie-Hinweis gehoert nicht in das kleine Handy.
    const style = document.createElement("style");
    style.textContent = "body > div:not(:has(main)) { display: none !important; } ::-webkit-scrollbar { display: none; } .cine-skip { display: none !important; }";
    document.head.append(style);
    if (!opened || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => style.remove();

    let frame = 0;
    let last = 0;
    let y = 0;
    let direction = 1;
    let waitUntil = performance.now() + 1800;
    const step = (now: number) => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (now > waitUntil && max > 0) {
        y += direction * Math.min(now - last, 50) * 0.07;
        if (y >= max || y <= 0) {
          y = Math.min(Math.max(y, 0), max);
          direction *= -1;
          waitUntil = now + 1800;
        }
        window.scrollTo(0, y);
      }
      last = now;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const stop = () => cancelAnimationFrame(frame);
    window.addEventListener("pointerdown", stop, { once: true });
    window.addEventListener("wheel", stop, { once: true });
    return () => {
      stop();
      style.remove();
    };
  }, [opened]);

  return (
    <CinematicEnvelope scene={LOOKS[look].scene} onOpened={() => {
        setOpened(true);
        window.parent?.postMessage({ type: "einladi-opened" }, window.location.origin);
      }}>
      <CouplePage data={{ ...SAMPLE, photoUrl }} demo veil={veil} />
    </CinematicEnvelope>
  );
}
