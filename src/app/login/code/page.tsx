import Link from "next/link";
import { cookies } from "next/headers";
import { emailSendingConfigured } from "@/lib/email";
import { loginWithCode, requestLoginEmail } from "../actions";

export const metadata = { title: "Code eingeben – einladi" };

export default async function LoginCodePage({ searchParams }: PageProps<"/login/code">) {
  const sp = await searchParams;
  const wrong = sp.fehler === "1";
  const email = (await cookies()).get("einladi-login-mail")?.value;

  return (
    <main
      style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--ivory)", padding: 24 }}
    >
      <div style={{ width: "100%", maxWidth: 380, border: "1px solid var(--line)", padding: "40px 32px", background: "#fff", borderRadius: 22, boxShadow: "var(--shadow-md)" }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 26, marginBottom: 10, color: "var(--ink)" }}>
          Code eingeben
        </h1>
        <p style={{ fontSize: 13.5, color: "var(--ink-soft)", lineHeight: 1.6, marginBottom: 20 }}>
          {email ? <>Wir haben einen 6-stelligen Code an <strong>{email}</strong> geschickt.</> : <>Gib deine E-Mail-Adresse und den 6-stelligen Code aus der Mail ein.</>}{" "}
          Öffne die Mail auf deinem Handy und tippe den Code hier ein. Nichts angekommen? Sieh auch im Spam-Ordner nach.
        </p>
        <form action={loginWithCode} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {!email && (
            <input type="email" name="email" required placeholder="deine@email.de" autoComplete="email"
              style={{ padding: "13px 14px", border: "1px solid #D8CBB5", background: "var(--ivory)", fontSize: 14 }} />
          )}
          <input
            name="code"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            placeholder="123456"
            aria-label="Anmeldecode"
            autoFocus
            style={{ padding: "14px", border: `1px solid ${wrong ? "#b3261e" : "#D8CBB5"}`, background: "var(--ivory)", fontSize: 26, letterSpacing: 8, textAlign: "center", fontVariantNumeric: "tabular-nums" }}
          />
          {wrong && (
            <p role="alert" style={{ fontSize: 13, color: "#b3261e", margin: 0 }}>
              Der Code stimmt nicht oder ist abgelaufen. Prüfe die Ziffern oder fordere unten einen neuen an.
            </p>
          )}
          <button type="submit" className="btn btn-primary" style={{ justifyContent: "center", padding: 14 }}>
            Anmelden
          </button>
        </form>

        {email && (
          <form action={requestLoginEmail} style={{ marginTop: 16 }}>
            <input type="hidden" name="email" value={email} />
            <button type="submit" style={{ background: "none", border: 0, padding: 0, cursor: "pointer", fontSize: 13, color: "var(--terracotta-dark)", fontWeight: 600 }}>
              Neuen Code senden
            </button>
          </form>
        )}
        <p style={{ fontSize: 12.5, color: "var(--ink-faint)", lineHeight: 1.6, marginTop: 14 }}>
          Du kannst stattdessen auch den Link in der Mail antippen — dann meldest du dich auf dem Gerät an, auf dem du die Mail öffnest.
        </p>
        <Link href="/login" style={{ display: "block", marginTop: 14, fontSize: 13, color: "var(--terracotta)" }}>← Andere E-Mail-Adresse</Link>
        {!emailSendingConfigured && (
          <p style={{ fontSize: 12, color: "var(--ink-faint)", marginTop: 12 }}>Entwicklungsmodus: Code und Link stehen im Server-Terminal.</p>
        )}
      </div>
    </main>
  );
}
