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
    right: { when: "Auf der Feier", title: "Die Fotos", text: "QR-Code scannen, fotografieren, fertig. Alles in einem Album.", cta: "Fotos sammeln" },
    album: "Unser Album",
    count: "128 Fotos",
    toast: "Ayşe hat ein Foto aufgenommen",
    take: "Foto aufnehmen",
    waiting: "128 Fotos warten",
    open: "Album öffnen",
    hint: "Tippt auf das Album",
    replay: "Nochmal ansehen",
    back: "Zurück",
    by: "von",
    note: "„Alles Glück der Welt, ihr zwei!“",
    noteBy: "Oma Gül im Gästebuch",
    more: "und 122 weitere Momente",
    frame: "Beispiel eines Foto-Albums",
  },
  tr: {
    badge: "Düğün, Kına ve Nikâh için",
    title: "Güzel bir davetiye.",
    accent: "Ve düğününüzün tüm fotoğrafları.",
    sub: "Önce misafirlerinizi davet edin. Düğünde onlar çeksin, her fotoğraf size gelsin. Hepsi telefonda, uygulamasız.",
    left: { when: "Düğünden önce", title: "Davetiye", text: "Açılan bir zarf. Misafirler hemen katılımını bildirir.", cta: "Davetiye oluştur" },
    right: { when: "Düğünde", title: "Fotoğraflar", text: "QR kodu okut, çek, hazır. Hepsi tek albümde.", cta: "Fotoğraf topla" },
    album: "Albümümüz",
    count: "128 fotoğraf",
    toast: "Ayşe bir fotoğraf çekti",
    take: "Fotoğraf çek",
    waiting: "128 fotoğraf bekliyor",
    open: "Albümü aç",
    hint: "Albüme dokunun",
    replay: "Tekrar izle",
    back: "Geri",
    by: "Çeken:",
    note: "“Bir ömür mutluluklar!”",
    noteBy: "Gül Teyze, anı defteri",
    more: "ve 122 an daha",
    frame: "Örnek fotoğraf albümü",
  },
} as const;

const SHOTS = [
  ["gaeste-tanz.jpg", "Lena"],
  ["gaeste-wunderkerzen.jpg", "Mehmet"],
  ["gaeste-freunde.jpg", "Tom"],
  ["gaeste-braut-tanzt.jpg", "Ayşe"],
  ["paar-tag.jpg", "Gül"],
  ["paar-abend.jpg", "Deniz"],
] as const;

// Das rechte Handy verhaelt sich wie das linke: antippen oeffnet, danach kann
// man darin scrollen und Fotos gross ansehen.
function AlbumPhone({ lang }: { lang: "de" | "tr" }) {
  const t = COPY[lang];
  const [open, setOpen] = useState(false);
  const [big, setBig] = useState<number | null>(null);

  return (
    <div className={frame.stage} data-size="duo">
      <div className={frame.phone} role="group" aria-label={t.frame}>
        <div className={s.screen}>
          {!open ? (
            <button type="button" className={s.cover} onClick={() => setOpen(true)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- lizenziertes Beispielfoto */}
              <img src="/images/beispiel/gaeste-wunderkerzen.jpg" alt="" />
              <span>
                <b>Elif &amp; Jonas</b>
                <small>{t.waiting}</small>
                <i>{t.open}</i>
              </span>
            </button>
          ) : (
            <>
              <div className={s.scroll}>
                <p className={s.names}>Elif &amp; Jonas</p>
                <p className={s.meta}>{t.album} · {t.count}</p>
                <div className={s.grid}>
                  {SHOTS.map(([src, name], i) => (
                    <button key={src} type="button" style={{ animationDelay: `${i * 0.12}s` }} onClick={() => setBig(i)}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- lizenziertes Beispielfoto */}
                      <img src={`/images/beispiel/${src}`} alt={`${t.by} ${name}`} />
                      <span>{name}</span>
                    </button>
                  ))}
                </div>
                <blockquote className={s.note}>
                  {t.note}
                  <cite>{t.noteBy}</cite>
                </blockquote>
                <p className={s.more}>{t.more}</p>
              </div>
              <div className={s.toast}>{t.toast}</div>
              <div className={s.take} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                  <path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z" />
                  <circle cx="12" cy="13" r="3.4" />
                </svg>
                {t.take}
              </div>
              {big !== null && (
                <button type="button" className={s.big} onClick={() => setBig(null)}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- lizenziertes Beispielfoto */}
                  <img src={`/images/beispiel/${SHOTS[big][0]}`} alt="" />
                  <span>{t.by} {SHOTS[big][1]}</span>
                  <i>{t.back}</i>
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <div className={frame.below}>
        {open ? (
          <button type="button" className={frame.replay} onClick={() => { setOpen(false); setBig(null); }}>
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
