import Link from "next/link";
import { LanguageSwitcher } from "@/components/marketing/LanguageSwitcher";
import type { Locale } from "@/lib/i18n";
import styles from "./site.module.css";

const COPY = {
  de: { looks: "Looks", prices: "Preise", login: "Anmelden", contact: "Kontakt", imprint: "Impressum", privacy: "Datenschutz" },
  tr: { looks: "Görünümler", prices: "Fiyatlar", login: "Giriş", contact: "İletişim", imprint: "Künye", privacy: "Gizlilik" },
} as const;

// Gemeinsamer Kopf aller oeffentlichen Seiten. Sprachumschalter nur dort,
// wo die Seite wirklich uebersetzt ist (locale gesetzt).
export function SiteHeader({ locale }: { locale?: Locale }) {
  const t = COPY[locale ?? "de"];
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo}>
        einladi
      </Link>
      <nav className={styles.nav}>
        <Link href="/vorlagen">{t.looks}</Link>
        <Link href="/#preise">{t.prices}</Link>
        <Link href="/dashboard">{t.login}</Link>
        {locale && <LanguageSwitcher locale={locale} redirectTo="/" />}
      </nav>
    </header>
  );
}

export function SiteFooter({ locale, tagline }: { locale?: Locale; tagline?: string }) {
  const t = COPY[locale ?? "de"];
  return (
    <footer className={styles.footer}>
      <strong>einladi</strong>
      {tagline && <p>{tagline}</p>}
      <nav>
        <Link href="/kontakt">{t.contact}</Link>
        <Link href="/impressum">{t.imprint}</Link>
        <Link href="/datenschutz">{t.privacy}</Link>
      </nav>
    </footer>
  );
}
