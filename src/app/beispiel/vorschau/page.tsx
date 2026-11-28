import type { Metadata } from "next";
import { LOOKS, lookKeyFrom } from "@/lib/looks";
import { Preview } from "./Preview";

export const metadata: Metadata = { title: "Vorschau – einladi", robots: { index: false } };

// Inhalt des Handys auf der Startseite: die fertige Paar-Seite ohne Umschlag.
export default async function Page({ searchParams }: PageProps<"/beispiel/vorschau">) {
  const sp = await searchParams;
  const look = LOOKS[lookKeyFrom(sp.look) ?? "bordeaux"];
  return <Preview veil={look.colors.background} />;
}
