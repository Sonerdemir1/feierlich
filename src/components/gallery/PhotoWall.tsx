"use client";

import { useEffect, useRef, useState } from "react";
import { PhotoTagger } from "./PhotoTagger";
import { Polaroid } from "./Polaroid";
import styles from "./polaroid.module.css";

type Photo = { id: string; mediaId: string; url: string; type: string; uploaderName?: string | null; tags: { id: string; firstName: string }[] };
type TaggedGuest = { id: string; firstName: string; count: number };
type Colors = { primary: string; accent: string; background: string };

// Haelt den Filter-State fuer die Foto-/Video-Wand. Muss ein Client-
// Component sein (useState) — page.tsx selbst ist ein async Server
// Component (Prisma-Zugriff, notFound()) und kann keine Hooks halten,
// daher liegt der State hier statt direkt auf Seitenebene.
export function PhotoWall({
  eventId,
  photos,
  taggedGuests,
  colors,
  develop = false,
  lang = "de",
}: {
  eventId: string;
  photos: Photo[];
  taggedGuests: TaggedGuest[];
  colors: Colors;
  // true = der Film wurde gerade entwickelt: beim ersten Ansehen auf diesem
  // Geraet "entwickeln" sich die Polaroids der Reihe nach.
  develop?: boolean;
  lang?: "de" | "tr";
}) {
  const [selectedGuestId, setSelectedGuestId] = useState<string | null>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const [findQuery, setFindQuery] = useState("");
  // "waiting": Bilder noch dunkel, "playing": entwickeln sich, "done": fertig.
  // Ohne develop (oder bei schon gesehener Entwicklung) sofort "done".
  const [phase, setPhase] = useState<"waiting" | "playing" | "done">(develop ? "waiting" : "done");
  const seenKey = `einladi_film_seen_${eventId}`;

  useEffect(() => {
    if (!develop) return;
    let seen = false;
    try {
      seen = Boolean(localStorage.getItem(seenKey));
    } catch {
      // Privater Modus: Effekt einfach jedes Mal zeigen.
    }
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Absichtlich im Effekt: localStorage gibt es auf dem Server nicht.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhase("done");
      return;
    }
    const node = wallRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        setPhase("playing");
        try {
          localStorage.setItem(seenKey, "1");
        } catch {
          // egal
        }
        // Nach der letzten Polaroid die Schichten entfernen.
        setTimeout(() => setPhase("done"), Math.min(photos.length, 12) * 180 + 3200);
      },
      // Schon der Anfang der Wand reicht (sie ist auf dem Handy sehr hoch).
      { threshold: 0, rootMargin: "0px 0px -25% 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [develop, seenKey, photos.length]);

  const visiblePhotos = selectedGuestId
    ? photos.filter((p) => p.tags.some((t) => t.id === selectedGuestId))
    : photos;

  const q = findQuery.trim().toLowerCase();
  const shownGuests = q ? taggedGuests.filter((g) => g.firstName.toLowerCase().includes(q)) : taggedGuests;
  const tr = lang === "tr";

  return (
    <>
      {taggedGuests.length > 0 && (
        <div style={{ maxWidth: 360, margin: "0 auto 12px", textAlign: "center" }}>
          <label style={{ display: "block", fontSize: 12, marginBottom: 6, opacity: 0.8, color: colors.primary }} htmlFor="find-me">
            {tr ? "Kendini bul: adını yaz" : "Finde dich: Namen eingeben"}
          </label>
          <input
            id="find-me"
            type="search"
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            placeholder={tr ? "Adın…" : "Dein Name …"}
            autoComplete="off"
            style={{ width: "100%", padding: "11px 14px", fontSize: 16, border: `1px solid ${colors.accent}88`, background: "transparent", color: colors.primary, borderRadius: 999, textAlign: "center" }}
          />
          {q && shownGuests.length === 0 && (
            <div style={{ fontSize: 12.5, marginTop: 8, opacity: 0.75, color: colors.primary }}>
              {tr ? "Bu isimle işaretlenmiş fotoğraf yok." : "Zu diesem Namen gibt es noch keine markierten Bilder."}
            </div>
          )}
        </div>
      )}
      {taggedGuests.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginBottom: 16 }}>
          <button
            type="button"
            onClick={() => setSelectedGuestId(null)}
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              padding: "6px 13px",
              border: `1px solid ${colors.accent}88`,
              background: selectedGuestId === null ? colors.accent : "transparent",
              color: selectedGuestId === null ? colors.background : colors.primary,
              cursor: "pointer",
            }}
          >
            Alle anzeigen
          </button>
          {shownGuests.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedGuestId(g.id)}
              style={{
                fontSize: 11.5,
                fontWeight: 600,
                padding: "6px 13px",
                border: `1px solid ${colors.accent}88`,
                background: selectedGuestId === g.id ? colors.accent : "transparent",
                color: selectedGuestId === g.id ? colors.background : colors.primary,
                cursor: "pointer",
              }}
            >
              {g.firstName} ({g.count})
            </button>
          ))}
        </div>
      )}

      {develop && (
        <div className={styles.banner}>
          <strong style={{ color: colors.accent }}>{lang === "tr" ? "Film develope edildi!" : "Der Film ist entwickelt!"}</strong>
          <span style={{ fontSize: 13.5, opacity: 0.8 }}>
            {lang === "tr" ? "İşte herkesin çektiği fotoğraflar." : "Hier sind die Bilder von euch allen."}
          </span>
        </div>
      )}

      <div ref={wallRef} className={`${styles.wall} ${phase === "playing" ? styles.playing : phase === "done" ? styles.done : ""}`}>
        {visiblePhotos.map((photo, i) => (
          <Polaroid key={photo.id} index={i} delay={Math.min(i, 12) * 0.18} caption={photo.uploaderName ?? undefined}>
            <PhotoTagger
              eventId={eventId}
              mediaId={photo.mediaId}
              mediaUrl={photo.url}
              mediaType={photo.type === "VIDEO" ? "VIDEO" : "IMAGE"}
              initialTags={photo.tags}
            />
          </Polaroid>
        ))}
      </div>
    </>
  );
}
