// Retro-Optik einer Einwegkamera, nur mit Canvas-Mischmodi (laufen auf allen
// Handys; ctx.filter fehlt in aelteren Safari-Versionen): warmer Stich,
// leicht ausgewaschene Schatten, Vignette, Filmkorn und orangefarbener
// Datumsstempel wie bei den Kameras aus dem Drogeriemarkt.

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

export function applyRetro(canvas: HTMLCanvasElement, date = new Date()): HTMLCanvasElement {
  const ctx = canvas.getContext("2d")!;
  const { width: w, height: h } = canvas;

  ctx.save();
  // Warmer Stich + etwas weniger Kontrast in den Schatten.
  ctx.globalCompositeOperation = "soft-light";
  ctx.fillStyle = "rgba(255, 170, 90, 0.38)";
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "lighten";
  ctx.fillStyle = "rgb(26, 20, 16)";
  ctx.fillRect(0, 0, w, h);
  // Filmkorn.
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = ctx.createPattern(grainTile(), "repeat")!;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
  // Vignette.
  ctx.globalCompositeOperation = "multiply";
  const vignette = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.75);
  vignette.addColorStop(0, "rgba(255,255,255,1)");
  vignette.addColorStop(1, "rgba(70,50,40,1)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // Datumsstempel ('26 12 17).
  const yy = String(date.getFullYear()).slice(2);
  const stamp = `'${yy} ${String(date.getMonth() + 1).padStart(2, "0")} ${String(date.getDate()).padStart(2, "0")}`;
  ctx.save();
  ctx.font = `${Math.round(w * 0.04)}px "Courier New", monospace`;
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.shadowColor = "rgba(255, 110, 20, 0.85)";
  ctx.shadowBlur = Math.round(w * 0.012);
  ctx.fillStyle = "rgba(255, 150, 50, 0.95)";
  ctx.fillText(stamp, w - w * 0.05, h - h * 0.04);
  ctx.restore();
  return canvas;
}

export function canvasToJpeg(canvas: HTMLCanvasElement, quality = 0.82): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}
