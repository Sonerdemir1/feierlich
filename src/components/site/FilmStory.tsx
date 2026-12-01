"use client";

import Link from "next/link";
import { useRef, useSyncExternalStore } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import styles from "./film.module.css";

export type FilmCopy = {
  title: string;
  accent: string;
  hint: string;
  secondTitle: string;
  secondAccent: string;
  sub: string;
  cta: string;
};

// Fotos fliegen aus der Tiefe auf die Kamera zu. x/y in % der Buehne,
// from = Scroll-Position, an der das Foto startet.
const FLYERS = [
  { src: "gaeste-wunderkerzen", x: -30, y: -26, from: 0.44, tilt: -8 },
  { src: "gaeste-tanz", x: 32, y: -16, from: 0.47, tilt: 7 },
  { src: "gaeste-braut-tanzt", x: -26, y: 22, from: 0.5, tilt: 5 },
  { src: "paar-tag", x: 28, y: 26, from: 0.53, tilt: -6 },
  { src: "gaeste-freunde", x: -34, y: -2, from: 0.56, tilt: 9 },
  { src: "paar-abend", x: 30, y: -32, from: 0.59, tilt: -5 },
];

// Linear zwischen Stuetzstellen, ausserhalb festgehalten.
function at(p: number, stops: number[], values: number[]) {
  if (p <= stops[0]) return values[0];
  for (let i = 1; i < stops.length; i++) {
    if (p <= stops[i]) return values[i - 1] + ((values[i] - values[i - 1]) * (p - stops[i - 1])) / (stops[i] - stops[i - 1]);
  }
  return values[values.length - 1];
}

// Bewusst als Funktion: Motions beschleunigte Scroll-Animationen hielten
// die Werte ausserhalb der Bereiche nicht fest (Titel blieb sichtbar).
function useStops(progress: MotionValue<number>, stops: number[], values: number[]) {
  return useTransform(() => at(progress.get(), stops, values));
}

function Flyer({ progress, photo }: { progress: MotionValue<number>; photo: (typeof FLYERS)[number] }) {
  const span = [photo.from, photo.from + 0.1, photo.from + 0.24, photo.from + 0.3];
  const z = useStops(progress, [photo.from, photo.from + 0.3], [-1400, 420]);
  const opacity = useStops(progress, span, [0, 1, 1, 0]);
  const transform = useTransform(z, (v) => `translate3d(${photo.x}vw, ${photo.y}svh, ${v}px) rotate(${photo.tilt}deg)`);
  return (
    <motion.img className={styles.flyer} src={`/images/beispiel/${photo.src}.jpg`} alt="" style={{ transform, opacity }} />
  );
}

const subscribeNone = () => () => {};

export function FilmStory({ copy }: { copy: FilmCopy }) {
  const ref = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(subscribeNone, () => true, () => false);
  const still = mounted && Boolean(reduced);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  // Das Umschlag-Video laeuft nicht von selbst, sondern folgt dem Scrollen.
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const video = videoRef.current;
    if (!video || still || !video.duration || video.seeking) return;
    video.currentTime = Math.min(p / 0.42, 1) * (video.duration - 0.05);
  });

  const introOpacity = useStops(scrollYProgress, [0, 0.14], [1, 0]);
  const introY = useStops(scrollYProgress, [0, 0.14], [0, -60]);
  const introTransform = useTransform(introY, (y) => `translateY(${y}px)`);
  const videoScale = useStops(scrollYProgress, [0, 0.42, 0.55], [1, 1.15, 1.7]);
  const videoTransform = useTransform(videoScale, (v) => `scale(${v})`);
  const videoOpacity = useStops(scrollYProgress, [0.43, 0.54], [1, 0]);
  const flash = useStops(scrollYProgress, [0.36, 0.44, 0.55], [0, 0.9, 0]);
  const endOpacity = useStops(scrollYProgress, [0.8, 0.93], [0, 1]);
  const endScale = useStops(scrollYProgress, [0.8, 0.93], [0.9, 1]);
  const endTransform = useTransform(endScale, (v) => `scale(${v})`);
  const endEvents = useTransform(() => (scrollYProgress.get() > 0.86 ? "auto" : "none"));

  if (still) {
    return (
      <section className={styles.still}>
        <h2>
          {copy.title} <em>{copy.accent}</em>
        </h2>
        <p>{copy.sub}</p>
        <Link href="/erstellen?ziel=fotos">{copy.cta}</Link>
      </section>
    );
  }

  return (
    <section ref={ref} className={styles.film}>
      <div className={styles.screen}>
        <motion.video
          ref={videoRef}
          className={styles.video}
          src="/assets/film/envelope-scrub.mp4"
          poster="/assets/envelope-videos/bordeaux-rose.jpg"
          muted
          playsInline
          preload="auto"
          style={{ transform: videoTransform, opacity: videoOpacity }}
        />
        <span className={styles.shade} />
        <motion.div className={styles.intro} style={{ opacity: introOpacity, transform: introTransform }}>
          <h2>
            {copy.title}
            <em>{copy.accent}</em>
          </h2>
          <span>{copy.hint} ↓</span>
        </motion.div>
        <motion.span className={styles.flash} style={{ opacity: flash }} />
        <div className={styles.space}>
          {FLYERS.map((photo) => (
            <Flyer key={photo.src} progress={scrollYProgress} photo={photo} />
          ))}
        </div>
        <motion.div className={styles.end} style={{ opacity: endOpacity, transform: endTransform, pointerEvents: endEvents }}>
          <h2>
            {copy.secondTitle}
            <em>{copy.secondAccent}</em>
          </h2>
          <p>{copy.sub}</p>
          <Link href="/erstellen?ziel=fotos">{copy.cta} →</Link>
        </motion.div>
      </div>
    </section>
  );
}
