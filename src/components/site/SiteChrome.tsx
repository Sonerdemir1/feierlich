import Link from "next/link";
import { LanguageSwitcher } from "@/components/marketing/LanguageSwitcher";
import type { Locale } from "@/lib/i18n";
import { MobileMenu } from "./MobileMenu";
import styles from "./site.module.css";

const COPY = {
  de: { looks: "Looks", prices: "Preise", faq: "Fragen", menu: "Menü", home: "Startseite", login: "Anmelden", cta: "Einladung erstellen", contact: "Kontakt", imprint: "Impressum", privacy: "Datenschutz", terms: "AGB", withdrawal: "Widerrufsbelehrung", withdraw: "Vertrag widerrufen" },
  tr: { looks: "Görünümler", prices: "Fiyatlar", faq: "Sorular", menu: "Menü", home: "Ana sayfa", login: "Giriş", cta: "Davetiye oluştur", contact: "İletişim", imprint: "Künye", privacy: "Gizlilik", terms: "Genel şartlar", withdrawal: "Cayma bilgisi", withdraw: "Vertrag widerrufen" },
} as const;

// Gemeinsamer Kopf aller oeffentlichen Seiten. Sprachumschalter nur dort,
// wo die Seite wirklich uebersetzt ist (locale gesetzt).
export function SiteHeader({ locale, back }: { locale?: Locale; back?: { href: string; label: string } }) {
  const t = COPY[locale ?? "de"];
  return (
    <>
    <header className={styles.header}>
      <Link href="/" className={styles.logo}>
        <svg aria-hidden="true" width="26" height="20" viewBox="0 0 28 22" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="1" y="1" width="26" height="20" rx="2" />
          <path d="M1.5 2l12.5 9.5L26.5 2" />
        </svg>
        einladi
      </Link>
      <nav className={styles.center} aria-label="Hauptmenü">
        <Link href="/vorlagen">{t.looks}</Link>
        <Link href="/#preise">{t.prices}</Link>
        <Link href="/#fragen">{t.faq}</Link>
        <Link href="/kontakt">{t.contact}</Link>
      </nav>
      <div className={styles.right}>
        {locale && <LanguageSwitcher locale={locale} redirectTo="/" />}
        <Link href="/dashboard" className={styles.loginLink}>
          {t.login}
        </Link>
        <Link href="/erstellen" className={styles.ctaLink}>
          {t.cta}
        </Link>
        <MobileMenu
          label={t.menu}
          links={[
            { href: "/", label: t.home },
            { href: "/vorlagen", label: t.looks },
            { href: "/#preise", label: t.prices },
            { href: "/#fragen", label: t.faq },
            { href: "/kontakt", label: t.contact },
            { href: "/dashboard", label: t.login },
            { href: "/erstellen", label: t.cta, primary: true },
          ]}
        />
      </div>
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
