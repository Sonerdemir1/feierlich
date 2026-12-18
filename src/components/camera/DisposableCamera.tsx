"use client";

import { FollowUs } from "@/components/gallery/FollowUs";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./camera.module.css";
import { applyRetro, canvasToJpeg, cropToPortrait } from "./retro";
import { cameraStyleFrom } from "@/lib/camera-styles";

type Phase = "loading" | "intro" | "camera" | "fallback" | "full" | "error";
type Lang = "de" | "tr";

const TEXT = {
  de: {
    kicker: "Einwegkamera",
    intro: (n: number) => `Du hast ${n} Bilder. Mach Fotos von allem, was dir gefällt. Nach der Feier werden alle Filme gemeinsam entwickelt.`,
    start: "Kamera öffnen",
    introPrivate: (n: number) => `Du hast ${n} Bilder. Deine Fotos gehen an das Brautpaar.`,
    privacyPrivate: "Wer deine Bilder sehen darf, entscheidet das Brautpaar. Mehr dazu in der",
    fullTextPrivate: "Danke fürs Mitmachen! Deine Bilder sind beim Brautpaar.",
    introInstant: (n: number) => `Du hast ${n} Bilder. Mach Fotos von allem, was dir gefällt. Sie erscheinen gleich in der Galerie.`,
    privacyInstant: "Deine Bilder sind für alle Gäste dieser Feier sichtbar. Mehr dazu in der",
    fullTextInstant: "Danke fürs Mitmachen! Alle Bilder findet ihr in der Galerie.",
    privacy: "Deine Bilder sehen zuerst nur die Gastgeber. Mehr dazu in der",
    privacyLink: "Datenschutzerklärung",
    left: "noch",
    shoot: "Foto aufnehmen",
    flip: "Kamera wechseln",
    sending: "Wird gespeichert …",
    retry: "Speichern hat nicht geklappt. Erneut versuchen",
    fullTitle: "Dein Film ist voll",
    fullText: "Danke fürs Mitmachen! Nach der Feier wird der Film entwickelt, dann könnt ihr alle Bilder ansehen.",
    denied: "Die Kamera ist nicht freigegeben. Du kannst stattdessen ein Foto mit der Handy-Kamera aufnehmen.",
    fallbackBtn: "Foto aufnehmen",
    unavailable: "Diese Kamera ist gerade nicht verfügbar.",
    back: "Zur Einladung",
    flashHint: "Tippe auf den runden Knopf",
  },
  tr: {
    kicker: "Tek kullanımlık kamera",
    intro: (n: number) => `${n} fotoğraf hakkın var. Beğendiğin her anı çek. Düğünden sonra tüm filmler birlikte develope edilecek.`,
    start: "Kamerayı aç",
    introPrivate: (n: number) => `${n} fotoğraf hakkın var. Fotoğrafların çifte gider.`,
    privacyPrivate: "Fotoğraflarını kimin göreceğine çift karar verir. Ayrıntılar:",
    fullTextPrivate: "Katıldığın için teşekkürler! Fotoğrafların çifte ulaştı.",
    introInstant: (n: number) => `${n} fotoğraf hakkın var. Beğendiğin her anı çek. Fotoğraflar hemen galeride görünür.`,
    privacyInstant: "Fotoğraflarını bu düğünün tüm misafirleri görebilir. Ayrıntılar:",
    fullTextInstant: "Katıldığın için teşekkürler! Tüm fotoğraflar galeride.",
    privacy: "Fotoğraflarını önce sadece ev sahipleri görür. Ayrıntılar:",
    privacyLink: "Gizlilik politikası",
    left: "kalan",
    shoot: "Fotoğraf çek",
    flip: "Kamerayı değiştir",
    sending: "Kaydediliyor …",
    retry: "Kaydedilemedi. Tekrar dene",
    fullTitle: "Filmin doldu",
    fullText: "Katıldığın için teşekkürler! Düğünden sonra film develope edilecek ve tüm fotoğraflara bakabileceksiniz.",
    denied: "Kamera izni verilmedi. Bunun yerine telefonun kamerasıyla fotoğraf çekebilirsin.",
    fallbackBtn: "Fotoğraf çek",
    unavailable: "Bu kamera şu anda kullanılamıyor.",
    back: "Davetiyeye dön",
    flashHint: "Yuvarlak düğmeye dokun",
  },
} as const;

function getKey(slug: string): string {
  const storageKey = `einladi_shooter_${slug}`;
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing && /^[A-Za-z0-9_-]{16,64}$/.test(existing)) return existing;
    const fresh = crypto.randomUUID();
    localStorage.setItem(storageKey, fresh);
    return fresh;
  } catch {
    return crypto.randomUUID();
  }
}

export function DisposableCamera({
  slug,
  title,
  limit,
  table,
  lang = "de",
  cameraStyle,
  instant = false,
  isPrivate = false,
}: {
  slug: string;
  title: string;
  limit: number;
  table?: string;
  lang?: Lang;
  cameraStyle?: string;
  // true = Bilder erscheinen sofort (kein verschlossener Film).
  instant?: boolean;
  // true = das Paar hat die Fotos nicht fuer alle Gaeste freigegeben.
  isPrivate?: boolean;
}) {
  const t = TEXT[lang];
  const look = cameraStyleFrom(cameraStyle);
  const [phase, setPhase] = useState<Phase>("loading");
  const [left, setLeft] = useState(limit);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [flash, setFlash] = useState(0);
  const [ejects, setEjects] = useState<number[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(0);
  const keyRef = useRef("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const busyRef = useRef(false);
  const failedBlobs = useRef<Blob[]>([]);
  const leftRef = useRef(limit);

  const updateLeft = useCallback((n: number) => {
    leftRef.current = n;
    setLeft(n);
  }, []);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    keyRef.current = getKey(slug);
    let cancelled = false;
    fetch(`/e/${slug}/kamera/shot?key=${encodeURIComponent(keyRef.current)}`, { cache: "no-store" })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) return setPhase("error");
        const data = (await res.json()) as { left: number };
        updateLeft(data.left);
        setPhase(data.left <= 0 ? "full" : "intro");
      })
      .catch(() => !cancelled && setPhase("error"));
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [slug, stopStream, updateLeft]);

  const openCamera = useCallback(
    async (mode: "environment" | "user") => {
      stopStream();
      if (!navigator.mediaDevices?.getUserMedia) return setPhase("fallback");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1920 }, height: { ideal: 1440 } },
          audio: false,
        });
        streamRef.current = stream;
        setFacing(mode);
        setPhase("camera");
      } catch {
        setPhase("fallback");
      }
    },
    [stopStream]
  );

  // Das <video>-Element gibt es erst, wenn die Phase "camera" gezeichnet ist —
  // erst dann kann der Strom angehaengt werden.
  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (phase !== "camera" || !video || !stream) return;
    video.srcObject = stream;
    void video.play().catch(() => {});
  }, [phase, facing]);

  const upload = useCallback(
    async (blob: Blob): Promise<"ok" | "full" | "fail"> => {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const form = new FormData();
          form.append("file", blob, "shot.jpg");
          form.append("key", keyRef.current);
          if (table) form.append("table", table);
          const res = await fetch(`/e/${slug}/kamera/shot`, { method: "POST", body: form });
          if (res.ok) return "ok";
          if (res.status === 409) return "full";
          if (res.status >= 400 && res.status < 500 && res.status !== 429) return "fail";
        } catch {
          // Netz weg (Saal!) — gleich nochmal.
        }
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
      }
      return "fail";
    },
    [slug, table]
  );

  const finishUpload = useCallback(
    async (blob: Blob) => {
      const result = await upload(blob);
      if (result === "ok") return;
      if (result === "full") {
        updateLeft(0);
        return;
      }
      failedBlobs.current.push(blob);
      setFailed(failedBlobs.current.length);
      setMessage(t.retry);
    },
    [t.retry, updateLeft, upload]
  );

  const retryFailed = useCallback(async () => {
    const queue = failedBlobs.current.splice(0);
    setFailed(0);
    setMessage(t.sending);
    for (const blob of queue) await finishUpload(blob);
    if (failedBlobs.current.length === 0) setMessage(null);
  }, [finishUpload, t.sending]);

  const afterShot = useCallback(
    (blob: Blob) => {
      const next = leftRef.current - 1;
      updateLeft(next);
      setFlash((n) => n + 1);
      setEjects((list) => [...list.slice(-1), Date.now()]);
      void finishUpload(blob);
      if (next <= 0) setTimeout(() => (stopStream(), setPhase("full")), 2000);
    },
    [finishUpload, stopStream, updateLeft]
  );

  const shoot = useCallback(async () => {
    const video = videoRef.current;
    if (busyRef.current || leftRef.current <= 0 || !video || !video.videoWidth) return;
    busyRef.current = true;
    try {
      const canvas = applyRetro(cropToPortrait(video, video.videoWidth, video.videoHeight), new Date(), look.id);
      const blob = await canvasToJpeg(canvas);
      if (blob) afterShot(blob);
    } finally {
      setTimeout(() => (busyRef.current = false), 350);
    }
  }, [afterShot, look.id]);

  const onFilePicked = useCallback(
    async (file: File | undefined) => {
      if (!file || busyRef.current || leftRef.current <= 0) return;
      busyRef.current = true;
      try {
        const bitmap = await createImageBitmap(file);
        const canvas = applyRetro(cropToPortrait(bitmap, bitmap.width, bitmap.height), new Date(), look.id);
        const blob = await canvasToJpeg(canvas);
        if (blob) afterShot(blob);
      } catch {
        setMessage(t.retry);
      } finally {
        busyRef.current = false;
      }
    },
    [afterShot, look.id, t.retry]
  );

  const counter = String(Math.max(0, left)).padStart(2, "0");
  const back = `/e/${slug}`;

  return (
    <div className={styles.root} data-hide-cookie style={{ ["--cam-body" as string]: look.body, ["--cam-ink" as string]: look.ink }}>
      <div className={styles.top}>
        <span className={styles.title}>{phase === "camera" || phase === "fallback" ? title : t.kicker}</span>
        {(phase === "camera" || phase === "fallback") && (
          <span className={styles.counter} aria-live="polite">
            <span className={styles.counterLabel}>{t.left}</span>
            {counter}
          </span>
        )}
      </div>

      {phase === "loading" && <div className={styles.panel} aria-busy="true" />}

      {phase === "error" && (
        <div className={styles.panel}>
          <h1>{t.unavailable}</h1>
          <a className={styles.primary} href={back}>{t.back}</a>
        </div>
      )}

      {phase === "intro" && (
        <div className={styles.panel}>
          <div className={styles.stack} aria-hidden="true"><i /><i /><i /></div>
          <span className={styles.model}>{look.name[lang]}</span>
          <div className={styles.big}>{counter}</div>
          <h1>{title}</h1>
          <p>{isPrivate ? t.introPrivate(left) : instant ? t.introInstant(left) : t.intro(left)}</p>
          <button type="button" className={styles.primary} onClick={() => openCamera("environment")}>{t.start}</button>
          <span className={styles.small}>{isPrivate ? t.privacyPrivate : instant ? t.privacyInstant : t.privacy} <a href="/datenschutz">{t.privacyLink}</a>.</span>
        </div>
      )}

      {phase === "full" && (
        <div className={styles.panel}>
          <div className={styles.stack} aria-hidden="true"><i /><i /><i /></div>
          <h1>{t.fullTitle}</h1>
          <p>{isPrivate ? t.fullTextPrivate : instant ? t.fullTextInstant : t.fullText}</p>
          <FollowUs lang={lang} />
          <a className={styles.primary} href={back}>{t.back}</a>
        </div>
      )}

      {phase === "fallback" && (
        <div className={styles.panel}>
          <p>{t.denied}</p>
          <label className={styles.primary}>
            {t.fallbackBtn}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={(e) => {
                void onFilePicked(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <div className={styles.hint}>{message}</div>
        </div>
      )}

      {phase === "camera" && (
        <>
          <div className={styles.finder}>
            <div className={styles.frame}>
              <video ref={videoRef} className={`${styles.video} ${facing === "user" ? styles.mirror : ""}`} playsInline muted autoPlay style={{ filter: look.previewFilter }} />
              <div className={styles.grid} />
              <div key={flash} className={`${styles.flash} ${flash ? styles.flashOn : ""}`} />
              {ejects.map((id) => (
                <div key={id} className={styles.eject} aria-hidden="true"><div /></div>
              ))}
            </div>
          </div>
          <div className={`${styles.hint} ${failed ? styles.error : ""}`}>
            {failed ? (
              <button type="button" onClick={retryFailed} style={{ background: "none", border: "none", color: "inherit", textDecoration: "underline", font: "inherit" }}>
                {message}
              </button>
            ) : (
              message ?? t.flashHint
            )}
          </div>
          <div className={styles.bottom}>
            <button type="button" className={styles.side} onClick={() => openCamera(facing === "environment" ? "user" : "environment")} aria-label={t.flip}>⟲</button>
            <button type="button" className={styles.shutter} onClick={shoot} disabled={left <= 0} aria-label={t.shoot} />
            <span />
          </div>
        </>
      )}
    </div>
  );
}
