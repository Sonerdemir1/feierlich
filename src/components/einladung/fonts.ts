// Eigene Datei ohne "use client": auch die Server-Seite /e/[slug] liest die
// Schriftwerte (aus einem Client-Modul kaemen sie dort als undefined an).
import { Cormorant_Garamond, Great_Vibes } from "next/font/google";

export const serif = Cormorant_Garamond({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"] });
export const script = Great_Vibes({ subsets: ["latin", "latin-ext"], weight: "400" });
