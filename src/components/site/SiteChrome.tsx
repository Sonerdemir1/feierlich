import Link from "next/link";
import { LanguageSwitcher } from "@/components/marketing/LanguageSwitcher";
import type { Locale } from "@/lib/i18n";
import { MobileMenu } from "./MobileMenu";
import styles from "./site.module.css";

const COPY = {
  de: { looks: "Looks", prices: "Preise", faq: "Fragen", menu: "Menü", home: "Startseite", login: "Anmelden", contact: "Kontakt", imprint: "Impressum", privacy: "Datenschutz", terms: "AGB", withdrawal: "Widerrufsbelehrung", withdraw: "Vertrag widerrufen" },
  tr: { looks: "Görünümler", prices: "Fiyatlar", faq: "Sorular", menu: "Menü", home: "Ana sayfa", login: "Giriş", contact: "İletişim", imprint: "Künye", privacy: "Gizlilik", terms: "Genel şartlar", withdrawal: "Cayma bilgisi", withdraw: "Vertrag widerrufen" },
} as const;

// Gemeinsamer Kopf aller oeffentlichen Seiten. Sprachumschalter nur dort,
// wo die Seite wirklich uebersetzt ist (locale gesetzt).
export function SiteHeader({ locale, back }: { locale?: Locale; back?: { href: string; label: string } }) {
  const t = COPY[locale ?? "de"];
  return (
    <>
    <header className={styles.header}>
      <Link href="/" className={styles.logo}>
        einladi
      </Link>
      <nav className={styles.nav}>
        <div className={styles.wide}>
          <Link href="/vorlagen">{t.looks}</Link>
          <Link href="/#preise">{t.prices}</Link>
          <Link href="/#fragen">{t.faq}</Link>
          <Link href="/dashboard">{t.login}</Link>
        </div>
        {locale && <LanguageSwitcher locale={locale} redirectTo="/" />}
        <MobileMenu
          label={t.menu}
          links={[
            { href: "/", label: t.home },
            { href: "/vorlagen", label: t.looks },
            { href: "/#preise", label: t.prices },
            { href: "/#fragen", label: t.faq },
            { href: "/dashboard", label: t.login },
          ]}
        />
      </nav>
    </header>
    {back && (
      <div className={styles.backRow}>
        <Link href={back.href}>← {back.label}</Link>
      </div>
    )}
    </>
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
        <Link href="/agb">{t.terms}</Link>
        <Link href="/widerruf">{t.withdrawal}</Link>
      </nav>
      <Link href="/vertrag-widerrufen" className="btn btn-ghost">
        {t.withdraw}
      </Link>
    </footer>
  );
}
