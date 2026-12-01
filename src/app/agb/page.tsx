import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { COMPANY } from "@/lib/company";

export const metadata = { title: "AGB – einladi", robots: { index: false, follow: false } };

export default function AgbPage() {
  return (
    <LegalPage title="Allgemeine Geschäftsbedingungen">
      <p>Stand: Dezember 2026</p>

      <h2>1. Anbieter und Geltung</h2>
      <p>
        Diese Bedingungen gelten für alle Verträge über {COMPANY.brand} zwischen {COMPANY.name}, {COMPANY.street},{" "}
        {COMPANY.city}, E-Mail {COMPANY.email} (nachfolgend „wir“), und den Personen, die ein Konto anlegen oder etwas
        buchen (nachfolgend „ihr“). Weitere Angaben stehen im <Link href="/impressum">Impressum</Link>.
      </p>

      <h2>2. Leistungen</h2>
      <p>
        {COMPANY.brand} ist ein Online-Dienst für digitale Einladungs- und Eventseiten und zum Sammeln von Fotos,
        Videos und Grüßen der Gäste. Der Umfang ergibt sich aus der Beschreibung des gebuchten Pakets oder
        Zusatzpakets zum Zeitpunkt des Kaufs. Druckprodukte werden nach euren Angaben angefertigt.
      </p>

      <h2>3. Konto und Vertragsschluss</h2>
      <p>
        Gestalten und Vorschau sind kostenlos. Zum Speichern braucht ihr ein Konto. Ihr müsst volljährig sein und eure
        Zugangsdaten schützen. Der Vertrag über eine kostenpflichtige Leistung kommt zustande, wenn ihr den
        Bestellvorgang beim Zahlungsdienstleister Stripe abschließt und die Zahlung bestätigt wird. Vorher könnt ihr
        eure Eingaben jederzeit ändern oder den Vorgang abbrechen. Vertragssprache ist Deutsch. Ihr erhaltet eine
        Bestätigung per E-Mail.
      </p>

      <h2>4. Preise und Zahlung</h2>
      <p>
        Es gelten die beim Kauf angezeigten Endpreise in Euro. Jede Buchung wird einmal bezahlt, es entsteht kein
        Abonnement. Die verfügbaren Zahlungsarten werden im Bezahlvorgang angezeigt. Bei Druckprodukten sind die
        angezeigten Preise maßgeblich.
      </p>

      <h2>5. Bereitstellung und Dauer</h2>
      <p>
        Digitale Leistungen werden direkt nach Zahlungseingang freigeschaltet. Eure Eventseite und die dort
        gesammelten Inhalte bleiben mindestens zwölf Monate nach dem eingetragenen Eventdatum abrufbar. Danach dürfen
        wir sie löschen; wir kündigen das mindestens 30 Tage vorher per E-Mail an. Bitte ladet eure Fotos rechtzeitig
        herunter und bewahrt eigene Kopien auf.
      </p>

      <h2>6. Eure Inhalte</h2>
      <p>
        Ihr behaltet alle Rechte an euren Inhalten. Ihr gebt uns nur das Recht, sie zu speichern, technisch zu
        verarbeiten und auf euren Seiten anzuzeigen, soweit das für den Dienst nötig ist. Ihr dürft nur Inhalte
        hochladen, an denen ihr die nötigen Rechte habt, und müsst die Rechte abgebildeter Personen beachten.
        Rechtswidrige, beleidigende, gewaltverherrlichende oder pornografische Inhalte sind verboten. Wir dürfen solche
        Inhalte sperren oder löschen. Als Gastgeber seid ihr dafür verantwortlich, wem ihr Link und QR-Code gebt, und
        prüft die Beiträge eurer Gäste vor der Freigabe.
      </p>

      <h2>7. Verfügbarkeit</h2>
      <p>
        Wir bemühen uns um einen möglichst unterbrechungsfreien Betrieb. Wartungen, Störungen bei Dienstleistern oder
        Ereignisse außerhalb unseres Einflusses können zu kurzen Ausfällen führen. Eure gesetzlichen Rechte bleiben
        davon unberührt.
      </p>

      <h2>8. Mängel</h2>
      <p>Es gelten die gesetzlichen Mängelrechte, bei digitalen Produkten insbesondere die §§ 327 ff. BGB.</p>

      <h2>9. Haftung</h2>
      <p>
        Wir haften unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder
        Gesundheit, nach dem Produkthaftungsgesetz und im Umfang übernommener Garantien. Bei leichter Fahrlässigkeit
        haften wir nur für die Verletzung wesentlicher Vertragspflichten, also solcher, auf deren Erfüllung ihr
        vertrauen dürft, und begrenzt auf den vertragstypischen, vorhersehbaren Schaden. Im Übrigen ist die Haftung
        ausgeschlossen.
      </p>

      <h2>10. Widerruf</h2>
      <p>
        Verbraucherinnen und Verbraucher haben ein gesetzliches Widerrufsrecht. Einzelheiten stehen in der{" "}
        <Link href="/widerruf">Widerrufsbelehrung</Link>. Den Widerruf könnt ihr online unter{" "}
        <Link href="/vertrag-widerrufen">Vertrag widerrufen</Link> erklären.
      </p>

      <h2>11. Laufzeit und Beendigung</h2>
      <p>
        Euer Konto könnt ihr jederzeit löschen lassen, eine E-Mail an uns genügt. Dabei gehen eure Inhalte verloren.
        Das Recht zur außerordentlichen Kündigung bleibt unberührt.
      </p>

      <h2>12. Schlussbestimmungen</h2>
      <p>
        Es gilt deutsches Recht. Zwingende Verbraucherschutzvorschriften des Staates, in dem ihr euren gewöhnlichen
        Aufenthalt habt, bleiben unberührt. Wir sind nicht verpflichtet und nicht bereit, an Streitbeilegungsverfahren
        vor einer Verbraucherschlichtungsstelle teilzunehmen. Ist eine Bestimmung unwirksam, bleibt der Rest des
        Vertrags wirksam.
      </p>
    </LegalPage>
  );
}
