"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { CameraSection } from "@/components/invitation-sections/CameraSection";
import { reliefVars, type Relief } from "@/lib/looks";
import { script, serif } from "./fonts";
import { PaperHero, PaperNames } from "./relief/PaperHero";
import { ScratchPhoto } from "./relief/ScratchPhoto";
import styles from "./couple-page.module.css";

// Eigene Seite eines Paares: ein Foto bleibt als Hintergrund stehen, die
// Abschnitte scrollen darueber. Alle Inhalte kommen als Daten herein, damit
// dieselbe Komponente spaeter mit echten Event-Daten gefuellt werden kann.
export type CouplePageData = {
  photoUrl: string;
  intro: string;
  nameOne: string;
  nameTwo: string;
  startsAt: string; // ISO mit Zeitzone
  dateText: string;
  weekday: string;
  timeText: string;
  venue?: { name: string; address: string };
  program?: { time: string; title: string }[];
  dresscode?: { title: string; note: string; colors: string[] };
  menu?: { course: string; dish: string }[];
  rsvpDeadline?: string;
};

function Section({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <CameraSection>
      <section className={styles.section}>
        <span className={styles.ornament} aria-hidden="true" />
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h2 className={`${styles.title} ${script.className}`}>{title}</h2>
        {children}
      </section>
    </CameraSection>
  );
}

export function Countdown({ startsAt }: { startsAt: string }) {
  // Erst nach dem Mount rechnen, sonst weicht der Server-HTML-Stand ab.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  const left = now === null ? null : Math.max(0, Math.floor((new Date(startsAt).getTime() - now) / 1000));
  const parts: [string, number | null][] = [
    ["Tage", left === null ? null : Math.floor(left / 86400)],
    ["Std", left === null ? null : Math.floor(left / 3600) % 24],
    ["Min", left === null ? null : Math.floor(left / 60) % 60],
    ["Sek", left === null ? null : left % 60],
  ];
  return (
    <div className={styles.countdown}>
      {parts.map(([label, value]) => (
        <div key={label}>
          <span className={styles.count}>{value ?? "–"}</span>
          <span className={styles.countLabel}>{label}</span>
        </div>
      ))}
    </div>
  );
}

// Fixiertes Hintergrundbild. Ohne eigenes Foto bleibt es bei der Look-Farbe.
export function CoupleBackdrop({ photoUrl, className = "" }: { photoUrl?: string; className?: string }) {
  // 0 ganz oben, 1 nach gut zwei Dritteln der ersten Bildschirmhoehe. Bewusst
  // als Funktion (siehe FilmStory): so bleiben die Werte sicher begrenzt.
  const { scrollY } = useScroll();
  const read = useTransform(() => {
    const y = scrollY.get();
    return typeof window === "undefined" ? 0 : Math.min(Math.max(y / (window.innerHeight * 0.7), 0), 1);
  });
  const hero = useTransform(() => 1 - read.get());
  return (
    <div
      className={`${styles.backdrop} ${className}`}
      style={photoUrl ? { backgroundImage: `url(${JSON.stringify(photoUrl)})` } : undefined}
      aria-hidden="true"
    >
      <motion.span className={styles.shadeHero} style={{ opacity: hero }} />
      <motion.span className={styles.shadeRead} style={{ opacity: read }} />
    </div>
  );
}

export function CoupleHero({ intro, title, dateText, detail }: { intro: string; title: ReactNode; dateText: string; detail?: string }) {
  return (
    <header className={`${styles.hero} ${serif.className}`}>
      <p className={styles.intro}>{intro}</p>
      <h1 className={`${styles.names} ${script.className}`}>{title}</h1>
      <p className={styles.date}>{dateText}</p>
      {detail && <p className={styles.weekday}>{detail}</p>}
      <span className={styles.scrollHint}>Nach unten scrollen</span>
    </header>
  );
}

export function CountdownSection({ startsAt }: { startsAt: string }) {
  return (
    <div className={serif.className}>
      <section className={styles.section}>
        <span className={styles.ornament} aria-hidden="true" />
        <p className={styles.eyebrow}>Countdown</p>
        <Countdown startsAt={startsAt} />
      </section>
    </div>
  );
}

// Relief-Looks: Foto zum Freirubbeln, direkt nach dem Countdown.
export function ScratchSection({ photoUrl, relief }: { photoUrl: string; relief: Relief }) {
  return (
    <Section eyebrow="Ein kleines Geheimnis" title="Rubbelt uns frei">
      <ScratchPhoto photoUrl={photoUrl} paper={relief.paper} ink={relief.ink} />
    </Section>
  );
}

// veil: Grundfarbe des Looks (Schleier ueber dem Foto). relief: helles
// Papier-Design mit Bogenrahmen statt Foto; das Foto wird freigerubbelt.
export function CouplePage({ data, demo = false, veil, relief }: { data: CouplePageData; demo?: boolean; veil?: string; relief?: Relief }) {
  const [answer, setAnswer] = useState<"yes" | "no" | null>(null);
  const [memoryHint, setMemoryHint] = useState(false);
  const mapsUrl = data.venue
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${data.venue.name}, ${data.venue.address}`)}`
    : "";

  return (
    <main
      className={`${styles.page} ${relief ? styles.paper : ""} ${serif.className}`}
      style={relief ? reliefVars(relief) : { ["--look-veil" as string]: veil }}
    >
      {relief ? (
        <PaperHero
          art={relief.art}
          intro={data.intro}
          title={<PaperNames one={data.nameOne} two={data.nameTwo} />}
          dateText={data.dateText}
          detail={`${data.weekday} · ${data.timeText}`}
        />
      ) : (
        <>
          <CoupleBackdrop photoUrl={data.photoUrl || undefined} />
          <CoupleHero
            intro={data.intro}
            title={
              <>
                {data.nameOne}
                <span className={styles.amp}>&amp;</span>
                {data.nameTwo}
              </>
            }
            dateText={data.dateText}
            detail={`${data.weekday} · ${data.timeText}`}
          />
        </>
      )}

      <Section eyebrow="Countdown" title="Bald ist es so weit">
        <Countdown startsAt={data.startsAt} />
      </Section>

      {relief && data.photoUrl && <ScratchSection photoUrl={data.photoUrl} relief={relief} />}

      {data.venue && (
        <Section eyebrow="Wo feiern wir?" title={data.venue.name}>
          <p className={styles.text}>{data.venue.address}</p>
          <a className={styles.button} href={mapsUrl} target="_blank" rel="noreferrer">
            Route öffnen
          </a>
        </Section>
      )}

      {data.program && (
        <Section eyebrow="Ablauf" title="Unser Tag">
          <ol className={styles.timeline}>
            {data.program.map((item) => (
              <li key={item.time}>
                <span className={styles.gold}>{item.time}</span>
                <span>{item.title}</span>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {data.dresscode && (
        <Section eyebrow="Dresscode" title={data.dresscode.title}>
          <p className={styles.text}>{data.dresscode.note}</p>
          <div className={styles.swatches} aria-label="Gewünschte Farben">
            {data.dresscode.colors.map((color) => (
              <span key={color} style={{ background: color }} />
            ))}
          </div>
        </Section>
      )}

      {data.menu && (
        <Section eyebrow="Menü" title="Festmenü">
          <dl className={styles.menu}>
            {data.menu.map((item) => (
              <div key={item.course}>
                <dt className={styles.gold}>{item.course}</dt>
                <dd>{item.dish}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      <Section eyebrow="Rückmeldung" title="Seid ihr dabei?">
        <p className={styles.text}>
          {data.rsvpDeadline ? `Bitte antwortet bis zum ${data.rsvpDeadline}.` : "Wir freuen uns auf eure Antwort."}
        </p>
        <div className={styles.pair}>
          <button type="button" className={styles.tile} aria-pressed={answer === "yes"} onClick={() => setAnswer("yes")}>
            Ja, gerne!
          </button>
          <button type="button" className={styles.tile} aria-pressed={answer === "no"} onClick={() => setAnswer("no")}>
            Leider nicht
          </button>
        </div>
        {answer && demo && <p className={styles.note}>Beispielseite: Es wurde nichts gesendet.</p>}
      </Section>

      <Section eyebrow="Erinnerungen" title="Haltet den Moment fest">
        <p className={styles.text}>Teilt eure Fotos und Videos mit uns, vor, während und nach dem Fest.</p>
        <div className={styles.pair}>
          <button type="button" className={styles.tile} onClick={() => setMemoryHint(true)}>
            Foto oder Video
          </button>
          <button type="button" className={styles.tile} onClick={() => setMemoryHint(true)}>
            Gruß schreiben
          </button>
        </div>
        {memoryHint && demo && <p className={styles.note}>Beispielseite: Hochladen ist hier ausgeschaltet.</p>}
      </Section>

      <footer className={styles.footer}>
        <p className={`${styles.title} ${script.className}`}>
          {data.nameOne} &amp; {data.nameTwo}
        </p>
        <p className={styles.weekday}>Wir freuen uns auf euch</p>
      </footer>
    </main>
  );
}
