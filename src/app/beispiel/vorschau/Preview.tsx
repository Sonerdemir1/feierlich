"use client";

import { useEffect, useState } from "react";
import { CinematicEnvelope } from "@/components/marketing/CinematicEnvelope";
import { LOOKS, type LookKey } from "@/lib/looks";
import { CouplePage } from "@/components/einladung/CouplePage";
import { ReliefEnvelope } from "@/components/einladung/relief/ReliefEnvelope";
import { initialsFrom } from "@/components/einladung/relief/names";
import { SAMPLE } from "../sample";

// Scrollt von selbst durch die Seite, bis jemand sie beruehrt.
export function Preview({ look, veil, photoUrl, tr = false }: { look: LookKey; veil: string; photoUrl: string; tr?: boolean }) {
  const tapLabel = tr ? "Açmak için dokunun" : undefined;
  // Erst der geschlossene Umschlag zum Antippen, danach scrollt die Seite von selbst.
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    // Der Cookie-Hinweis gehoert nicht in das kleine Handy.
    const style = document.createElement("style");
    style.textContent = "body > div:not(:has(main)) { display: none !important; } ::-webkit-scrollbar { display: none; } .cine-skip, [data-relief] button[class*=skip] { display: none !important; }";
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

  // Beim Erstellen schickt die Seite drumherum die eingetippten Namen fuers Siegel.
  const [names, setNames] = useState<[string, string] | null>(null);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "einladi-names") return;
      const [one, two] = e.data.names ?? [];
      setNames([String(one ?? "").slice(0, 40), String(two ?? "").slice(0, 40)]);
    };
    window.addEventListener("message", onMessage);
    window.parent?.postMessage({ type: "einladi-ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const onOpened = () => {
    setOpened(true);
    window.parent?.postMessage({ type: "einladi-opened" }, window.location.origin);
  };
  const { relief, scene } = LOOKS[look];
  const nameOne = names?.[0] || SAMPLE.nameOne;
  const nameTwo = names?.[1] || SAMPLE.nameTwo;
  const page = <CouplePage data={{ ...SAMPLE, nameOne, nameTwo, photoUrl }} demo veil={veil} relief={relief} />;
  // lang="tr" sorgt dafuer, dass Grossbuchstaben richtig werden (İÇİN statt IÇIN).
  const content = relief ? (
    <ReliefEnvelope relief={relief} initials={initialsFrom(nameOne, nameTwo)} onOpened={onOpened} tapLabel={tapLabel}>
      {page}
    </ReliefEnvelope>
  ) : scene ? (
    <CinematicEnvelope scene={scene} onOpened={onOpened} tapLabel={tapLabel}>
      {page}
    </CinematicEnvelope>
  ) : (
    page
  );
  return tr ? <div lang="tr">{content}</div> : content;
}
