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
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          rowGap: 10,
          padding: "20px 28px",
          borderBottom: "1px solid var(--line)",
        }}
      >
        <a href="/dashboard" className="logo">
          <svg width="26" height="20" viewBox="0 0 28 22" fill="none" stroke="var(--terracotta)" strokeWidth="1.4">
            <rect x="1" y="1" width="26" height="20" rx="1.5" />
            <path d="M1.5 2l12 9.5 12-9.5" />
          </svg>
          <span>einladi</span>
        </a>
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 14, rowGap: 8 }}>
          <a href="/dashboard" style={{ fontSize: 13, color: "var(--ink)", padding: "8px 0" }}>
            Meine Events
          </a>
          <Link href="/" style={{ fontSize: 13, color: "var(--ink)", padding: "8px 0" }}>
            Startseite
          </Link>
          {session.user.role === "ADMIN" && (
            <a href="/admin" style={{ fontSize: 13, color: "var(--terracotta-dark)", fontWeight: 600 }}>
              Admin-Bereich
            </a>
          )}
          {session.user.role === "PARTNER" && (
            <a href="/partner" style={{ fontSize: 13, color: "var(--terracotta-dark)", fontWeight: 600 }}>
              Partner-Bereich
            </a>
          )}
          <a href="/dashboard/account" style={{ fontSize: 13, color: "var(--ink-soft)" }}>
            {session.user.email}
          </a>
          <form action={logout}>
            <button type="submit" className="btn btn-ghost" style={{ padding: "9px 16px", fontSize: 12.5 }}>
              Abmelden
            </button>
          </form>
        </div>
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
