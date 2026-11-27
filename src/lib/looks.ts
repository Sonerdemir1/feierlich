// Die Looks der eigenen Paar-Seite. Ein Event bekommt das neue Design nur,
// wenn in seinem styleJson ein `look` steht — alle anderen Events sehen
// unveraendert aus. `envelope` sind die Farben, aus denen envelopeMaterialFor()
// den passenden Umschlag ableitet.
export type LookKey = "bordeaux" | "creme" | "nachtblau";

export type Look = {
  name: string;
  colors: { primary: string; accent: string; background: string };
  envelope: { primary: string; accent: string; background: string };
};

export const LOOKS: Record<LookKey, Look> = {
  bordeaux: {
    name: "Bordeaux",
    colors: { primary: "#F7EFE2", accent: "#E2BD74", background: "#1C1012" },
    envelope: { primary: "#6B1420", accent: "#C9A227", background: "#6B1420" },
  },
  creme: {
    name: "Creme-Gold",
    colors: { primary: "#F9F3E7", accent: "#E5C884", background: "#2A2318" },
    envelope: { primary: "#F4ECDC", accent: "#C9A227", background: "#F4ECDC" },
  },
  nachtblau: {
    name: "Nachtblau",
    colors: { primary: "#EFF1F8", accent: "#D9BE7C", background: "#0E1526" },
    envelope: { primary: "#16213E", accent: "#C9A227", background: "#16213E" },
  },
};

export function lookKeyFrom(value: unknown): LookKey | null {
  return typeof value === "string" && Object.hasOwn(LOOKS, value) ? (value as LookKey) : null;
}
