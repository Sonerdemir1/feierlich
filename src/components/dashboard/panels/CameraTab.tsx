import { CopyLinkButton } from "@/components/dashboard/CopyLinkButton";
import { CAMERA_STYLES, cameraStyleFrom } from "@/lib/camera-styles";
import { CameraArt } from "@/components/camera/CameraArt";
import artStyles from "@/components/camera/camera-art.module.css";
import { normalizeRevealMode, isDeveloped, MAX_SHOT_LIMIT, MIN_SHOT_LIMIT, type FilmEvent } from "@/lib/film";

const field = { padding: "10px 12px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13.5 } as const;

// "2026-12-19T09:00" in Berliner Zeit fuer das Eingabefeld.
function toBerlinInput(d: Date | null): string {
  if (!d) return "";
  const p = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).format(d);
  return p.replace(" ", "T");
}

export function CameraTab({
  cameraEnabled,
  shotLimit,
  cameraStyle,
  film,
  shots,
  shooters,
  cameraUrl,
  saveAction,
  developAction,
  hasGallery,
  photoAccess,
  sharingHref,
}: {
  photoAccess: string;
  sharingHref: string;
  cameraEnabled: boolean;
  shotLimit: number;
  cameraStyle: string;
  film: FilmEvent;
  shots: number;
  shooters: number;
  cameraUrl: string;
  saveAction: (formData: FormData) => void;
  developAction: () => void;
  hasGallery: boolean;
}) {
  const mode = normalizeRevealMode(film.revealMode);
  // Wer die Kamera zum ersten Mal einschaltet, bekommt "Ich entwickle selbst"
  // vorgewaehlt — das ist der Normalfall (Film erst nach der Feier zeigen).
  const preselected = cameraEnabled ? mode : "manual";
  const developed = isDeveloped(film);

  if (!hasGallery) {
    return (
      <div style={{ fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.6 }}>
        Die Einwegkamera gehört zum Foto-Paket. Sobald ihr es gebucht habt, könnt ihr sie hier einschalten.
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ fontSize: 12, color: "var(--ink-faint)", lineHeight: 1.6 }}>
        Jeder Gast bekommt einen eigenen Film mit begrenzten Bildern – wie eine echte Einwegkamera. Die Bilder
        bleiben versteckt, bis ihr den Film entwickelt. Kein App-Download nötig.
      </div>

      <form action={saveAction} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13.5, fontWeight: 600 }}>
          <input type="checkbox" name="cameraEnabled" defaultChecked={cameraEnabled} style={{ width: 18, height: 18 }} />
          Einwegkamera einschalten
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" }}>
          Bilder pro Gast
          <input type="number" name="cameraShotLimit" min={MIN_SHOT_LIMIT} max={MAX_SHOT_LIMIT} defaultValue={shotLimit} style={{ ...field, width: 110 }} />
        </label>

        <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
          <legend style={{ fontSize: 13, color: "var(--ink-soft)", marginBottom: 8 }}>Welche Kamera bekommen eure Gäste?</legend>
          <div className={artStyles.picker}>
            {CAMERA_STYLES.map((s) => (
              <label key={s.id} className={artStyles.option}>
                <input type="radio" name="cameraStyle" value={s.id} defaultChecked={cameraStyleFrom(cameraStyle).id === s.id} />
                <CameraArt body={s.body} ink={s.ink} />
                <strong>{s.name.de}</strong>
                <span>{s.hint.de}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset style={{ border: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
          <legend style={{ fontSize: 13, color: "var(--ink-soft)", marginBottom: 6 }}>Wann sehen Gäste die Bilder?</legend>
          {(
            [
              ["manual", "Wenn ich den Film entwickle", "Ihr drückt nach der Feier selbst auf den Knopf. (Empfohlen)"],
              ["scheduled", "Zu einer festen Uhrzeit", "Zum Beispiel am Morgen nach der Hochzeit."],
              ["instant", "Sofort", "Bilder erscheinen gleich in der Galerie."],
            ] as const
          ).map(([value, title, hint]) => (
            <label key={value} style={{ display: "flex", gap: 10, fontSize: 13, alignItems: "flex-start" }}>
              <input type="radio" name="revealMode" value={value} defaultChecked={preselected === value} style={{ marginTop: 3 }} />
              <span>
                <strong style={{ fontWeight: 600 }}>{title}</strong>
                <br />
                <span style={{ color: "var(--ink-faint)", fontSize: 12 }}>{hint}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" }}>
          Uhrzeit (nur bei „feste Uhrzeit“, deutsche Zeit)
          <input type="datetime-local" name="revealAt" defaultValue={toBerlinInput(film.revealAt)} style={{ ...field, maxWidth: 240 }} />
        </label>

        <button type="submit" className="btn btn-ghost" style={{ padding: "10px 16px", fontSize: 13, alignSelf: "flex-start" }}>
          Speichern
        </button>
      </form>

      {cameraEnabled && (
        <div style={{ borderTop: "1px solid var(--line)", paddingTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 13 }}>
            <strong>{shots}</strong> Bilder von <strong>{shooters}</strong> {shooters === 1 ? "Gast" : "Gästen"}
          </div>
          {mode !== "instant" && (
            <div style={{ fontSize: 13 }}>
              Status:{" "}
              <strong>{developed ? "Film ist entwickelt." : "Film noch verschlossen."}</strong>
            </div>
          )}
          {mode !== "instant" && !developed && (
            <form action={developAction}>
              <button type="submit" className="btn" style={{ padding: "11px 20px", fontSize: 13.5 }}>
                Film jetzt entwickeln
              </button>
              <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginTop: 6 }}>
                Danach ist der Film entwickelt, und ihr bekommt eine E-Mail.
              </div>
            </form>
          )}
          <div style={{ fontSize: 13, lineHeight: 1.6 }}>
            <strong>Wer sieht die Fotos? </strong>
            {photoAccess === "all" ? "Alle Gäste." : photoAccess === "selected" ? "Ihr und ausgewählte Personen." : "Nur ihr."}{" "}
            <a href={sharingHref} style={{ color: "var(--terracotta-dark)", textDecoration: "underline" }}>Ändern oder Personen einladen</a>
          </div>
          <div style={{ fontSize: 12, color: "var(--ink-faint)", wordBreak: "break-all" }}>Kamera-Link: {cameraUrl}</div>
          <CopyLinkButton url={cameraUrl} className="btn btn-ghost" style={{ padding: "9px 16px", fontSize: 12.5, alignSelf: "flex-start" }} />
        </div>
      )}
    </div>
  );
}
