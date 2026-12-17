// Einwegkamera: "Ist der Film schon entwickelt?" — EINE Stelle, die
// Gaeste-Seite, Live-Wand, Kamera und Dashboard gemeinsam benutzen, damit
// sie nie auseinanderlaufen.

export type RevealMode = "instant" | "manual" | "scheduled";

export type FilmEvent = {
  revealMode: string;
  revealAt: Date | null;
  revealedAt: Date | null;
};

export const DEFAULT_SHOT_LIMIT = 25;
export const MIN_SHOT_LIMIT = 1;
export const MAX_SHOT_LIMIT = 100;

export function normalizeRevealMode(value: string | null | undefined): RevealMode {
  return value === "manual" || value === "scheduled" ? value : "instant";
}

// true = Fotos duerfen Gaesten gezeigt werden.
export function isDeveloped(event: FilmEvent, now: Date = new Date()): boolean {
  const mode = normalizeRevealMode(event.revealMode);
  if (mode === "instant") return true;
  if (event.revealedAt) return true;
  if (mode === "scheduled" && event.revealAt) return event.revealAt.getTime() <= now.getTime();
  return false;
}

export function clampShotLimit(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SHOT_LIMIT;
  return Math.min(MAX_SHOT_LIMIT, Math.max(MIN_SHOT_LIMIT, Math.round(value)));
}

// Gleiches Muster wie in der Kamera: nur 16-64 Zeichen aus [A-Za-z0-9_-].
export function validShooterKey(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(value);
}
