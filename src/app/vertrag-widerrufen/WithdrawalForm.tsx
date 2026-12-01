"use client";

import { useState, useTransition } from "react";
import { submitWithdrawal, type WithdrawalResult } from "./actions";
import styles from "@/components/legal/legal.module.css";

export function WithdrawalForm({ email: contactEmail }: { email: string }) {
  const [values, setValues] = useState({ name: "", email: "", contract: "" });
  const [step, setStep] = useState<"input" | "check">("input");
  const [result, setResult] = useState<WithdrawalResult | null>(null);
  const [pending, startTransition] = useTransition();

  const set = (key: keyof typeof values) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const summary = `Name: ${values.name}\nE-Mail: ${values.email}\nVertrag: ${values.contract}`;

  if (result?.ok) {
    return (
      <div role="status">
        <h2>Euer Widerruf ist eingegangen</h2>
        <div className={styles.summary}>{`${summary}\nEingang: ${result.receivedAt}`}</div>
        <p style={{ marginTop: 12 }}>
          {result.mailSent
            ? "Die Eingangsbestätigung haben wir euch per E-Mail geschickt."
            : `Die Bestätigungs-E-Mail konnte nicht verschickt werden. Bitte speichert oder druckt diese Seite und schreibt bei Fragen an ${contactEmail}.`}
        </p>
        <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
          Seite drucken oder als PDF speichern
        </button>
      </div>
    );
  }

  if (step === "check") {
    return (
      <div className={styles.form}>
        <p>Bitte prüft eure Angaben. Erst mit dem Knopf unten wird der Widerruf abgeschickt.</p>
        <div className={styles.summary}>{`Ich widerrufe den folgenden Vertrag.\n${summary}`}</div>
        {result && !result.ok && <p className={styles.error}>{result.error}</p>}
        <div className={styles.buttons}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setResult(await submitWithdrawal(values).catch(() => ({ ok: false as const, error: `Das hat nicht geklappt. Bitte schreibt an ${contactEmail}.` })));
              })
            }
          >
            {pending ? "Wird gesendet …" : "Widerruf bestätigen"}
          </button>
          <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => setStep("input")}>
            Angaben ändern
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        setResult(null);
        setStep("check");
      }}
    >
      <label>
        Euer Name
        <input value={values.name} onChange={set("name")} required maxLength={160} autoComplete="name" />
      </label>
      <label>
        E-Mail für die Eingangsbestätigung
        <input type="email" value={values.email} onChange={set("email")} required maxLength={200} autoComplete="email" />
      </label>
      <label>
        Welchen Vertrag widerruft ihr? (z. B. Paket oder Zusatzpaket, Kaufdatum, Name eures Events)
        <textarea value={values.contract} onChange={set("contract")} required maxLength={2000} rows={4} />
      </label>
      <button type="submit" className="btn btn-primary">
        Weiter
      </button>
    </form>
  );
}
