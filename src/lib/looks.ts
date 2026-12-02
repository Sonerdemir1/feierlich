// Die Looks der eigenen Paar-Seite. Ein Event bekommt das neue Design nur,
// wenn in seinem styleJson ein `look` steht — alle anderen Events sehen
// unveraendert aus. `envelope` sind die Farben, aus denen envelopeMaterialFor()
// den passenden Umschlag ableitet.
import type { EnvelopeScene } from "@/components/marketing/CinematicEnvelope";

export type LookKey = "bordeaux" | "creme" | "nachtblau" | "smaragd" | "onyx" | "rose" | "salbei" | "perle";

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
  scene: EnvelopeScene;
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
    cover: "/assets/envelopes/smaragd-klein.jpg",
    scene: {
      poster: "/assets/envelopes/smaragd.jpg",
      tone: "#0b1d13",
      inside: "#06120c",
      seal: "50% 49%",
      opening: "polygon(0% 0%, 100% 0%, 100% 30%, 50% 71%, 0% 30%)",
      flap: "polygon(0% 0%, 100% 0%, 100% 30%, 68.5% 43.6%, 69.8% 49%, 68.8% 54%, 64% 58%, 57% 59.9%, 50% 60.2%, 43% 59.4%, 36% 56.6%, 32% 52%, 30.8% 47%, 32% 43.6%, 0% 30%)",
    },
    colors: { primary: "#F7F2E8", accent: "#D9BE7C", background: "#0C1F17" },
    envelope: { primary: "#1B4D33", accent: "#C9A227", background: "#1B4D33" },
  },
  onyx: {
    name: "Onyx",
    hint: "Schwarz mit Gold",
    templateName: "Lacivert Nakış",
    cover: "/assets/envelopes/onyx-klein.jpg",
    scene: {
      poster: "/assets/envelopes/onyx.jpg",
      tone: "#0e0f11",
      inside: "#050506",
      seal: "50% 50%",
      opening: "polygon(0% 0%, 100% 0%, 100% 20.9%, 50% 74%, 0% 20.9%)",
      flap: "polygon(0% 0%, 100% 0%, 100% 20.9%, 64.8% 44.6%, 68% 47%, 68.8% 51%, 66.4% 56%, 60% 59.2%, 50% 60.8%, 41% 59.8%, 34.4% 56.4%, 31.4% 50.5%, 32.4% 46%, 35.2% 44.6%, 0% 20.9%)",
    },
    colors: { primary: "#F7F2E8", accent: "#D8B866", background: "#101012" },
    envelope: { primary: "#17181B", accent: "#C9A227", background: "#17181B" },
  },
  rose: {
    name: "Rosé",
    hint: "Zart und romantisch",
    templateName: "Fildişi Saray",
    cover: "/assets/envelopes/rose-klein.jpg",
    scene: {
      poster: "/assets/envelopes/rose.jpg",
      tone: "#7a4f4b",
      inside: "#4a2c2b",
      seal: "50% 48%",
      opening: "polygon(0% 0%, 100% 0%, 100% 54%, 50% 71%, 0% 54%)",
      flap: "polygon(0% 0%, 100% 0%, 100% 20.2%, 66% 41.4%, 66% 42.4%, 100% 42.4%, 100% 53.6%, 67.4% 53.6%, 65% 55.9%, 58% 57.8%, 50% 58.3%, 42% 57.5%, 35% 55%, 32.6% 53.6%, 0% 53.6%, 0% 42.4%, 34% 42.4%, 34% 41.2%, 0% 20.6%)",
    },
    colors: { primary: "#F7F2E8", accent: "#E6B9A6", background: "#2B181B" },
    envelope: { primary: "#D9A9A2", accent: "#C9A227", background: "#D9A9A2" },
  },
  salbei: {
    name: "Salbei",
    hint: "Natürlich, für Feiern im Grünen",
    templateName: "Bordo Çerçeve",
    cover: "/assets/envelopes/salbei-klein.jpg",
    scene: {
      poster: "/assets/envelopes/salbei.jpg",
      tone: "#454c35",
      inside: "#2b3121",
      seal: "50% 48%",
      opening: "polygon(0% 0%, 100% 0%, 100% 25%, 50% 72%, 36% 69%, 0% 25%)",
      flap: "polygon(0% 0%, 100% 0%, 100% 25%, 63.4% 46.8%, 63.6% 50%, 61.4% 53.8%, 56% 56.5%, 50.5% 56.4%, 49.4% 58%, 44% 63%, 38% 65.8%, 36.4% 64.8%, 39.4% 59%, 42% 55.2%, 38.4% 52.8%, 36.6% 49%, 36.8% 46.8%, 0% 25%)",
    },
    colors: { primary: "#F7F2E8", accent: "#D8D3AE", background: "#1B2117" },
    envelope: { primary: "#7C8663", accent: "#C9A227", background: "#7C8663" },
  },
  perle: {
    name: "Perlweiß",
    hint: "Hell mit Prägung",
    templateName: "Fildişi Saray",
    cover: "/assets/envelopes/perle-klein.jpg",
    scene: {
      poster: "/assets/envelopes/perle.jpg",
      tone: "#8d8378",
      inside: "#6f655b",
      seal: "50% 51%",
      opening: "polygon(0% 0%, 100% 0%, 100% 29%, 50% 70%, 0% 30.6%)",
      flap: "polygon(0% 0%, 100% 0%, 100% 29%, 86% 36.2%, 71.5% 44%, 65.6% 47%, 66.4% 50%, 65% 54.8%, 60% 58.8%, 50% 60.2%, 42% 58.8%, 36.4% 55%, 34.6% 50%, 36% 46.4%, 29% 44.2%, 14% 38.4%, 0% 30.6%)",
    },
    colors: { primary: "#F7F2E8", accent: "#E3BDB0", background: "#241A1B" },
    envelope: { primary: "#E9E3DA", accent: "#C9A227", background: "#E9E3DA" },
  },
};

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
};

export function lookName(key: LookKey, locale: "de" | "tr" = "de"): string {
  return locale === "tr" ? NAMES_TR[key] : LOOKS[key].name;
}
