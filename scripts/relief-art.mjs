// Erzeugt die Bilder der Relief-Umschlaege (geprägtes Papier, Lasche,
// Tuell-Vorhang, Schleife, Bogenrahmen) komplett selbst gezeichnet: SVG-Formen
// werden mit einem Licht-Filter "gepraegt" und per Playwright als Bild
// gespeichert. Keine fremden Bilder, keine KI.
//
// Aufruf: node scripts/relief-art.mjs [farbe ...]
// Ergebnis: public/assets/relief/<farbe>/*.webp
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

export const PALETTES = {
  elfenbein: { paper: "#E9DECD", fabric: "#F8F2E9", ribbon: "#EFE4D3" },
  puder: { paper: "#E8D3CA", fabric: "#F7ECE7", ribbon: "#EDD9D0" },
  lindgruen: { paper: "#D6DCC9", fabric: "#EFF2E8", ribbon: "#DFE4D3" },
  taube: { paper: "#D3DCE4", fabric: "#EDF1F5", ribbon: "#DCE3EA" },
};

const W = 1000;
const H = 2000;

// Licht von links oben. Flache Stellen behalten genau die Papierfarbe
// (k1 = 1 / sin(Hoehe des Lichts)), Erhebungen werden heller, Kanten dunkler.
function emboss(id, color, { blur = 3.4, scale = 5, spec = 0.22, exp = 40, elev = 52, grain = 0.05, cutout = false } = {}) {
  const k1 = (1 / Math.sin((elev * Math.PI) / 180)).toFixed(3);
  return `
  <filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="${blur}" result="h1"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" stitchTiles="stitch" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${grain} 0 0 0 0" result="g"/>
    <feComposite in="h1" in2="g" operator="arithmetic" k2="1" k3="1" result="h"/>
    <feDiffuseLighting in="h" surfaceScale="${scale}" diffuseConstant="1" lighting-color="#fff" result="d">
      <feDistantLight azimuth="235" elevation="${elev}"/>
    </feDiffuseLighting>
    <feSpecularLighting in="h" surfaceScale="${scale}" specularConstant="${spec}" specularExponent="${exp}" lighting-color="#fff" result="s">
      <feDistantLight azimuth="235" elevation="${elev}"/>
    </feSpecularLighting>
    <feFlood flood-color="${color}" result="c"/>
    <feComposite in="d" in2="c" operator="arithmetic" k1="${k1}" result="lit"/>
    <feComposite in="s" in2="lit" operator="arithmetic" k2="1" k3="1" result="out"/>
    ${
      // cutout: nur die Praegung selbst (mit weichem Rand) bleibt, der Rest
      // wird durchsichtig, damit das Bild nahtlos auf dem Papier der Seite liegt.
      cutout
        ? `<feGaussianBlur in="SourceAlpha" stdDeviation="14" result="wide"/>
    <feComponentTransfer in="wide" result="mask"><feFuncA type="linear" slope="14"/></feComponentTransfer>
    <feComposite in="out" in2="mask" operator="in"/>`
        : ""
    }
  </filter>`;
}

// Ginkgoblatt, Stiel nach unten, Faecher nach oben (Einheit ~100).
function ginkgo(x, y, size, rot, height = 0.55, seed = 1) {
  const veins = [];
  for (let i = -14; i <= 14; i++) {
    const a = (i / 14) * 1.15;
    const r = 88 + Math.sin(i * 1.7 + seed) * 6;
    veins.push(`M0,-4 Q${(Math.sin(a) * r * 0.45).toFixed(1)},${(-Math.cos(a) * r * 0.5).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)},${(-Math.cos(a) * r + 6).toFixed(1)}`);
  }
  const leaf =
    "M0,0 C-22,-16 -78,-24 -96,-30 Q-100,-58 -80,-80 Q-58,-100 -30,-101 Q-14,-101 -6,-96 L0,-80 L6,-96 Q14,-101 30,-101 Q58,-100 80,-80 Q100,-58 96,-30 C78,-24 22,-16 0,0 Z";
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${size / 100})">
    <path d="${leaf}" fill="#000" fill-opacity="${height}"/>
    <path d="${veins.join(" ")}" fill="none" stroke="#000" stroke-opacity="${Math.min(1, height + 0.12)}" stroke-width="1.1"/>
    <path d="M0,0 Q4,40 -6,78" fill="none" stroke="#000" stroke-opacity="${height}" stroke-width="5" stroke-linecap="round"/>
  </g>`;
}

// Rose von oben: Kraenze aus gewoelbten Bluetenblaettern, innen hoeher.
function rose(x, y, size, height = 0.6) {
  const parts = [];
  const rings = [
    { n: 7, d: 62, rx: 40, ry: 30 },
    { n: 6, d: 42, rx: 32, ry: 24 },
    { n: 5, d: 24, rx: 24, ry: 18 },
    { n: 4, d: 10, rx: 15, ry: 12 },
  ];
  rings.forEach((ring, k) => {
    for (let i = 0; i < ring.n; i++) {
      const a = (i / ring.n) * Math.PI * 2 + k * 0.7;
      const px = Math.cos(a) * ring.d;
      const py = Math.sin(a) * ring.d;
      const deg = (a * 180) / Math.PI + 90;
      parts.push(`<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="${ring.rx}" ry="${ring.ry}" transform="rotate(${deg.toFixed(0)} ${px.toFixed(1)} ${py.toFixed(1)})" fill="#000" fill-opacity="${(height * 0.32).toFixed(2)}"/>`);
      // Aufgeworfener Rand jedes Blatts
      parts.push(`<path d="M${(px + Math.cos(a - 0.9) * ring.rx * 0.9).toFixed(1)},${(py + Math.sin(a - 0.9) * ring.rx * 0.9).toFixed(1)} A${ring.rx},${ring.ry} 0 0 1 ${(px + Math.cos(a + 0.9) * ring.rx * 0.9).toFixed(1)},${(py + Math.sin(a + 0.9) * ring.rx * 0.9).toFixed(1)}" fill="none" stroke="#000" stroke-opacity="${height}" stroke-width="3"/>`);
    }
  });
  parts.push(`<path d="M-6,-2 q6,-8 12,0 q-4,8 -10,4" fill="none" stroke="#000" stroke-opacity="${height}" stroke-width="3"/>`);
  return `<g transform="translate(${x} ${y}) scale(${size / 100})">${parts.join("")}</g>`;
}

// Zweig mit mandelfoermigen Blaettern.
function leafSpray(x, y, size, rot, height = 0.5) {
  const leaves = [];
  for (let i = 0; i < 6; i++) {
    const t = 18 + i * 24;
    const side = i % 2 ? 1 : -1;
    const len = 46 - i * 4;
    leaves.push(`<g transform="translate(0 ${-t}) rotate(${side * 52}) "><path d="M0,0 C${len * 0.35},-${len * 0.22} ${len * 0.7},-${len * 0.2} ${len},0 C${len * 0.7},${len * 0.2} ${len * 0.35},${len * 0.22} 0,0Z" fill="#000" fill-opacity="${height * 0.8}"/><path d="M2,0 L${len - 6},0" stroke="#000" stroke-opacity="${height}" stroke-width="1.5"/></g>`);
  }
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${size / 100})">
    <path d="M0,0 Q6,-80 -2,-170" fill="none" stroke="#000" stroke-opacity="${height}" stroke-width="3" stroke-linecap="round"/>
    ${leaves.join("")}
  </g>`;
}

const FLAP_TIP = 1060;
const flapPath = `M0,0 L${W},0 L${W / 2 + 34},${FLAP_TIP - 18} Q${W / 2},${FLAP_TIP + 4} ${W / 2 - 34},${FLAP_TIP - 18} Z`;
const POCKET_TIP = 1180;

function bodySvg(p) {
  const side = `M0,0 L${W / 2},${FLAP_TIP} L${W / 2},${POCKET_TIP + 60} L0,${H} Z`;
  const sideR = `M${W},0 L${W / 2},${FLAP_TIP} L${W / 2},${POCKET_TIP + 60} L${W},${H} Z`;
  const pocket = `M0,${H} L${W / 2 - 40},${POCKET_TIP + 14} Q${W / 2},${POCKET_TIP - 10} ${W / 2 + 40},${POCKET_TIP + 14} L${W},${H} Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>${emboss("e", p.paper)}
    <clipPath id="body"><path d="M0,0 L${W / 2},${FLAP_TIP} L${W},0 L${W},${H} L0,${H} Z"/></clipPath>
    <clipPath id="side"><path d="${side}"/></clipPath>
    <clipPath id="sideR"><path d="${sideR}"/></clipPath>
    <clipPath id="pocket"><path d="${pocket}"/></clipPath>
    <linearGradient id="inner" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
  </defs>
  <g clip-path="url(#body)">
    <g filter="url(#e)">
      <rect width="${W}" height="${H}" fill="#000" fill-opacity="0.02"/>
      <g clip-path="url(#side)"><rect width="${W}" height="${H}" fill="#000" fill-opacity="0.18"/>
        ${ginkgo(110, 700, 330, 28, 0.42, 1)}${ginkgo(70, 1250, 280, 62, 0.42, 3)}${ginkgo(260, 1000, 200, -12, 0.4, 5)}</g>
      <g clip-path="url(#sideR)"><rect width="${W}" height="${H}" fill="#000" fill-opacity="0.18"/>
        ${ginkgo(890, 640, 310, -30, 0.42, 2)}${ginkgo(940, 1220, 300, -64, 0.42, 4)}${ginkgo(740, 980, 190, 14, 0.4, 6)}</g>
      <g clip-path="url(#pocket)"><rect width="${W}" height="${H}" fill="#000" fill-opacity="0.38"/>
        ${ginkgo(500, 1900, 420, 0, 0.72, 2)}${ginkgo(250, 1840, 300, -38, 0.7, 8)}${ginkgo(760, 1830, 320, 40, 0.7, 9)}${ginkgo(500, 1560, 210, 0, 0.72, 3)}</g>
    </g>
    <path d="M0,0 L${W / 2},${FLAP_TIP} L${W},0" fill="none" stroke="#000" stroke-opacity="0.18" stroke-width="10" style="filter:blur(6px)"/>
  </g>
</svg>`;
}

function flapSvg(p) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>${emboss("e", p.paper, { scale: 5.5 })}
    <clipPath id="flap"><path d="${flapPath}"/></clipPath>
    <filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="14"/></filter>
  </defs>
  <path d="${flapPath}" transform="translate(0 16)" fill="#3a2a1a" fill-opacity="0.32" filter="url(#sh)"/>
  <g clip-path="url(#flap)">
    <g filter="url(#e)">
      <rect width="${W}" height="${H}" fill="#000" fill-opacity="0.3"/>
      ${ginkgo(500, 300, 380, 180, 0.66, 4)}${ginkgo(200, 170, 300, 140, 0.64, 2)}${ginkgo(800, 170, 300, -140, 0.64, 7)}
      ${ginkgo(330, 520, 250, 160, 0.64, 1)}${ginkgo(670, 520, 250, -160, 0.64, 9)}${ginkgo(500, 760, 200, 180, 0.66, 5)}
    </g>
  </g>
  <path d="${flapPath}" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="2"/>
</svg>`;
}

// Tuell, an der Schleife in der Mitte zusammengerafft (linke Haelfte; die
// rechte ist dieselbe, gespiegelt). Weiche, breite Falten laufen von oben und
// unten zum Knoten.
function curtainSvg(p) {
  const PW = W / 2 + 40;
  const cx = W / 2 + 10;
  const cy = H * 0.5;
  const folds = [];
  const N = 30;
  for (const dir of [-1, 1]) {
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      // Faltenanfang an der oberen/unteren Kante (und unten links an der Seite).
      const sx = -60 + t * (cx + 40);
      const sy = dir < 0 ? -20 : H + 20;
      const bend = (1 - t) * 260;
      const c1x = sx + bend * 0.15;
      const c1y = sy - dir * (H * 0.18);
      const c2x = cx - 40 - (1 - t) * 60;
      const c2y = cy + dir * 160;
      const op = (0.16 + ((i * 7) % 5) * 0.07).toFixed(2);
      const sw = (10 + ((i * 3) % 4) * 6).toFixed(0);
      folds.push(`<path d="M${sx.toFixed(0)},${sy} C${c1x.toFixed(0)},${c1y.toFixed(0)} ${c2x.toFixed(0)},${c2y.toFixed(0)} ${cx},${cy + dir * 12}" fill="none" stroke="#000" stroke-opacity="${op}" stroke-width="${sw}" stroke-linecap="round"/>`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${H}" viewBox="0 0 ${PW} ${H}">
  <defs>${emboss("e", p.fabric, { blur: 7, scale: 14, spec: 0.5, exp: 18, grain: 0.02 })}
    <filter id="mesh" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="1.4 0.9" numOctaves="1" seed="3"/>
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.2 -0.5"/>
    </filter>
    <linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.9"/><stop offset="0.85" stop-color="#fff" stop-opacity="0.82"/><stop offset="1" stop-color="#fff" stop-opacity="0.6"/></linearGradient>
    <mask id="m"><rect width="100%" height="100%" fill="url(#fade)"/></mask>
  </defs>
  <g mask="url(#m)">
    <g filter="url(#e)"><rect width="100%" height="100%" fill="#000" fill-opacity="0.04"/>${folds.join("")}</g>
    <rect width="100%" height="100%" filter="url(#mesh)" opacity="0.35"/>
  </g>
</svg>`;
}

function bowSvg(p) {
  const loop = "M-18,-8 C-70,-80 -190,-96 -200,-26 C-206,26 -120,40 -22,14 Z";
  const tail = "M-12,14 C-40,90 -78,170 -118,250 L-82,236 L-70,270 C-40,180 -12,100 8,22 Z";
  const crease = "M-24,-4 C-80,-50 -150,-60 -170,-30 M-24,6 C-90,10 -140,8 -170,-6";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="440" viewBox="-260 -140 520 440">
  <defs>${emboss("e", p.ribbon, { blur: 6, scale: 9, spec: 0.8, exp: 12, grain: 0.02 })}
    <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"/></filter>
    <clipPath id="c"><path d="${loop}"/><path d="${loop}" transform="scale(-1 1)"/><path d="${tail}"/><path d="${tail}" transform="scale(-1 1) rotate(-6)"/><rect x="-34" y="-30" width="68" height="60" rx="22"/></clipPath>
  </defs>
  <g transform="translate(6 14)" filter="url(#sh)" opacity="0.28">
    <path d="${loop}"/><path d="${loop}" transform="scale(-1 1)"/><path d="${tail}"/><path d="${tail}" transform="scale(-1 1) rotate(-6)"/><rect x="-34" y="-30" width="68" height="60" rx="22"/>
  </g>
  <g clip-path="url(#c)"><g filter="url(#e)">
    <path d="${loop}" fill-opacity="0.55"/><path d="${loop}" transform="scale(-1 1)" fill-opacity="0.55"/>
    <path d="${crease}" fill="none" stroke="#000" stroke-opacity="0.85" stroke-width="14"/><path d="${crease}" transform="scale(-1 1)" fill="none" stroke="#000" stroke-opacity="0.85" stroke-width="14"/>
    <path d="${tail}" fill-opacity="0.5"/><path d="${tail}" transform="scale(-1 1) rotate(-6)" fill-opacity="0.5"/>
    <rect x="-34" y="-30" width="68" height="60" rx="22" fill-opacity="0.95"/>
  </g></g>
</svg>`;
}

// Bogenrahmen der Karte mit Rosen in den Ecken (transparent, liegt auf dem Papier).
const FW = 1000;
const FH = 1800;
function frameSvg(p) {
  const arch = (inset) =>
    `M${inset},${FH - inset} L${inset},${360 + inset * 0.6} Q${inset},${120 + inset} ${FW / 2 - 150},${110 + inset} Q${FW / 2 - 40},${110 + inset} ${FW / 2},${40 + inset} Q${FW / 2 + 40},${110 + inset} ${FW / 2 + 150},${110 + inset} Q${FW - inset},${120 + inset} ${FW - inset},${360 + inset * 0.6} L${FW - inset},${FH - inset} Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${FW}" height="${FH}" viewBox="0 0 ${FW} ${FH}">
  <defs>${emboss("e", p.paper, { blur: 2.6, scale: 5, cutout: true })}
    <mask id="ring"><rect width="100%" height="100%" fill="#fff"/><path d="${arch(130)}" fill="#000"/></mask>
  </defs>
  <g filter="url(#e)">
    <path d="${arch(70)}" fill="#000" fill-opacity="0.32" mask="url(#ring)"/>
    <path d="${arch(96)}" fill="none" stroke="#000" stroke-opacity="0.7" stroke-width="5"/>
    <path d="${arch(150)}" fill="none" stroke="#000" stroke-opacity="0.55" stroke-width="3"/>
    ${rose(150, 150, 120)}${rose(FW - 150, 150, 120)}${rose(300, 95, 70, 0.55)}${rose(FW - 300, 95, 70, 0.55)}
    ${leafSpray(60, 330, 120, 160)}${leafSpray(FW - 60, 330, 120, -160)}${leafSpray(240, 60, 100, 100)}${leafSpray(FW - 240, 60, 100, -100)}
    ${rose(150, FH - 150, 110)}${rose(FW - 150, FH - 150, 110)}
    ${leafSpray(60, FH - 320, 110, 20)}${leafSpray(FW - 60, FH - 320, 110, -20)}${leafSpray(320, FH - 60, 100, 80)}${leafSpray(FW - 320, FH - 60, 100, -80)}
  </g>
</svg>`;
}

// Papier fuer die Seite: nahtlose Kachel, nur feine Koernung.
function paperTileSvg(p) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
  <defs>${emboss("e", p.paper, { grain: 0.08, scale: 3 })}</defs>
  <rect width="400" height="400" fill="#000" fill-opacity="0.01" filter="url(#e)"/>
</svg>`;
}

const ASSETS = [
  { name: "body", svg: bodySvg, alpha: true },
  { name: "flap", svg: flapSvg, alpha: true },
  { name: "curtain", svg: curtainSvg, alpha: true },
  { name: "bow", svg: bowSvg, alpha: true },
  { name: "frame", svg: frameSvg, alpha: true },
  { name: "paper", svg: paperTileSvg, alpha: false },
];

async function main() {
  const wanted = process.argv.slice(2);
  const keys = wanted.length ? wanted : Object.keys(PALETTES);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 2100 } });
  for (const key of keys) {
    const p = PALETTES[key];
    const dir = path.join("public/assets/relief", key);
    await mkdir(dir, { recursive: true });
    for (const asset of ASSETS) {
      await page.setContent(`<html><body style="margin:0;background:transparent">${asset.svg(p)}</body></html>`);
      const png = await page.locator("svg").screenshot({ omitBackground: true });
      const out = path.join(dir, `${asset.name}.webp`);
      await sharp(png).webp({ quality: asset.alpha ? 86 : 88, alphaQuality: 90 }).toFile(out);
      console.log(out);
    }
  }
  await browser.close();
}

main();
