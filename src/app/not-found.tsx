import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main style={{ minHeight: "55vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 24, textAlign: "center" }}>
        <h1 style={{ fontSize: 28, fontWeight: 500, color: "var(--ink)" }}>Diese Seite gibt es nicht</h1>
        <p style={{ color: "var(--ink-soft)", maxWidth: 420, lineHeight: 1.6 }}>
          Der Link ist vielleicht unvollständig oder die Einladung noch nicht veröffentlicht. Fragt am besten beim Gastgeber nach.
        </p>
        <Link href="/" className="btn btn-primary">Zur Startseite</Link>
      </main>
      <SiteFooter />
    </>
  );
}
