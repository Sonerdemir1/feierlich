import type { Metadata } from "next";
import { BeispielClient } from "./BeispielClient";

export const metadata: Metadata = {
  title: "Beispieleinladung – einladi",
  robots: { index: false },
};

export default function Page() {
  return <BeispielClient />;
}
