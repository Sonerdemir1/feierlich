"use client";

// Erster Bildschirm: eine Botschaft in der Mitte, darunter zwei gleich grosse
// Handys nebeneinander — vorher die Einladung, auf der Feier das Foto-Album.

import Link from "next/link";
import { useState } from "react";
import { PHONE_COPY, PhonePreview } from "./PhonePreview";
import frame from "./phone.module.css";
import s from "./duo-hero.module.css";

const COPY = {
  de: {
    badge: "Für Düğün, Kına und Hochzeit",
    title: "Eine schöne Einladung.",
    accent: "Und alle Fotos eurer Feier.",
    sub: "Erst ladet ihr eure Gäste ein. Bei der Feier fotografieren sie, und jedes Bild landet bei euch. Alles direkt im Handy, ohne App.",
    left: { when: "Vor der Feier", title: "Die Einladung", text: "Ein Umschlag, der sich öffnet. Eure Gäste sagen direkt zu.", cta: "Einladung erstellen" },
    right: { when: "Auf der Feier", title: "Die Fotos", text: "QR-Code scannen und fotografieren. Ihr entscheidet, wer die Bilder sieht.", cta: "Fotos sammeln" },
    waiting: "128 Fotos warten",
    open: "Album öffnen",
    hint: "Tippt auf das Album",
    replay: "Nochmal ansehen",
    frame: "Beispiel eines Foto-Albums",
  },
  tr: {
    badge: "Düğün, Kına ve Nikâh için",
    title: "Güzel bir davetiye.",
    accent: "Ve düğününüzün tüm fotoğrafları.",
    sub: "Önce misafirlerinizi davet edin. Düğünde onlar çeksin, her fotoğraf size gelsin. Hepsi telefonda, uygulamasız.",
    left: { when: "Düğünden önce", title: "Davetiye", text: "Açılan bir zarf. Misafirler hemen katılımını bildirir.", cta: "Davetiye oluştur" },
    right: { when: "Düğünde", title: "Fotoğraflar", text: "QR kodu okut ve çek. Kimin göreceğine siz karar verirsiniz.", cta: "Fotoğraf topla" },
    waiting: "128 fotoğraf bekliyor",
    open: "Albümü aç",
    hint: "Albüme dokunun",
    replay: "Tekrar izle",
    frame: "Örnek fotoğraf albümü",
  },
} as const;

// Das rechte Handy verhaelt sich wie das linke: antippen oeffnet. Danach laeuft
// darin die echte Galerie-Ansicht, in der man scrollen kann.
function AlbumPhone({ lang }: { lang: "de" | "tr" }) {
  const t = COPY[lang];
  const [open, setOpen] = useState(false);

  return (
    <div className={frame.stage} data-size="duo">
      <div className={frame.phone}>
        {open ? (
          <iframe src={`/beispiel/album${lang === "tr" ? "?lang=tr" : ""}`} title={t.frame} />
        ) : (
          <div className={s.screen}>
            <button type="button" className={s.cover} onClick={() => setOpen(true)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- lizenziertes Beispielfoto */}
              <img src="/images/beispiel/gaeste-wunderkerzen.jpg" alt="" />
              <span>
                <b>Elif &amp; Jonas</b>
                <small>{t.waiting}</small>
                <i>{t.open}</i>
              </span>
            </button>
          </div>
        )}
      </div>
      <div className={frame.below}>
        {open ? (
          <button type="button" className={frame.replay} onClick={() => setOpen(false)}>
            ↻ {t.replay}
          </button>
        ) : (
          <span className={frame.tapHint} aria-hidden="true">{t.hint}</span>
        )}
      </div>
    </div>
  );
}

export function DuoHero({ lang, trust }: { lang: "de" | "tr"; trust: string }) {
  const t = COPY[lang];
  return (
    <section className={s.hero} id="beispiel">
      <header className={s.head}>
        <span className={s.badge}>{t.badge}</span>
        <h1>
          {t.title}
          <em>{t.accent}</em>
        </h1>
        <p>{t.sub}</p>
      </header>

      <div className={s.duo}>
        {[
          { c: t.left, href: "/erstellen", phone: <PhonePreview look="bordeaux" copy={PHONE_COPY[lang]} size="duo" />, main: true },
          { c: t.right, href: "/erstellen?ziel=fotos", phone: <AlbumPhone lang={lang} />, main: false },
        ].map(({ c, href, phone, main }) => (
          <article key={href}>
            <div className={s.label}>
              <span>{c.when}</span>
              <h2>{c.title}</h2>
            </div>
            {phone}
            <p>{c.text}</p>
            <Link href={href} className={main ? s.primary : s.ghost}>{c.cta}</Link>
          </article>
        ))}
      </div>

      <p className={s.trust}>{trust}</p>
    </section>
  );
}
