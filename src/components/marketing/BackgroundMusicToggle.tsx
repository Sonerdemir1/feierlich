"use client";

import { useEffect, useRef, useState } from "react";

// Kein Ton beim blossen Seitenaufruf. Die Musik startet in dem Moment, in
// dem Gaeste den Umschlag antippen ([data-envelope-open]) — das zaehlt als
// Nutzer-Geste, auch auf dem iPhone. Ausschalten geht jederzeit ueber den
// runden Knopf.
export function BackgroundMusicToggle({ url, accent, background }: { url: string; accent: string; background: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let started = false;
    const onTap = (e: MouseEvent) => {
      if (started || !(e.target as Element | null)?.closest?.("[data-envelope-open]")) return;
      started = true;
      audioRef.current?.play().catch(() => {
        started = false;
      });
    };
    document.addEventListener("click", onTap, true);
    return () => document.removeEventListener("click", onTap, true);
  }, []);

  function toggle() {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(() => {});
    }
  }

  return (
    <>
      <audio ref={audioRef} src={url} loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button
        type="button"
        className="music-toggle"
        onClick={toggle}
        aria-label={playing ? "Musik pausieren" : "Musik abspielen"}
        title={playing ? "Musik pausieren" : "Musik abspielen"}
        style={{
          position: "fixed",
          left: 16,
          bottom: 16,
          zIndex: 30,
          width: 46,
          height: 46,
          borderRadius: "50%",
          border: "none",
          cursor: "pointer",
          background,
          color: accent,
          boxShadow: "0 2px 10px rgba(0,0,0,0.25)",
          fontSize: 18,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {playing ? "🔊" : "🔈"}
      </button>
    </>
  );
}
