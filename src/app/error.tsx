"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 24, textAlign: "center", background: "var(--ivory)" }}>
      <h1 style={{ fontSize: 28, fontWeight: 500, color: "var(--ink)" }}>Da ist etwas schiefgelaufen</h1>
      <p style={{ color: "var(--ink-soft)", maxWidth: 420, lineHeight: 1.6 }}>Bitte versucht es noch einmal.</p>
      <button type="button" className="btn btn-primary" onClick={() => retry()}>
        Noch einmal versuchen
      </button>
      <Link href="/" style={{ color: "var(--terracotta)", padding: 8 }}>Zur Startseite</Link>
    </main>
  );
}
