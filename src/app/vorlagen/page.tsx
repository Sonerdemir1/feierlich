import type { Metadata } from "next";
import { VorlagenGallery } from "./VorlagenGallery";

export const metadata: Metadata = { title: "Looks – einladi" };

export default function VorlagenPage() {
  return <VorlagenGallery />;
}
