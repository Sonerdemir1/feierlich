import { qrSvg } from "./qr";
import { LOOKS, type LookKey } from "./looks";
import { PRINT_SIZE_MM, escapeXml, extractQrInner, type PrintSize } from "./qr-design";

// Tisch-Kaertchen fuer die Einwegkamera: gleiche Farben wie die gewaehlten
// Relief-Einladungen, in der Mitte eine Polaroid mit dem QR-Code. Der Code
// bleibt bewusst gerade und dunkel auf hellem Grund (zuverlaessiges Scannen).
export { CAMERA_CARD_LOOKS, cameraCardLookFrom } from "./camera-card-looks";

export async function buildCameraCardSvg(p: {
  size: PrintSize;
  look: LookKey;
  title: string; // z. B. "Elif & Jonas"
  tableName?: string;
  shotLimit: number;
  targetUrl: string;
}): Promise<string> {
  const { width: W, height: H } = PRINT_SIZE_MM[p.size];
  const relief = LOOKS[p.look].relief;
  const paper = relief?.paper ?? "#E9DECD";
  const ink = relief?.ink ?? "#4B3D30";
  const muted = relief?.muted ?? "#857260";
  const accent = relief?.accent ?? "#A8875C";

  const qr = extractQrInner(await qrSvg(p.targetUrl, { dark: "#1c1612", light: "#ffffff" }));

  // Polaroid: Breite 68 % der Karte, unten breiter weisser Rand.
  const pw = W * 0.62;
  const border = pw * 0.07;
  const photo = pw - border * 2;
  const ph = border + photo + pw * 0.2;
  const px = (W - pw) / 2;
  const py = H * 0.245;
  const qrSize = photo * 0.8;
  const qrX = px + border + (photo - qrSize) / 2;
  const qrY = py + border + (photo - qrSize) / 2;
  const s = W / 105; // Schrift skaliert mit der Kartenbreite (A6 = 105 mm)

  const hint = `${p.shotLimit} Bilder pro Person`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${paper}" />
  <rect x="${4 * s}" y="${4 * s}" width="${W - 8 * s}" height="${H - 8 * s}" fill="none" stroke="${accent}" stroke-width="${0.3 * s}" />
  <text x="${W / 2}" y="${H * 0.1}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${2.9 * s}" letter-spacing="${0.9 * s}" fill="${accent}">EINWEGKAMERA</text>
  <text x="${W / 2}" y="${H * 0.1 + 9 * s}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="${6.6 * s}" fill="${ink}">${escapeXml(p.title)}</text>
  ${p.tableName ? `<text x="${W / 2}" y="${H * 0.1 + 15 * s}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${3 * s}" letter-spacing="${0.4 * s}" fill="${muted}">${escapeXml(p.tableName.toUpperCase())}</text>` : ""}
  <rect x="${px + 0.8 * s}" y="${py + 1.4 * s}" width="${pw}" height="${ph}" fill="#000" opacity="0.14" />
  <rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="#fbf8f1" />
  <rect x="${px + border}" y="${py + border}" width="${photo}" height="${photo}" fill="${paper}" />
  <rect x="${qrX - 2.4 * s}" y="${qrY - 2.4 * s}" width="${qrSize + 4.8 * s}" height="${qrSize + 4.8 * s}" fill="#ffffff" />
  <svg x="${qrX}" y="${qrY}" width="${qrSize}" height="${qrSize}" viewBox="${qr.viewBox}">${qr.inner}</svg>
  <text x="${W / 2}" y="${py + border + photo + (ph - border - photo) * 0.62}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="${5.2 * s}" fill="${ink}">Knips mit!</text>
  <text x="${W / 2}" y="${py + ph + 10 * s}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${3.5 * s}" fill="${ink}">Code scannen, Kamera öffnet sich sofort.</text>
  <text x="${W / 2}" y="${py + ph + 15.5 * s}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${3.1 * s}" fill="${muted}">${escapeXml(hint)} · Kein App-Download nötig</text>
  <text x="${W / 2}" y="${py + ph + 21 * s}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${3.1 * s}" fill="${muted}">Die Fotos erscheinen nach der Feier.</text>
  <text x="${W / 2}" y="${H - 7 * s}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${2.5 * s}" letter-spacing="${0.5 * s}" fill="${accent}">EINLADI.DE</text>
</svg>`;
}
