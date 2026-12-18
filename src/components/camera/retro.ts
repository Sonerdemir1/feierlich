// Retro-Optik einer Einwegkamera, nur mit Canvas-Mischmodi (laufen auf allen
// Handys; ctx.filter fehlt in aelteren Safari-Versionen): warmer Stich,
// leicht ausgewaschene Schatten, Vignette, Filmkorn und orangefarbener
// Datumsstempel wie bei den Kameras aus dem Drogeriemarkt.

import type { CameraStyleId } from "@/lib/camera-styles";

export const MAX_SIDE = 1400;

// source: Video-Bild oder Foto (Auswahl ueber die System-Kamera als Notloesung).
export function cropToPortrait(source: CanvasImageSource, vw: number, vh: number, ratio = 3 / 4): HTMLCanvasElement {
  // Ausschnitt mit Seitenverhaeltnis `ratio` (Breite/Hoehe) aus der Bildmitte.
  let sw = vw;
  let sh = vw / ratio;
  if (sh > vh) {
    sh = vh;
    sw = vh * ratio;
  }
  const sx = (vw - sw) / 2;
  const sy = (vh - sh) / 2;
  const scale = Math.min(1, MAX_SIDE / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  canvas.getContext("2d")!.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}

let grain: HTMLCanvasElement | null = null;
function grainTile(): HTMLCanvasElement {
  if (grain) return grain;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const img = g.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 120;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grain = c;
  return c;
}

export function applyRetro(canvas: HTMLCanvasElement, date = new Date(), style: CameraStyleId = "klassik"): HTMLCanvasElement {
  const ctx = canvas.getContext("2d")!;
  const { width: w, height: h } = canvas;
  const fill = (op: GlobalCompositeOperation, color: string | CanvasGradient | CanvasPattern, alpha = 1) => {
    ctx.globalCompositeOperation = op;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  };
  const radial = (inner: number, stops: [number, string][]) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * inner, w / 2, h / 2, Math.max(w, h) * 0.75);
    for (const [at, color] of stops) g.addColorStop(at, color);
    return g;
  };

  ctx.save();
  if (style === "schwarzweiss") {
    fill("saturation", "#808080");
    fill("soft-light", "#3a3a3a", 0.35); // etwas mehr Tiefe
    fill("lighten", "rgb(20, 20, 20)");
  } else if (style === "blitz90") {
    fill("soft-light", "rgba(40, 140, 160, 0.30)");
    fill("overlay", canvasCopy(canvas), 0.22); // kraeftiger Kontrast
    fill("screen", radial(0.05, [[0, "rgb(70,66,56)"], [1, "rgb(0,0,0)"]])); // Blitzkegel
  } else if (style === "sofortbild") {
    fill("saturation", "#808080", 0.22);
    fill("screen", "rgb(30, 24, 20)"); // ausgewaschen
    fill("soft-light", "rgba(255, 196, 170, 0.45)");
    fill("lighten", "rgb(52, 44, 40)");
  } else {
    fill("soft-light", "rgba(255, 170, 90, 0.38)");
    fill("lighten", "rgb(26, 20, 16)");
  }
  // Filmkorn.
  fill("overlay", ctx.createPattern(grainTile(), "repeat")!, style === "sofortbild" ? 0.14 : style === "schwarzweiss" ? 0.3 : 0.22);
  // Vignette.
  fill(
    "multiply",
    radial(0.42, [[0, "rgba(255,255,255,1)"], [1, style === "sofortbild" ? "rgba(170,150,140,1)" : style === "schwarzweiss" ? "rgba(48,48,48,1)" : "rgba(70,50,40,1)"]])
  );
  ctx.restore();

  // Datumsstempel ('26 12 17) nur bei den Modellen, die ihn in echt haetten.
  if (style === "klassik" || style === "blitz90") {
    const yy = String(date.getFullYear()).slice(2);
    const stamp = `'${yy} ${String(date.getMonth() + 1).padStart(2, "0")} ${String(date.getDate()).padStart(2, "0")}`;
    ctx.save();
    ctx.font = `${Math.round(w * (style === "blitz90" ? 0.052 : 0.04))}px "Courier New", monospace`;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.shadowColor = "rgba(255, 110, 20, 0.85)";
    ctx.shadowBlur = Math.round(w * 0.012);
    ctx.fillStyle = "rgba(255, 150, 50, 0.95)";
    ctx.fillText(stamp, w - w * 0.05, h - h * 0.04);
    ctx.restore();
  }
  return canvas;
}

// Kopie des Bildes als Muster-Quelle (fuer den Kontrast-Schub).
function canvasCopy(source: HTMLCanvasElement): CanvasPattern {
  const c = document.createElement("canvas");
  c.width = source.width;
  c.height = source.height;
  c.getContext("2d")!.drawImage(source, 0, 0);
  return source.getContext("2d")!.createPattern(c, "no-repeat")!;
}

export function canvasToJpeg(canvas: HTMLCanvasElement, quality = 0.82): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}
