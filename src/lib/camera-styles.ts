// Die waehlbaren Kameramodelle. Eine Stelle fuer Kamera, Dashboard und
// Startseite, damit Name, Farbe und Bild-Look nie auseinanderlaufen.

export type CameraStyleId = "klassik" | "schwarzweiss" | "blitz90" | "sofortbild";

export type CameraStyle = {
  id: CameraStyleId;
  name: { de: string; tr: string };
  hint: { de: string; tr: string };
  body: string; // Gehaeusefarbe
  ink: string; // Schrift auf dem Gehaeuse
  // Nur fuer die Live-Vorschau im Sucher. Das gespeicherte Bild entsteht in retro.ts.
  previewFilter: string;
};

export const CAMERA_STYLES: CameraStyle[] = [
  {
    id: "klassik",
    name: { de: "Klassiker", tr: "Klasik" },
    hint: { de: "Warm, mit Korn und Datum", tr: "Sıcak, grenli, tarihli" },
    body: "#d8a23f",
    ink: "#2b1d08",
    previewFilter: "sepia(0.18) saturate(1.1) contrast(1.04)",
  },
  {
    id: "schwarzweiss",
    name: { de: "Schwarz-Weiß", tr: "Siyah-Beyaz" },
    hint: { de: "Zeitlos wie ein altes Fotoalbum", tr: "Eski albüm gibi zamansız" },
    body: "#2a2826",
    ink: "#f1ece3",
    previewFilter: "grayscale(1) contrast(1.12)",
  },
  {
    id: "blitz90",
    name: { de: "90er Blitz", tr: "90'lar flaş" },
    hint: { de: "Knallige Farben, harter Blitz", tr: "Canlı renkler, sert flaş" },
    body: "#2e6a70",
    ink: "#eef7f5",
    previewFilter: "saturate(1.45) contrast(1.18) brightness(1.06)",
  },
  {
    id: "sofortbild",
    name: { de: "Sofortbild", tr: "Anında baskı" },
    hint: { de: "Weich, hell und ein bisschen verblasst", tr: "Yumuşak, açık, hafif soluk" },
    body: "#e7cfc4",
    ink: "#4a2f2a",
    previewFilter: "sepia(0.1) saturate(0.85) contrast(0.9) brightness(1.08)",
  },
];

export function cameraStyleFrom(value: unknown): CameraStyle {
  return CAMERA_STYLES.find((s) => s.id === value) ?? CAMERA_STYLES[0];
}
