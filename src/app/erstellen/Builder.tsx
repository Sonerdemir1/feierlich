"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { EnvelopeOpen } from "@/components/marketing/EnvelopeOpen";
import { CouplePage } from "@/components/einladung/CouplePage";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { LookTiles } from "@/components/einladung/LookTiles";
import { PHONE_COPY, PhonePreview } from "@/components/site/PhonePreview";
import { LOOKS, type LookKey } from "@/lib/looks";
import { initialsFrom } from "@/components/einladung/relief/names";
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

export function Builder({
  initialLook,
  photosOnly,
  paket,
  templateIds,
  loggedIn,
}: {
  initialLook: LookKey;
  // Weg "nur Fotos sammeln": kurzes Formular, Foto freiwillig.
  photosOnly: boolean;
  paket?: string;
  templateIds: Record<LookKey, string>;
  loggedIn: boolean;
}) {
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

  const photoMissing = !photosOnly && !photo;

  function askForPhoto() {
    setError("Bitte ladet zuerst euer Foto hoch. Es ist der Hintergrund eurer Seite.");
    document.getElementById("foto")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function save(e: FormEvent) {
    e.preventDefault();
    if (photoMissing) return askForPhoto();
    const templateId = templateIds[look];
    const draft = {
      look,
      goal: photosOnly ? "fotos" : undefined,
      paket,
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
        <EnvelopeOpen
          key={look}
          look={look}
          initials={initialsFrom(form.nameOne, form.nameTwo)}
          background={colors.background}
          accent={colors.accent}
          primary={colors.primary}
        >
          <CouplePage
            demo
            veil={LOOKS[look].colors.background}
            relief={LOOKS[look].relief}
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
      <SiteHeader back={{ href: "/", label: "Zur Startseite" }} />
      <form className={`${styles.form}${photosOnly ? "" : ` ${styles.withPhone}`}`} onSubmit={save}>
        <h1>{photosOnly ? "Fotos sammeln" : "Eure Einladung"}</h1>
        <p className={styles.intro}>
          {photosOnly
            ? "Sagt uns, wer feiert und wann. Danach bekommt ihr euren QR-Code, mit dem Gäste Fotos und Videos hochladen."
            : "Drei kurze Schritte. Die Vorschau ist kostenlos, bezahlt wird erst vor dem Veröffentlichen."}
        </p>

        {!photosOnly && (
          <>
            <fieldset>
              <legend>1. Look wählen</legend>
              <LookTiles value={look} onChange={setLook} label="Look wählen" />
              <p className={styles.chosen}>
                Gewählt: <strong>{LOOKS[look].name}</strong> · {LOOKS[look].hint}
              </p>
            </fieldset>
            {/* Handy mit dem gewaehlten Umschlag: mobil direkt unter der Auswahl, am Computer rechts mitlaufend. */}
            <aside className={styles.side}>
              <PhonePreview look={look} copy={PHONE_COPY.de} size="md" names={[form.nameOne, form.nameTwo]} />
              <p>
                {LOOKS[look].relief
                  ? "So sehen eure Gäste den Umschlag, mit euren Anfangsbuchstaben im Siegel. Mit eurem Foto seht ihr alles unten unter „Vorschau ansehen“."
                  : "So sehen eure Gäste den Umschlag. Mit eurem Foto und euren Daten seht ihr es unten unter „Vorschau ansehen“."}
              </p>
            </aside>
          </>
        )}

        <fieldset id="foto">
          <legend>{photosOnly ? "Euer Foto (freiwillig)" : "2. Euer Foto"}</legend>
          <label className={styles.photo}>
            <input type="file" accept="image/*" onChange={pickPhoto} />
            {/* eslint-disable-next-line @next/next/no-img-element -- lokale Vorschau */}
            {photo ? <img src={photo} alt="Euer Foto" /> : <span>＋ Foto auswählen</span>}
          </label>
          <p>
            {photo
              ? "Zum Ändern einfach auf das Foto tippen."
              : LOOKS[look].relief
                ? "Eure Gäste rubbeln das Foto auf der Seite frei. Am schönsten wirkt ein Hochformat."
                : "Das Foto wird der Hintergrund eurer Seite. Am schönsten wirkt ein Hochformat."}
          </p>
          {error && photoMissing && <p role="alert" className={styles.error}>{error}</p>}
        </fieldset>

        <fieldset>
          <legend>{photosOnly ? "Eure Daten" : "3. Eure Daten"}</legend>
          <label>Name der Braut<input required maxLength={40} autoComplete="off" {...field("nameOne")} /></label>
          <label>Name des Bräutigams<input required maxLength={40} autoComplete="off" {...field("nameTwo")} /></label>
          <label>Datum<input type="date" required {...field("date")} /></label>
          <label>Uhrzeit<input type="time" {...field("time")} /></label>
          <label>Name des Saals<input maxLength={80} {...field("venue")} /></label>
          <label>Adresse<input maxLength={160} {...field("address")} /></label>
        </fieldset>

        {error && !photoMissing && <p role="alert" className={styles.error}>{error}</p>}
        {!photosOnly && (
          <button
            type="button"
            className={styles.secondary}
            onClick={() => {
              if (photoMissing) return askForPhoto();
              setPreview(true);
              window.scrollTo(0, 0);
            }}
          >
            Vorschau ansehen
          </button>
        )}
        <button type="submit" className={styles.primary}>
          {loggedIn ? "Speichern und weiter" : "Speichern und Konto erstellen"}
        </button>
        <p className={styles.intro}>
          {loggedIn
            ? "Danach landet ihr in eurem Bereich."
            : "Ihr bekommt einen Anmelde-Link per E-Mail. Öffnet ihn auf demselben Gerät, dann ist alles übernommen."}
        </p>
      </form>
      <SiteFooter />
    </main>
  );
}
