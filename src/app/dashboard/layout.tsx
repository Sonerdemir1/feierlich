import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  async function logout() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--ivory)" }}>
      <header className="dash-header">
        <a href="/dashboard" className="logo">
          <svg width="26" height="20" viewBox="0 0 28 22" fill="none" stroke="var(--terracotta)" strokeWidth="1.4">
            <rect x="1" y="1" width="26" height="20" rx="1.5" />
            <path d="M1.5 2l12 9.5 12-9.5" />
          </svg>
          <span>einladi</span>
        </a>
        <nav className="dash-header-nav" aria-label="Hauptmenü">
          <a href="/dashboard">Meine Events</a>
          <Link href="/">Startseite</Link>
          {session.user.role === "ADMIN" && <a href="/admin">Admin-Bereich</a>}
          {session.user.role === "PARTNER" && <a href="/partner">Partner-Bereich</a>}
          <a href="/dashboard/account">Mein Konto</a>
        </nav>
        <form action={logout} className="dash-header-end">
          <span title={session.user.email ?? undefined}>{session.user.email}</span>
          <button type="submit" className="btn btn-ghost" style={{ padding: "10px 18px", fontSize: 14 }}>
            Abmelden
          </button>
        </form>
      </header>
      <main className="dash" style={{ maxWidth: 960, margin: "0 auto", padding: "40px 28px" }}>{children}</main>
      <footer style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 18, padding: "24px 20px 40px", borderTop: "1px solid var(--line)", fontSize: 13 }}>
        <Link href="/impressum">Impressum</Link>
        <Link href="/datenschutz">Datenschutz</Link>
        <Link href="/agb">AGB</Link>
        <Link href="/widerruf">Widerrufsbelehrung</Link>
        <Link href="/vertrag-widerrufen" style={{ fontWeight: 600, textDecoration: "underline" }}>Vertrag widerrufen</Link>
      </footer>
    </div>
  );
}
