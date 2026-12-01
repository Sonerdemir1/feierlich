"use client";

import Link from "next/link";
import { useRef, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import styles from "./gallery.module.css";

const PHOTOS = [
  "/images/beispiel/gaeste-wunderkerzen.jpg",
  "/images/beispiel/paar-tag.jpg",
  "/images/templates/red-roses-candlelight.jpg",
  "/images/beispiel/gaeste-braut-tanzt.jpg",
  "/images/templates/palace-ballroom-gold.jpg",
  "/images/beispiel/gaeste-tanz.jpg",
  "/images/templates/wedding-aisle-classic.jpg",
  "/images/beispiel/paar-abend.jpg",
  "/images/beispiel/gaeste-freunde.jpg",
  "/images/templates/wedding-toast-elegant.jpg",
];

function Photo({ src }: { src: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- statisches Werbefoto in Bewegung
  return <img src={src} alt="" />;
}

// Drehendes Foto-Karussell in 3D. Finger oder Maus neigen die Buehne.
export function Carousel({
  badge,
  title,
  accent,
  sub,
  cta,
  trust,
  example,
}: {
  badge: string;
  title: string;
  accent: string;
  sub: string;
  cta: string;
  trust: string;
  example: string;
}) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateY = useSpring(x, { stiffness: 60, damping: 14 });
  const rotateX = useSpring(y, { stiffness: 60, damping: 14 });
  const transform = useTransform([rotateX, rotateY], ([rx, ry]) => `rotateX(${rx}deg) rotateY(${ry}deg)`);

  function tilt(e: PointerEvent<HTMLElement>) {
    if (reduced) return;
    const box = e.currentTarget.getBoundingClientRect();
    x.set(((e.clientX - box.left) / box.width - 0.5) * 24);
    y.set(((e.clientY - box.top) / box.height - 0.5) * -16);
  }

  return (
    <section className={styles.hero} onPointerMove={tilt} onPointerLeave={() => { x.set(0); y.set(0); }}>
      <span className={styles.badge}>{badge}</span>
      <h1>
        {title}
        <em>{accent}</em>
      </h1>
      <div className={styles.scene}>
        <motion.div className={styles.tilt} style={{ transform }}>
          <div className={styles.ring}>
            {PHOTOS.map((src, i) => (
              <figure key={src} style={{ transform: `rotateY(${i * (360 / PHOTOS.length)}deg) translateZ(var(--radius-ring))` }}>
                <Photo src={src} />
              </figure>
            ))}
          </div>
        </motion.div>
      </div>
      <p>{sub}</p>
      <Link href="/erstellen?ziel=fotos" className={styles.cta}>
        {cta} →
      </Link>
      <p className={styles.trust}>{trust}</p>
      <a href="#beispiel" className={styles.example}>
        {example} ↓
      </a>
    </section>
  );
}

// Zwei Fotobaender, die gegeneinander laufen.
export function Marquee() {
  return (
    <div className={styles.marquee} aria-hidden="true">
      {[PHOTOS, [...PHOTOS].reverse()].map((row, r) => (
        <div key={r} className={`${styles.row}${r ? ` ${styles.back}` : ""}`}>
          {[...row, ...row].map((src, i) => (
            <Photo key={i} src={src} />
          ))}
        </div>
      ))}
    </div>
  );
}

// Karte, die sich beim Hereinscrollen aus der Schraege aufrichtet.
export function FlipIn({ children, index = 0 }: { children: ReactNode; index?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.65"] });
  const side = index % 2 ? 1 : -1;
  const transform = useTransform(scrollYProgress, (p) => {
    const rest = reduced ? 0 : 1 - p;
    return `perspective(900px) rotateX(${rest * 48}deg) rotateY(${rest * 18 * side}deg) translateX(${rest * 60 * side}px) scale(${1 - rest * 0.14})`;
  });
  return (
    <motion.div ref={ref} style={{ transform }} className={styles.flip}>
      {children}
    </motion.div>
  );
}
