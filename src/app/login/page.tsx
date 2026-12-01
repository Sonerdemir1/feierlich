import Link from "next/link";
import { loginWithPassword, requestLoginEmail } from "./actions";

export const metadata = { title: "Anmelden – einladi" };

export default function LoginPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--ivory)",
        padding: 24,
      }}
    >
      <div style={{ width: "100%", maxWidth: 380, border: "1px solid var(--line)", padding: "40px 32px", background: "#fff", borderRadius: 22, boxShadow: "var(--shadow-md)" }}>
        <Link href="/" className="logo" style={{ marginBottom: 28, display: "flex" }}>
          <svg width="28" height="22" viewBox="0 0 28 22" fill="none" stroke="var(--terracotta)" strokeWidth="1.4">
            <rect x="1" y="1" width="26" height="20" rx="1.5" />
            <path d="M1.5 2l12 9.5 12-9.5" />
          </svg>
          <span>einladi</span>
        </Link>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 600,
            fontSize: 26,
            marginBottom: 10,
            color: "var(--ink)",
          }}
        >
          Anmelden
        </h1>
        <p style={{ fontSize: 13.5, color: "var(--ink-soft)", lineHeight: 1.6, marginBottom: 24 }}>
          Gib deine E-Mail-Adresse ein — wir schicken dir einen Anmeldecode und einen Link, kein Passwort nötig. Den Code
          kannst du hier am Computer eintippen, auch wenn die E-Mail auf deinem Handy liegt.
        </p>
        <form action={requestLoginEmail} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input
            type="email"
            name="email"
            required
            placeholder="deine@email.de"
            style={{ padding: "13px 14px", border: "1px solid #D8CBB5", background: "var(--ivory)", fontSize: 13.5 }}
          />
          <button type="submit" className="btn btn-primary" style={{ justifyContent: "center", padding: 14 }}>
            Code per E-Mail senden
          </button>
        </form>

        <Link href="/" style={{ display: "block", marginTop: 20, fontSize: 13, color: "var(--terracotta)" }}>
          ← Zurück zur Startseite
        </Link>

        <details style={{ marginTop: 20 }}>
          <summary style={{ cursor: "pointer", fontSize: 12.5, color: "var(--terracotta-dark)", fontWeight: 600 }}>
            Stattdessen mit Passwort anmelden
          </summary>
          <p style={{ fontSize: 12, color: "var(--ink-faint)", margin: "10px 0" }}>
            Nur falls du im Konto bereits ein Passwort festgelegt hast.
          </p>
          <form action={loginWithPassword} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input
              type="email"
              name="email"
              required
              placeholder="deine@email.de"
              style={{ padding: "12px 13px", border: "1px solid #D8CBB5", background: "var(--ivory)", fontSize: 13 }}
            />
            <input
              type="password"
              name="password"
              required
              placeholder="Passwort"
              autoComplete="current-password"
              style={{ padding: "12px 13px", border: "1px solid #D8CBB5", background: "var(--ivory)", fontSize: 13 }}
            />
            <button type="submit" className="btn btn-ghost" style={{ justifyContent: "center", padding: 12 }}>
              Anmelden
            </button>
          </form>
        </details>
      </div>
    </main>
  );
}
