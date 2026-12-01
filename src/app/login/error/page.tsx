import Link from "next/link";

const CONTENT: Record<string, { title: string; body: string; cta: string }> = {
  CredentialsSignin: {
    title: "Anmeldung fehlgeschlagen",
    body: "E-Mail-Adresse oder Passwort sind falsch. Falls du noch kein Passwort festgelegt hast, nutze stattdessen den Anmelde-Link.",
    cta: "Zurück zur Anmeldung",
  },
  RateLimit: {
    title: "Zu viele Versuche",
    body: "Aus Sicherheitsgründen ist die Anmeldung kurz gesperrt. Bitte versuch es in 15 Minuten noch einmal.",
    cta: "Zurück zur Anmeldung",
  },
  default: {
    title: "Link ungültig",
    body: "Dieser Anmelde-Link wurde bereits verwendet oder ist abgelaufen. Ein Link funktioniert nur einmal. Fordere einfach einen neuen Code an — der funktioniert auch am Computer.",
    cta: "Neuen Code anfordern",
  },
};

export const metadata = { title: "Anmeldung – einladi" };

export default async function LoginErrorPage({ searchParams }: PageProps<"/login/error">) {
  const sp = await searchParams;
  const errorKey = typeof sp.error === "string" ? sp.error : undefined;
  const { title, body, cta } = CONTENT[errorKey ?? "default"] ?? CONTENT.default;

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
      <div style={{ width: "100%", maxWidth: 380, border: "1px solid var(--line)", padding: "40px 32px", background: "#fff", borderRadius: 22, boxShadow: "var(--shadow-md)", textAlign: "center" }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 26, marginBottom: 12, color: "var(--ink)" }}>
          {title}
        </h1>
        <p style={{ fontSize: 13.5, color: "var(--ink-soft)", lineHeight: 1.6, marginBottom: 24 }}>{body}</p>
        <Link href="/login" className="btn btn-primary" style={{ justifyContent: "center", padding: 14, width: "100%" }}>
          {cta}
        </Link>
        <Link href="/" style={{ display: "block", marginTop: 16, fontSize: 13, color: "var(--terracotta)" }}>
          ← Zurück zur Startseite
        </Link>
      </div>
    </main>
  );
}
