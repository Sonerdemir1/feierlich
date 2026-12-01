import type { Metadata } from "next";
import { LOOKS, lookKeyFrom } from "@/lib/looks";
import { Preview } from "./Preview";
import { samplePhotoFor } from "../sample";

export const metadata: Metadata = { title: "Vorschau – einladi", robots: { index: false } };

// Inhalt des Handys auf der Startseite: die fertige Paar-Seite ohne Umschlag.
export default async function Page({ searchParams }: PageProps<"/beispiel/vorschau">) {
  const sp = await searchParams;
  const key = lookKeyFrom(sp.look) ?? "bordeaux";
  const photoUrl = samplePhotoFor(key);
  return <Preview veil={LOOKS[key].colors.background} photoUrl={photoUrl} />;
}
