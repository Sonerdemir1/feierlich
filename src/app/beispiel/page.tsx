import type { Metadata } from "next";
import { lookKeyFrom } from "@/lib/looks";
import { BeispielClient } from "./BeispielClient";

export const metadata: Metadata = {
  title: "Beispieleinladung – einladi",
  robots: { index: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ look?: string }> }) {
  const sp = await searchParams;
  return <BeispielClient look={lookKeyFrom(sp.look) ?? "bordeaux"} />;
}
