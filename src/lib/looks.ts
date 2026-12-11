// Die Looks der eigenen Paar-Seite. Ein Event bekommt das neue Design nur,
// wenn in seinem styleJson ein `look` steht — alle anderen Events sehen
// unveraendert aus. `envelope` sind die Farben, aus denen envelopeMaterialFor()
// den passenden Umschlag ableitet.
import type { EnvelopeScene } from "@/components/marketing/CinematicEnvelope";

export type LookKey =
  | "bordeaux"
  | "creme"
  | "nachtblau"
  | "smaragd"
  | "onyx"
  | "rose"
  | "salbei"
  | "perle"
  | "elfenbein"
  | "puder"
  | "lindgruen"
  | "taube";

// Relief-Looks: gepraegtes Papier, Wachssiegel mit Initialen, Tuell mit
// Schleife, Karte mit Bogenrahmen und Rubbel-Foto. Bilder in `art` erzeugt
// scripts/relief-art.mjs (Ordnername = Palette dort).
export type Relief = {
  art: string;
  paper: string;
  ink: string;
  muted: string;
  accent: string;
  wax: string;
};

export type Look = {
  name: string;
  hint: string;
  // Bestehende Vorlage, an der ein neues Event technisch haengt.
  templateName: string;
  // Bild des geschlossenen Umschlags fuer die Auswahl.
  cover: string;
  // Oeffnung: Video, oder (ohne Video) Foto mit programmiert aufklappender
  // Lasche. In Prozent des Fotos: flap = Umriss der Lasche samt Siegel,
  // opening = V-foermige Oeffnung darunter, seal = Mitte des Siegels.
  // Genau eins von beiden: Video-/Foto-Umschlag oder Relief-Umschlag.
  scene?: EnvelopeScene;
  relief?: Relief;
  colors: { primary: string; accent: string; background: string };
  envelope: { primary: string; accent: string; background: string };
};

export const LOOKS: Record<LookKey, Look> = {
  bordeaux: {
    name: "Bordeaux",
    hint: "Für Kına und Düğün",
    templateName: "Bordo Çerçeve",
    cover: "/assets/envelope-videos/bordeaux-rose.jpg",
    scene: {
      video: "/assets/envelope-videos/bordeaux-rose.mp4",
      poster: "/assets/envelope-videos/bordeaux-rose.jpg",
      tone: "#2e0f14",
    },
    colors: { primary: "#F7EFE2", accent: "#E2BD74", background: "#1C1012" },
    envelope: { primary: "#6B1420", accent: "#C9A227", background: "#6B1420" },
  },
  creme: {
    name: "Creme-Gold",
    hint: "Hell und klassisch",
    templateName: "Fildişi Saray",
    cover: "/assets/envelope-videos/creme-rose.jpg",
    scene: {
      video: "/assets/envelope-videos/creme-rose.mp4",
      poster: "/assets/envelope-videos/creme-rose.jpg",
      tone: "#6f624c",
    },
    colors: { primary: "#F9F3E7", accent: "#E5C884", background: "#2A2318" },
    envelope: { primary: "#F4ECDC", accent: "#C9A227", background: "#F4ECDC" },
  },
  nachtblau: {
    name: "Nachtblau",
    hint: "Edel und festlich",
    templateName: "Lacivert Nakış",
    cover: "/assets/envelope-videos/nachtblau-rose.jpg",
    scene: {
      video: "/assets/envelope-videos/nachtblau-rose.mp4",
      poster: "/assets/envelope-videos/nachtblau-rose.jpg",
      tone: "#070d1d",
    },
    colors: { primary: "#EFF1F8", accent: "#D9BE7C", background: "#0E1526" },
    envelope: { primary: "#16213E", accent: "#C9A227", background: "#16213E" },
  },
  smaragd: {
    name: "Smaragd",
    hint: "Edel in Grün",
    templateName: "Fildişi Saray",
    cover: "/assets/envelope-videos/smaragd-rose.jpg",
    scene: {
      video: "/assets/envelope-videos/smaragd-rose.mp4",
      poster: "/assets/envelope-videos/smaragd-rose.jpg",
      tone: "#0b1d13",
    },
    colors: { primary: "#F7F2E8", accent: "#D9BE7C", background: "#0C1F17" },
    envelope: { primary: "#1B4D33", accent: "#C9A227", background: "#1B4D33" },
  },
  onyx: {
    name: "Onyx",
    hint: "Schwarz mit Gold",
    templateName: "Lacivert Nakış",
    cover: "/assets/envelope-videos/onyx-rose.jpg",
    scene: {
      video: "/assets/envelope-videos/onyx-rose.mp4",
      poster: "/assets/envelope-videos/onyx-rose.jpg",
      tone: "#0e0f11",
    },
    colors: { primary: "#F7F2E8", accent: "#D8B866", background: "#101012" },
    envelope: { primary: "#17181B", accent: "#C9A227", background: "#17181B" },
  },
  rose: {
    name: "Rosé",
    hint: "Zart und romantisch",
    templateName: "Fildişi Saray",
    cover: "/assets/envelope-videos/rose-rose.jpg",
    scene: {
      video: "/assets/envelope-videos/rose-rose.mp4",
      poster: "/assets/envelope-videos/rose-rose.jpg",
      tone: "#7a4f4b",
    },
    colors: { primary: "#F7F2E8", accent: "#E6B9A6", background: "#2B181B" },
    envelope: { primary: "#D9A9A2", accent: "#C9A227", background: "#D9A9A2" },
  },
  salbei: {
    name: "Salbei",
    hint: "Natürlich, für Feiern im Grünen",
    templateName: "Bordo Çerçeve",
    cover: "/assets/envelope-videos/salbei-rose.jpg",
    scene: {
      video: "/assets/envelope-videos/salbei-rose.mp4",
      poster: "/assets/envelope-videos/salbei-rose.jpg",
      tone: "#454c35",
    },
    colors: { primary: "#F7F2E8", accent: "#D8D3AE", background: "#1B2117" },
    envelope: { primary: "#7C8663", accent: "#C9A227", background: "#7C8663" },
  },
  perle: {
    name: "Perlweiß",
    hint: "Hell und zeitlos",
    templateName: "Fildişi Saray",
    cover: "/assets/envelope-videos/perle-rose.jpg",
    scene: {
      video: "/assets/envelope-videos/perle-rose.mp4",
      poster: "/assets/envelope-videos/perle-rose.jpg",
      tone: "#8d8378",
    },
    colors: { primary: "#F7F2E8", accent: "#E3BDB0", background: "#241A1B" },
    envelope: { primary: "#E9E3DA", accent: "#C9A227", background: "#E9E3DA" },
  },
  elfenbein: reliefLook("Elfenbein", "Relief mit Schleife", "elfenbein", {
    paper: "#E9DECD",
    ink: "#4B3D30",
    muted: "#857260",
    accent: "#A8875C",
    wax: "#F0E6D6",
  }),
  puder: reliefLook("Puder", "Relief in zartem Rosé", "puder", {
    paper: "#E8D3CA",
    ink: "#553B37",
    muted: "#8C6C65",
    accent: "#AC7C6E",
    wax: "#F1E0D8",
  }),
  lindgruen: reliefLook("Lindgrün", "Relief, natürlich und hell", "lindgruen", {
    paper: "#D6DCC9",
    ink: "#343E2C",
    muted: "#68745C",
    accent: "#87936B",
    wax: "#E3E8D8",
  }),
  taube: reliefLook("Taubenblau", "Relief in kühlem Blau", "taube", {
    paper: "#D3DCE4",
    ink: "#2C3A4A",
    muted: "#64768A",
    accent: "#7F93A9",
    wax: "#E1E8EE",
  }),
};

// Farben der Relief-Looks als CSS-Variablen fuer Seite, Karte und Abschnitte.
export function reliefVars(relief: Relief): Record<string, string> {
  return {
    "--paper": relief.paper,
    "--paper-tile": `url(${relief.art}/paper.webp)`,
    "--cp-ink": relief.ink,
    "--cp-muted": relief.muted,
    "--cp-gold": relief.accent,
  };
}

// Relief-Looks: Text dunkel auf hellem Papier (colors.primary = Schrift).
function reliefLook(name: string, hint: string, folder: string, r: Omit<Relief, "art">): Look {
  return {
    name,
    hint,
    templateName: "Fildişi Saray",
    cover: `/assets/relief/${folder}/cover.webp`,
    relief: { art: `/assets/relief/${folder}`, ...r },
    colors: { primary: r.ink, accent: r.accent, background: r.paper },
    envelope: { primary: r.paper, accent: r.accent, background: r.paper },
  };
}

export function lookKeyFrom(value: unknown): LookKey | null {
  return typeof value === "string" && Object.hasOwn(LOOKS, value) ? (value as LookKey) : null;
}

// Liest den Look aus Event.styleJson (null = altes Karten-Design).
export function lookFromStyleJson(styleJson: string | null | undefined): LookKey | null {
  if (!styleJson) return null;
  try {
    return lookKeyFrom(JSON.parse(styleJson)?.look);
  } catch {
    return null;
  }
}

// Beim Zuruecksetzen des Designs bleibt der gewaehlte Look erhalten.
export function lookOnlyStyleJson(styleJson: string | null | undefined): string | null {
  const look = lookFromStyleJson(styleJson);
  return look ? JSON.stringify({ look }) : null;
}

// Türkische Namen der Looks (für die türkische Startseite).
const NAMES_TR: Record<LookKey, string> = {
  bordeaux: "Bordo",
  creme: "Krem-Altın",
  nachtblau: "Gece Mavisi",
  smaragd: "Zümrüt",
  onyx: "Oniks",
  rose: "Gül Pembesi",
  salbei: "Adaçayı",
  perle: "İnci Beyazı",
  elfenbein: "Fildişi",
  puder: "Pudra",
  lindgruen: "Ihlamur Yeşili",
  taube: "Güvercin Mavisi",
};

export function lookName(key: LookKey, locale: "de" | "tr" = "de"): string {
  return locale === "tr" ? NAMES_TR[key] : LOOKS[key].name;
}
