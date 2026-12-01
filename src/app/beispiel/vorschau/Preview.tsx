"use client";

import { useEffect } from "react";
import { CouplePage } from "@/components/einladung/CouplePage";
import { SAMPLE } from "../sample";

// Scrollt von selbst durch die Seite, bis jemand sie beruehrt.
export function Preview({ veil, photoUrl }: { veil: string; photoUrl: string }) {
  useEffect(() => {
    // Der Cookie-Hinweis gehoert nicht in das kleine Handy.
    const style = document.createElement("style");
    style.textContent = "body > div:not(:has(main)) { display: none !important; } ::-webkit-scrollbar { display: none; }";
    document.head.append(style);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => style.remove();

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
  }, []);

  return <CouplePage data={{ ...SAMPLE, photoUrl }} demo veil={veil} />;
}
