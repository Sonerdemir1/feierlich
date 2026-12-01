import type { CouplePageData } from "@/components/einladung/CouplePage";

export const SAMPLE: CouplePageData = {
  // Beispielfotos aus Envato Elements (siehe docs/asset-register.md).
  photoUrl: "/images/beispiel/paar-tag.jpg",
  intro: "Wir möchten den schönsten Tag unseres Lebens mit euch feiern",
  nameOne: "Elif",
  nameTwo: "Jonas",
  startsAt: "2027-06-12T15:00:00+02:00",
  dateText: "12. Juni 2027",
  weekday: "Samstag",
  timeText: "15:00 Uhr",
  venue: { name: "Festsaal Beispiel", address: "Musterstraße 1, 12345 Musterstadt" },
  program: [
    { time: "15:00", title: "Empfang" },
    { time: "16:00", title: "Trauung" },
    { time: "18:30", title: "Abendessen" },
    { time: "21:00", title: "Tanz und Feier" },
  ],
  dresscode: { title: "Festlich elegant", note: "Wir freuen uns über warme Töne.", colors: ["#6b1f33", "#c99f6b", "#e8d9c4", "#4c4433"] },
  menu: [
    { course: "Vorspeise", dish: "Linsensuppe" },
    { course: "Hauptgang", dish: "Lammbraten" },
    { course: "Dessert", dish: "Baklava" },
  ],
  rsvpDeadline: "1. Mai 2027",
};

// Zu den dunklen Abend-Looks passt das Abendfoto.
export function samplePhotoFor(look: string) {
  return look === "nachtblau" || look === "onyx" ? "/images/beispiel/paar-abend.jpg" : SAMPLE.photoUrl;
}
