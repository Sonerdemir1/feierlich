// Die Looks der eigenen Paar-Seite. Ein Event bekommt das neue Design nur,
// wenn in seinem styleJson ein `look` steht — alle anderen Events sehen
// unveraendert aus. `envelope` sind die Farben, aus denen envelopeMaterialFor()
// den passenden Umschlag ableitet.
export type LookKey = "bordeaux" | "creme" | "nachtblau";

export type Look = {
  name: string;
  hint: string;
  // Bestehende Vorlage, an der ein neues Event technisch haengt.
  templateName: string;
  // Bild des geschlossenen Umschlags fuer die Auswahl.
  cover: string;
  colors: { primary: string; accent: string; background: string };
  envelope: { primary: string; accent: string; background: string };
};

export const LOOKS: Record<LookKey, Look> = {
  bordeaux: {
    name: "Bordeaux",
    hint: "Für Kına und Düğün",
    templateName: "Bordo Çerçeve",
    cover: "/assets/envelope-videos/bordeaux-rose.jpg",
    colors: { primary: "#F7EFE2", accent: "#E2BD74", background: "#1C1012" },
    envelope: { primary: "#6B1420", accent: "#C9A227", background: "#6B1420" },
  },
  creme: {
    name: "Creme-Gold",
    hint: "Hell und klassisch",
    templateName: "Fildişi Saray",
    cover: "/assets/envelope-videos/creme-rose.jpg",
    colors: { primary: "#F9F3E7", accent: "#E5C884", background: "#2A2318" },
    envelope: { primary: "#F4ECDC", accent: "#C9A227", background: "#F4ECDC" },
  },
  nachtblau: {
    name: "Nachtblau",
    hint: "Edel und festlich",
    templateName: "Lacivert Nakış",
    cover: "/assets/envelope-videos/nachtblau-rose.jpg",
    colors: { primary: "#EFF1F8", accent: "#D9BE7C", background: "#0E1526" },
    envelope: { primary: "#16213E", accent: "#C9A227", background: "#16213E" },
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
