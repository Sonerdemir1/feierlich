import type { Metadata } from "next";
import { LOOKS } from "@/lib/looks";
import { script, serif } from "@/components/einladung/fonts";
import { CameraCard } from "@/components/gallery/CameraCard";
import { Polaroid } from "@/components/gallery/Polaroid";
import wall from "@/components/gallery/polaroid.module.css";

export const metadata: Metadata = { title: "Beispiel-Album – einladi", robots: { index: false } };

const SHOTS = [
  ["gaeste-tanz.jpg", "Lena"],
  ["gaeste-wunderkerzen.jpg", "Mehmet"],
  ["gaeste-freunde.jpg", "Tom"],
  ["gaeste-braut-tanzt.jpg", "Ayşe"],
  ["paar-tag.jpg", "Gül"],
  ["paar-abend.jpg", "Deniz"],
];

// Inhalt des rechten Handys auf der Startseite: die Galerie genau so, wie sie
// Gaeste eines gebuchten Paares sehen (gleiche Bausteine wie /e/[slug]).
export default async function Page({ searchParams }: PageProps<"/beispiel/album">) {
  const lang = (await searchParams).lang === "tr" ? "tr" : "de";
  const colors = LOOKS.bordeaux.colors;
  return (
    <main className={`iv-page look-page ${serif.className}`} style={{ minHeight: "100vh", background: colors.background, color: colors.primary, fontFamily: serif.style.fontFamily }}>
      <section className="iv-section">
        <div className="iv-inner" style={{ maxWidth: 640 }}>
          <div className="iv-head">
            <span className="iv-eyebrow">{lang === "tr" ? "Anılarımız" : "Unsere Erinnerungen"}</span>
            <h2 className="iv-heading" style={{ fontFamily: script.style.fontFamily, color: colors.primary }}>
              {lang === "tr" ? "En güzel anlarınızı paylaşın" : "Teilt eure schönsten Momente"}
            </h2>
          </div>
          <CameraCard href="#" color={colors.primary} shots={25} mode="film" lang={lang} />
          <div className={wall.banner}>
            <strong style={{ color: colors.accent }}>{lang === "tr" ? "Film develope edildi!" : "Der Film ist entwickelt!"}</strong>
            <span style={{ fontSize: 13.5, opacity: 0.8 }}>{lang === "tr" ? "İşte herkesin çektiği fotoğraflar." : "Hier sind die Bilder von euch allen."}</span>
          </div>
          <div className={`${wall.wall} ${wall.playing}`}>
            {SHOTS.map(([src, name], i) => (
              <Polaroid key={src} index={i} delay={i * 0.18} caption={name}>
                {/* eslint-disable-next-line @next/next/no-img-element -- lizenziertes Beispielfoto */}
                <img src={`/images/beispiel/${src}`} alt="" style={{ display: "block", width: "100%", aspectRatio: "1", objectFit: "cover" }} />
              </Polaroid>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
