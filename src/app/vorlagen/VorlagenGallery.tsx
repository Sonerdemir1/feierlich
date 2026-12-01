import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { LookCards } from "@/components/einladung/LookCards";
import { PhoneShowcase } from "@/components/site/PhoneShowcase";
import "@/components/marketing/zera/zera.css";

// Statt des Katalogs einzelner Karten waehlt das Paar einen Look
// und bekommt damit eine eigene Seite. Die alten Vorlagen bleiben in der
// Datenbank und unter /gestalten/[id] erreichbar, werden aber nicht mehr
// angeboten.
export function VorlagenGallery() {
  return (
    <div className="zc-page">
      <SiteHeader back={{ href: "/", label: "Zur Startseite" }} />

      <div className="zc-full" style={{ paddingTop: "clamp(40px, 6vw, 72px)", paddingBottom: 72 }}>
        <div className="zc-centered-head" style={{ paddingInline: 20 }}>
          <span className="zc-eyebrow">Eure Einladung</span>
          <h1 className="zc-heading">Wählt euren Look</h1>
          <p className="zc-sub" style={{ margin: "0 auto" }}>
            Umschlag mit Siegel, euer Foto und alle Infos auf eurer eigenen Seite.
          </p>
        </div>
        <LookCards />
      </div>
      <PhoneShowcase
        copy={{
          title: "So sieht eure Seite",
          accent: "am Ende aus.",
          text: "Wählt einen Look und seht ihn euch im Handy an. Mit eurem eigenen Foto und euren Daten.",
          envelope: "Mit Umschlag ansehen",
          create: "Diese Seite erstellen",
          frame: "Beispiel einer fertigen Einladung",
        }}
      />

      <SiteFooter />
    </div>
  );
}
