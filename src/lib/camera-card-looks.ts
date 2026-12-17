import type { LookKey } from "./looks";

// Eigene kleine Datei ohne Server-Abhaengigkeiten, damit auch die
// Dashboard-Oberflaeche (Client) die Farbauswahl benutzen kann.
export const CAMERA_CARD_LOOKS: LookKey[] = ["elfenbein", "puder", "lindgruen", "taube"];

export function cameraCardLookFrom(value: string | null | undefined): LookKey {
  return CAMERA_CARD_LOOKS.find((k) => k === value) ?? "elfenbein";
}
