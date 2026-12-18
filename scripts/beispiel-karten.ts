// Erzeugt die Beispiel-Tischkarten fuer die Startseite (einmal ausfuehren:
// npx tsx scripts/beispiel-karten.ts). Keine Datenbank noetig.
import { writeFileSync } from "node:fs";
import { buildCameraCardSvg } from "@/lib/camera-card";
import { CAMERA_CARD_LOOKS } from "@/lib/camera-card-looks";

(async () => {
  for (const look of CAMERA_CARD_LOOKS) {
    const svg = await buildCameraCardSvg({ size: "A6", look, title: "Elif & Jonas", tableName: "Tisch 4", shotLimit: 25, targetUrl: "https://www.einladi.de/erstellen?ziel=fotos" });
    // Ohne feste mm-Groesse, damit das Bild auf der Website frei skaliert.
    writeFileSync(`public/images/beispiel/karte-${look}.svg`, svg.replace(/width="105mm" height="148mm"/, 'width="420" height="592"'));
  }
  process.exit(0);
})();
