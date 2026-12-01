import { headers } from "next/headers";

// Einfache Bremse gegen Skript-Angriffe (Passwort raten, Mail- und
// Upload-Flut). Liegt im Arbeitsspeicher — reicht, solange die App als ein
// einzelner Server laeuft. Bei mehreren Instanzen braucht es einen
// gemeinsamen Speicher.
const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (hits.size > 10_000) {
    for (const [k, v] of hits) if (v.resetAt < now) hits.delete(k);
  }
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > max;
}

// X-Real-IP setzt der Railway-Eingang selbst; der erste Wert aus
// X-Forwarded-For liesse sich vom Absender frei erfinden.
export function ipFrom(h: Headers): string {
  return h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}

export async function clientIp(): Promise<string> {
  return ipFrom(await headers());
}

export const MINUTE = 60 * 1000;
export const HOUR = 60 * MINUTE;
