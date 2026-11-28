import { LOOKS, type LookKey } from "@/lib/looks";
import styles from "./look-panel.module.css";

// Look wechseln: jede Kachel ist ein Absende-Knopf desselben Formulars.
export function LookSwitch({ current, action }: { current: LookKey | null; action: (formData: FormData) => void }) {
  return (
    <form action={action} className={styles.looks}>
      {(Object.keys(LOOKS) as LookKey[]).map((key) => (
        <button key={key} type="submit" name="look" value={key} aria-pressed={current === key} className={styles.look}>
          {/* eslint-disable-next-line @next/next/no-img-element -- statisches Umschlagbild */}
          <img src={LOOKS[key].cover} alt="" />
          <span>{LOOKS[key].name}</span>
        </button>
      ))}
    </form>
  );
}

export function LookPanel({
  current,
  photoUrl,
  switchAction,
  photoAction,
}: {
  current: LookKey;
  photoUrl: string | null;
  switchAction: (formData: FormData) => void;
  photoAction: (formData: FormData) => void;
}) {
  return (
    <div className={styles.panel}>
      <strong>Euer Look</strong>
      <LookSwitch current={current} action={switchAction} />
      <strong>Euer Foto</strong>
      {/* eslint-disable-next-line @next/next/no-img-element -- Upload mit unbekannten Massen */}
      {photoUrl && <img className={styles.photo} src={photoUrl} alt="Euer Foto" />}
      <form action={photoAction} className={styles.upload}>
        <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required aria-label="Foto auswählen" />
        <button type="submit" className="btn btn-primary">
          {photoUrl ? "Foto ersetzen" : "Foto hochladen"}
        </button>
      </form>
      <p>Namen, Datum und Ort ändert ihr im Reiter „Details“.</p>
    </div>
  );
}
