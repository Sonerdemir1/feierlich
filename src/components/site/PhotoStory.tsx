"use client";

// Die Foto-Geschichte der Startseite: Feier-Fotos zuerst, dann Kameramodelle,
// Tischkarten und "Film entwickeln" zum Ausprobieren. Bewegt wird nur
// transform/opacity (docs/MOTION.md §5).

import { useEffect, useRef, useState } from "react";
import { CAMERA_STYLES, type CameraStyleId } from "@/lib/camera-styles";
import { CAMERA_CARD_LOOKS } from "@/lib/camera-card-looks";
import { LOOKS } from "@/lib/looks";
import { CameraArt } from "@/components/camera/CameraArt";
import { applyRetro, cropToPortrait } from "@/components/camera/retro";
import { Polaroid } from "@/components/gallery/Polaroid";
import wall from "@/components/gallery/polaroid.module.css";
import s from "./photo-story.module.css";

const P = "/images/beispiel/";
const SAMPLE = `${P}gaeste-freunde.jpg`;

const COPY = {
  de: {
    steps: [
      ["Karte aufstellen", "Ihr ladet eure Tischkarten mit eigenem QR-Code herunter, druckt sie aus und stellt auf jeden Tisch eine."],
      ["Scannen und knipsen", "Der Gast scannt mit der Handy-Kamera und fotografiert direkt im Browser. Jeder hat eine feste Zahl an Bildern, zum Beispiel 25."],
      ["Film entwickeln", "Während der Feier bleiben die Bilder geheim. Danach schaltet ihr sie frei und bestimmt, wer sie sehen darf."],
    ],
    camTitle: "Sucht euch eure",
    camAccent: "Kamera aus.",
    camText: "Ihr wählt ein Modell für eure Feier. Alle Gäste fotografieren dann in diesem Look, ohne etwas einstellen zu müssen. Tippt ein Modell an und seht den Unterschied.",
    cardTitle: "Tischkarten,",
    cardAccent: "passend zu eurem Stil.",
    cardText: "Die Karte sagt euren Gästen in drei Zeilen, was zu tun ist. Sie trägt eure Namen, auf Wunsch die Tischnummer und euren eigenen QR-Code. Ihr wählt die Farbe und druckt in A6, A5 oder A4.",
    devTitle: "Am Morgen danach:",
    devAccent: "Film entwickeln.",
    devText: "Wie bei einem echten Film seht ihr die Bilder erst später. Ihr entscheidet: per Knopfdruck oder zu einer festen Uhrzeit. Dann bekommt ihr eine E-Mail. Ob nur ihr, ausgewählte Personen oder alle Gäste die Fotos sehen, legt ihr fest.",
    devAgain: "Nochmal entwickeln",
    invite: "Oder alles zusammen: Einladung und Fotos",
  },
  tr: {
    steps: [
      ["Kartı yerleştirin", "Size özel QR kodlu masa kartlarını indirin, yazdırın ve her masaya bir tane koyun."],
      ["Okut ve çek", "Misafir telefonuyla kodu okutur ve doğrudan tarayıcıda fotoğraf çeker. Herkesin belirli sayıda hakkı var, örneğin 25."],
      ["Filmi develope edin", "Düğün boyunca fotoğraflar gizli kalır. Sonra siz açarsınız ve kimin göreceğine karar verirsiniz."],
    ],
    camTitle: "Kameranızı",
    camAccent: "seçin.",
    camText: "Düğününüz için bir model seçin. Tüm misafirler hiçbir ayar yapmadan bu görünümle çeker. Bir modele dokunun ve farkı görün.",
    cardTitle: "Masa kartları,",
    cardAccent: "tarzınıza uygun.",
    cardText: "Kart, misafirlere üç satırda ne yapacaklarını anlatır. İsimleriniz, isterseniz masa numarası ve size özel QR kod üzerinde. Rengi seçin, A6, A5 veya A4 yazdırın.",
    devTitle: "Ertesi sabah:",
    devAccent: "filmi develope edin.",
    devText: "Gerçek filmdeki gibi fotoğrafları sonra görürsünüz. Siz karar verin: tek tuşla ya da belirlediğiniz saatte. Ardından size e-posta gelir. Fotoğrafları yalnız siz mi, seçtiğiniz kişiler mi yoksa herkes mi görecek, siz belirlersiniz.",
    devAgain: "Tekrar develope et",
    invite: "Ya da hepsi birlikte: davetiye ve fotoğraflar",
  },
} as const;

type Lang = "de" | "tr";

// Die vier Kameramodelle mit ECHTEM Bild-Look: derselbe Filter wie in der Kamera.
function CameraChooser({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const [active, setActive] = useState<CameraStyleId>("klassik");
  const [shots, setShots] = useState<Partial<Record<CameraStyleId, string>>>({});
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        const img = new Image();
        img.onload = () => {
          const made: Partial<Record<CameraStyleId, string>> = {};
          for (const style of CAMERA_STYLES) {
            const canvas = applyRetro(cropToPortrait(img, img.naturalWidth, img.naturalHeight), new Date(), style.id);
            made[style.id] = canvas.toDataURL("image/jpeg", 0.85);
          }
          setShots(made);
        };
        img.src = SAMPLE;
      },
      { rootMargin: "200px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={ref} className={`${s.band} ${s.dark}`} id="kameras">
      <h2>
        {t.camTitle}
        <em>{t.camAccent}</em>
      </h2>
      <p>{t.camText}</p>
      <div className={s.chooser}>
        <figure className={s.print}>
          <div>
            {CAMERA_STYLES.map((style) => (
              // eslint-disable-next-line @next/next/no-img-element -- im Browser erzeugtes Beispielbild
              <img key={style.id} src={shots[style.id] ?? SAMPLE} alt={style.id === active ? style.name[lang] : ""} data-on={style.id === active} />
            ))}
          </div>
          <figcaption>{CAMERA_STYLES.find((c) => c.id === active)!.name[lang]}</figcaption>
        </figure>
        <div className={s.models} role="group">
          {CAMERA_STYLES.map((style) => (
            <button key={style.id} type="button" aria-pressed={style.id === active} onClick={() => setActive(style.id)}>
              <CameraArt body={style.body} ink={style.ink} />
              <strong>{style.name[lang]}</strong>
              <span>{style.hint[lang]}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

const DEVELOP = ["gaeste-wunderkerzen.jpg", "gaeste-braut-tanzt.jpg", "gaeste-tanz.jpg", "paar-tag.jpg", "gaeste-freunde.jpg", "paar-abend.jpg"];

function DevelopDemo({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  // run 0 = noch nicht gesehen. Jeder weitere Lauf zeichnet die Wand neu.
  const [run, setRun] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  // Die Polaroids entwickeln sich von selbst, sobald man sie sieht — sonst
  // stehen dort nur dunkle Flaechen.
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        setRun(1);
      },
      { rootMargin: "0px 0px -20% 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section className={s.band} id="entwickeln">
      <h2>
        {t.devTitle}
        <em>{t.devAccent}</em>
      </h2>
      <p>{t.devText}</p>
      <div ref={ref} key={run} className={`${wall.wall} ${s.demoWall} ${run ? wall.playing : ""}`}>
        {DEVELOP.map((src, i) => (
          <Polaroid key={src} index={i} delay={i * 0.22}>
            {/* eslint-disable-next-line @next/next/no-img-element -- lizenziertes Beispielfoto */}
            <img src={P + src} alt="" loading="lazy" />
          </Polaroid>
        ))}
      </div>
      <button type="button" className={s.primary} onClick={() => setRun((n) => n + 1)}>
        {t.devAgain}
      </button>
    </section>
  );
}

export function PhotoStory({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  return (
    <>
      <section className={`${s.band} ${s.sand}`} id="so">
        <ol className={s.steps}>
          {t.steps.map(([title, text], i) => (
            <li key={title}>
              <span>{i + 1}</span>
              <strong>{title}</strong>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <CameraChooser lang={lang} />

      <section className={`${s.band} ${s.sand}`} id="tischkarten">
        <h2>
          {t.cardTitle}
          <em>{t.cardAccent}</em>
        </h2>
        <p>{t.cardText}</p>
        <div className={s.cards}>
          {CAMERA_CARD_LOOKS.map((look) => (
            <figure key={look}>
              {/* eslint-disable-next-line @next/next/no-img-element -- erzeugt von scripts/beispiel-karten.ts */}
              <img src={`${P}karte-${look}.svg`} alt={`Tischkarte ${LOOKS[look].name}`} loading="lazy" width={420} height={592} />
              <figcaption>{LOOKS[look].name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <DevelopDemo lang={lang} />

      <p className={s.bridge}>{t.invite}</p>
    </>
  );
}
