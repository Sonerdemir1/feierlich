import type { Metadata } from "next";
import { LOOKS, lookKeyFrom } from "@/lib/looks";
import { Preview } from "./Preview";
import { samplePhotoFor } from "../sample";

export const metadata: Metadata = { title: "Vorschau – einladi", robots: { index: false } };

// Inhalt des Handys auf der Startseite: erst der Umschlag zum Antippen, dann die fertige Paar-Seite.
export default async function Page({ searchParams }: PageProps<"/beispiel/vorschau">) {
  const sp = await searchParams;
  const key = lookKeyFrom(sp.look) ?? "bordeaux";
  const photoUrl = samplePhotoFor(key);
  return <Preview look={key} veil={LOOKS[key].colors.background} photoUrl={photoUrl} tr={sp.lang === "tr"} />;
}
