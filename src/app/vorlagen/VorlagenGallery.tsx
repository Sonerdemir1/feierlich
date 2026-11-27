import Link from "next/link";
import { LookCards } from "@/components/einladung/LookCards";
import "@/components/marketing/zera/zera.css";

// Statt des Katalogs einzelner Karten waehlt das Paar einen von drei Looks
// und bekommt damit eine eigene Seite. Die alten Vorlagen bleiben in der
// Datenbank und unter /gestalten/[id] erreichbar, werden aber nicht mehr
// angeboten.
export function VorlagenGallery() {
  return (
    <div className="zc-page">
      <header className="zc-nav">
        <Link href="/" className="zc-nav-logo">
          einladi
        </Link>
        <nav className="zc-nav-links">
          <Link href="/#kapitel-02">Fotos &amp; Gästebuch</Link>
          <Link href="/vorlagen">Looks</Link>
          <Link href="/#preise">Preise</Link>
          <Link href="/dashboard">Anmelden</Link>
        </nav>
        <div className="zc-nav-right">
          <Link href="/dashboard" className="zc-btn zc-btn-primary">
            Fotos &amp; Videos sammeln
          </Link>
        </div>
      </header>

      <div className="zc-full" style={{ paddingTop: "clamp(40px, 6vw, 72px)", paddingBottom: 72 }}>
        <div className="zc-centered-head">
          <span className="zc-eyebrow">Eure Einladung</span>
          <h1 className="zc-heading">WÄHLT EUREN LOOK</h1>
          <p className="zc-sub" style={{ margin: "0 auto" }}>
            Umschlag mit Siegel, euer Foto und alle Infos auf eurer eigenen Seite.
          </p>
        </div>
        <LookCards />
      </div>

      <footer className="zc-footer">
        <div>
          <p className="zc-footer-tagline">Digitale Einladungen und Event-Webseiten für Hochzeiten, Geburtstage, Familienfeiern und Business-Events.</p>
        </div>
        <nav className="zc-footer-links">
          <Link href="/kontakt">Kontakt</Link>
          <Link href="/impressum">Impressum</Link>
          <Link href="/datenschutz">Datenschutz</Link>
        </nav>
      </footer>
    </div>
  );
}
