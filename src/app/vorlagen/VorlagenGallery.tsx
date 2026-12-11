import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { LookCards } from "@/components/einladung/LookCards";
import styles from "@/components/site/site.module.css";

// Statt des Katalogs einzelner Karten waehlt das Paar einen Look
// und bekommt damit eine eigene Seite. Die alten Vorlagen bleiben in der
// Datenbank und unter /gestalten/[id] erreichbar, werden aber nicht mehr
// angeboten. Aufbau wie der Looks-Abschnitt der Startseite (Auswahl + Handy).
export function VorlagenGallery() {
  return (
    <div className={styles.page}>
      <SiteHeader back={{ href: "/", label: "Zur Startseite" }} />
      <section className={styles.band}>
        <span className={styles.eyebrow}>Eure Einladung</span>
        <h1 className={styles.title}>
          Wählt euren Look
          <em>und probiert ihn gleich aus.</em>
        </h1>
        <p className={styles.lead}>
          Umschlag antippen, Siegel brechen, Einladung lesen. Genau so erleben es eure Gäste. Danach ladet ihr euer Foto
          hoch und tragt eure Daten ein.
        </p>
        <LookCards />
      </section>
      <SiteFooter />
    </div>
  );
}
