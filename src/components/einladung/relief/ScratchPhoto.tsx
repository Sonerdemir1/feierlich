"use client";

import { useEffect, useRef, useState } from "react";
import { script } from "../fonts";
import styles from "./paper.module.css";

// Ovales Foto unter einer Papierschicht, die Gaeste mit dem Finger
// freirubbeln. Ab gut der Haelfte faellt der Rest von selbst weg.
const BRUSH = 26;
const DONE_AT = 0.5;

export function ScratchPhoto({
  photoUrl,
  paper,
  ink,
  label = "Rubbelt hier",
  sub = "mit dem Finger",
}: {
  photoUrl: string;
  paper: string;
  ink: string;
  label?: string;
  sub?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    let alive = true;
    const paint = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = canvas.getBoundingClientRect();
      if (!width) return;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      // Papier mit leichtem Schimmer von links oben
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, width, height);
      const sheen = ctx.createLinearGradient(0, 0, width, height);
      sheen.addColorStop(0, "rgba(255,255,255,0.45)");
      sheen.addColorStop(0.5, "rgba(255,255,255,0.05)");
      sheen.addColorStop(1, "rgba(0,0,0,0.06)");
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, width, height);
      // feine Koernung
      for (let i = 0; i < width * height * 0.04; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.05)";
        ctx.fillRect(Math.random() * width, Math.random() * height, 1, 1);
      }
      ctx.fillStyle = ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `${Math.round(width * 0.15)}px ${script.style.fontFamily}`;
      ctx.fillText(label, width / 2, height * 0.47);
      ctx.globalAlpha = 0.7;
      ctx.font = `500 ${Math.max(11, Math.round(width * 0.036))}px system-ui, sans-serif`;
      ctx.letterSpacing = "3px";
      ctx.fillText(sub.toUpperCase(), width / 2, height * 0.6);
      ctx.globalAlpha = 1;
    };
    document.fonts.ready.then(() => alive && paint());
    return () => {
      alive = false;
    };
  }, [paper, ink, label, sub]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || cleared) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    let last: { x: number; y: number } | null = null;
    let strokes = 0;

    const point = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const progress = () => {
      const { width, height } = canvas;
      const data = ctx.getImageData(0, 0, width, height).data;
      let open = 0;
      let total = 0;
      for (let gy = 1; gy < 32; gy++) {
        for (let gx = 1; gx < 24; gx++) {
          const x = Math.floor((gx / 24) * width);
          const y = Math.floor((gy / 32) * height);
          // nur innerhalb des Ovals zaehlen
          const dx = x / width - 0.5;
          const dy = y / height - 0.5;
          if (dx * dx + dy * dy > 0.22) continue;
          total++;
          if (data[(y * width + x) * 4 + 3] < 40) open++;
        }
      }
      return total ? open / total : 0;
    };
    const scratch = (e: PointerEvent) => {
      if (!last) return;
      const p = point(e);
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = BRUSH * 2;
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last = p;
      if (++strokes % 10 === 0 && progress() >= DONE_AT) setCleared(true);
    };
    const down = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      last = point(e);
      scratch(e);
    };
    const up = () => {
      last = null;
      if (progress() >= DONE_AT) setCleared(true);
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", scratch);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", scratch);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, [cleared]);

  return (
    <div className={styles.scratch}>
      <div className={styles.oval}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Foto des Paares */}
        <img src={photoUrl} alt="Foto des Paares" />
        <canvas
          ref={canvasRef}
          className={cleared ? styles.cleared : undefined}
          aria-label="Zum Freirubbeln über das Oval wischen"
        />
      </div>
      {!cleared && (
        <button type="button" className={styles.reveal} onClick={() => setCleared(true)}>
          Ohne Rubbeln zeigen
        </button>
      )}
    </div>
  );
}
