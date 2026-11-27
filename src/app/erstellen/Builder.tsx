"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { EnvelopeOpen } from "@/components/marketing/EnvelopeOpen";
import { CouplePage } from "@/components/einladung/CouplePage";
import { LOOKS, type LookKey } from "@/lib/looks";
import styles from "./builder.module.css";

// Dieselben Schluessel wie DesignStudio.tsx/ApplyPendingDraft.tsx: nach dem
// Anmelden macht /dashboard daraus ein echtes Event.
const PENDING_DRAFT_KEY = "einladi:pending-draft-template-id";
const DRAFTS_STORAGE_KEY = "einladi:design-drafts:v1";
const MAX_EDGE = 1600;

// Verkleinert das Foto im Browser, damit es in den lokalen Speicher passt.
async function shrinkPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function Builder({ initialLook, templateIds, loggedIn }: { initialLook: LookKey; templateIds: Record<LookKey, string>; loggedIn: boolean }) {
  const router = useRouter();
  const [look, setLook] = useState<LookKey>(initialLook);
  const [form, setForm] = useState({ nameOne: "", nameTwo: "", date: "", time: "", venue: "", address: "" });
  const [photo, setPhoto] = useState("");
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  async function pickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setPhoto(await shrinkPhoto(file));
      setError("");
    } catch {
      setError("Dieses Foto konnte nicht gelesen werden. Bitte nehmt ein JPG oder PNG.");
    }
  }

  function save(e: FormEvent) {
    e.preventDefault();
    const templateId = templateIds[look];
    const draft = {
      look,
      text: `${form.nameOne.trim()} & ${form.nameTwo.trim()}`,
      eventDate: form.date,
      eventTime: form.time,
      locationName: form.venue.trim(),
      locationText: [form.venue.trim(), form.address.trim()].filter(Boolean).join(", "),
      image: photo || undefined,
      showCountdown: true,
      showRsvp: true,
      showGallery: true,
      showSeating: false,
      extraFeatures: { guestbook: true },
    };
    try {
      const raw = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
      const drafts = raw ? JSON.parse(raw) : {};
      window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify({ ...drafts, [templateId]: draft }));
      window.localStorage.setItem(PENDING_DRAFT_KEY, templateId);
    } catch {
      setError("Der Browser kann den Entwurf nicht speichern. Bitte beendet den privaten Modus oder nehmt ein kleineres Foto.");
      return;
    }
    router.push(loggedIn ? "/dashboard" : "/login");
  }

  if (preview) {
    const day = form.date ? new Date(`${form.date}T12:00:00`) : null;
    const colors = LOOKS[look].envelope;
    return (
      <>
        <button type="button" className={styles.back} onClick={() => setPreview(false)}>
          ← Zurück zum Bearbeiten
        </button>
        <EnvelopeOpen key={look} background={colors.background} accent={colors.accent} primary={colors.primary}>
          <CouplePage
            demo
            veil={LOOKS[look].colors.background}
            data={{
              photoUrl: photo,
              intro: "Wir möchten den schönsten Tag unseres Lebens mit euch feiern",
              nameOne: form.nameOne || "Name",
              nameTwo: form.nameTwo || "Name",
              startsAt: form.date ? `${form.date}T${form.time || "00:00"}:00` : new Date(0).toISOString(),
              dateText: day ? day.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }) : "Euer Datum",
              weekday: day ? day.toLocaleDateString("de-DE", { weekday: "long" }) : "Euer Tag",
              timeText: form.time ? `${form.time} Uhr` : "Uhrzeit",
              venue: form.venue ? { name: form.venue, address: form.address } : undefined,
            }}
          />
        </EnvelopeOpen>
      </>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/">einladi</Link>
      </header>
      <form className={styles.form} onSubmit={save}>
        <h1>Eure Einladung</h1>

        <fieldset>
          <legend>1. Look wählen</legend>
          <div className={styles.looks}>
            {(Object.keys(LOOKS) as LookKey[]).map((key) => (
              <label key={key} className={styles.look}>
                <input type="radio" name="look" checked={look === key} onChange={() => setLook(key)} />
                {/* eslint-disable-next-line @next/next/no-img-element -- statisches Umschlagbild */}
                <img src={LOOKS[key].cover} alt="" />
                <span>{LOOKS[key].name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>2. Euer Foto</legend>
          <label className={styles.photo}>
            <input type="file" accept="image/*" onChange={pickPhoto} />
            {/* eslint-disable-next-line @next/next/no-img-element -- lokale Vorschau */}
            {photo ? <img src={photo} alt="Euer Foto" /> : <span>Foto auswählen</span>}
          </label>
          <p>Am schönsten wirkt ein Foto im Hochformat. Ihr könnt es auch später hinzufügen.</p>
        </fieldset>

        <fieldset>
          <legend>3. Eure Daten</legend>
          <label>Erster Name<input required maxLength={40} {...field("nameOne")} /></label>
          <label>Zweiter Name<input required maxLength={40} {...field("nameTwo")} /></label>
          <label>Datum<input type="date" required {...field("date")} /></label>
          <label>Uhrzeit<input type="time" {...field("time")} /></label>
          <label>Name des Saals<input maxLength={80} {...field("venue")} /></label>
          <label>Adresse<input maxLength={160} {...field("address")} /></label>
        </fieldset>

        {error && <p role="alert" className={styles.error}>{error}</p>}
        <button type="button" className={styles.secondary} onClick={() => { setPreview(true); window.scrollTo(0, 0); }}>
          Vorschau ansehen
        </button>
        <button type="submit" className={styles.primary}>
          {loggedIn ? "Einladung speichern" : "Speichern und Konto erstellen"}
        </button>
      </form>
    </main>
  );
}
