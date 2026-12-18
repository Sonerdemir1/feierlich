"use client";

import { useState } from "react";
import s from "./photo-sharing.module.css";

// Persoenlichen Link verschicken. WhatsApp oeffnet sich mit fertigem Text;
// fuer Instagram & Co. wird der Link kopiert.
export function ViewerShare({ path, name, title, contact }: { path: string; name: string; title: string; contact: string | null }) {
  const [copied, setCopied] = useState(false);
  const link = () => `${window.location.origin}${path}`;

  function whatsapp() {
    const digits = (contact ?? "").replace(/[^0-9+]/g, "");
    // 0171... -> 49171..., +90... -> 90...; ohne Nummer waehlt man den Chat in WhatsApp.
    const number = digits.length >= 7 ? digits.replace(/^\+/, "").replace(/^00/, "").replace(/^0/, "49") : "";
    const text = `Hallo ${name}, hier sind unsere Fotos von "${title}". Dein persönlicher Link (bitte nicht weitergeben): ${link()}`;
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  return (
    <>
      <button type="button" className={s.whatsapp} onClick={whatsapp}>Per WhatsApp senden</button>
      <button
        type="button"
        className={s.secondary}
        onClick={async () => {
          await navigator.clipboard.writeText(link());
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? "Kopiert ✓" : "Link kopieren"}
      </button>
    </>
  );
}
