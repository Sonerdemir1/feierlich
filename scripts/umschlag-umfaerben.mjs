// Faerbt das Papier des Bordeaux-Umschlagvideos um; Goldsiegel, Licht und Bewegung bleiben gleich.
// Aufruf: node scripts/umschlag-umfaerben.mjs <quelle.mp4> <ziel.mp4> <#farbe> [dark|light]
// Braucht ffmpeg im PATH. Danach Startbild: ffmpeg -i ziel.mp4 -frames:v 1 -q:v 4 ziel.jpg
import { spawn, spawnSync } from "node:child_process";
const [src, out, hex, mode = "dark"] = process.argv.slice(2);
const W = 720, H = 1280, FRAME = W * H * 3;
const T = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return [h, mx ? d / mx : 0, mx];
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

const first = spawnSync("ffmpeg", ["-v", "error", "-i", src, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: FRAME * 2 }).stdout;
const ls = [];
for (let i = 0; i < FRAME; i += 3 * 7) {
  const [h, s] = hsv(first[i], first[i + 1], first[i + 2]);
  if ((h > 330 || h < 15) && s > 0.35) ls.push(lum(first[i], first[i + 1], first[i + 2]));
}
ls.sort((a, b) => a - b);
const L0 = ls[Math.floor(ls.length / 2)];

function reader(args) {
  const p = spawn("ffmpeg", ["-v", "error", "-i", src, ...args, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
  const frames = [];
  let buf = Buffer.alloc(0), ended = false, wake = null;
  p.stdout.on("data", (c) => { buf = Buffer.concat([buf, c]); while (buf.length >= FRAME) { frames.push(Buffer.from(buf.subarray(0, FRAME))); buf = buf.subarray(FRAME); } wake?.(); });
  p.stdout.on("end", () => { ended = true; wake?.(); });
  return async () => { while (!frames.length && !ended) await new Promise((r) => (wake = r)); return frames.shift(); };
}
const nextOrig = reader([]);
const nextBlur = reader(["-vf", "gblur=sigma=7"]);
const enc = spawn("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-r", "24", "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", out], { stdio: ["pipe", "inherit", "inherit"] });

for (;;) {
  const f = await nextOrig(), bl = await nextBlur();
  if (!f || !bl) break;
  for (let i = 0; i < FRAME; i += 3) {
    const [h, s] = hsv(bl[i], bl[i + 1], bl[i + 2]);
    const dist = Math.min(Math.abs(h - 352), 360 - Math.abs(h - 352));
    const hd = dist;
    const w = (1 - smooth(16, 32, hd)) * smooth(0.08, 0.26, s);
    if (w <= 0.002) continue;
    const Lo = lum(f[i], f[i + 1], f[i + 2]);
    const Lb = lum(bl[i], bl[i + 1], bl[i + 2]);
    // helle Papiere: Schattierung aus dem weichgezeichneten Bild, nur halbe Struktur -> keine Wellenmuster
    const L = mode === "light" ? Lb + (Lo - Lb) * 0.5 : Lo;
    const v = [0, 0, 0];
    if (L <= L0) {
      const k = mode === "light" ? 0.5 + 0.5 * (L / L0) : L / L0;
      for (let c = 0; c < 3; c++) v[c] = T[c] * k;
    } else {
      // heller als das Grundpapier: weich Richtung warmes Weiss statt Uebersteuern
      const t = Math.pow((L - L0) / (255 - L0), mode === "light" ? 0.9 : 0.75);
      const top = [255, 247, 232];
      for (let c = 0; c < 3; c++) v[c] = T[c] + (top[c] - T[c]) * t;
    }
    for (let c = 0; c < 3; c++) f[i + c] = Math.round(f[i + c] * (1 - w) + Math.min(255, v[c]) * w);
  }
  if (!enc.stdin.write(f)) await new Promise((r) => enc.stdin.once("drain", r));
}
enc.stdin.end();
enc.on("close", (code) => console.log(out, code));
