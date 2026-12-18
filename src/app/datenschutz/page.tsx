import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import Link from "next/link";

export const metadata = { title: "Datenschutzerklärung – einladi", robots: { index: false, follow: false } };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: 28 }}>
      <h2 style={{ fontSize: 13, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--ink-soft)", marginBottom: 10 }}>
        {title}
      </h2>
      <div style={{ fontSize: 14, lineHeight: 1.8, color: "var(--ink)" }}>{children}</div>
    </section>
  );
}

export default function DatenschutzPage() {
  return (
    <>
    <SiteHeader back={{ href: "/", label: "Zur Startseite" }} />
    <main style={{ background: "var(--ivory)", minHeight: "70vh", padding: "40px 24px 80px" }}>
      <div style={{ maxWidth: 680, margin: "0 auto" }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "clamp(26px, 7vw, 32px)", color: "var(--ink)", marginBottom: 8 }}>
          Datenschutzerklärung
        </h1>
        <p style={{ fontSize: 13, color: "var(--ink-faint)", marginBottom: 32 }}>Stand: Dezember 2026</p>

        <Section title="Verantwortlicher">
          <p>
            Ismail Demir
            <br />
            Hansastr. 82, 27751 Delmenhorst
            <br />
            E-Mail:{" "}
            <a href="mailto:info@sonerdemir.de" style={{ color: "var(--terracotta-dark)" }}>
              info@sonerdemir.de
            </a>
          </p>
        </Section>

        <Section title="Hosting">
          <p>
            einladi wird bei Railway betrieben (Server-Infrastruktur in der EU). Datenbank und Anwendung laufen auf
            derselben Infrastruktur. Beim Aufruf der Seiten werden automatisch technische Verbindungsdaten
            (IP-Adresse, Zeitpunkt, aufgerufene Seite) kurzzeitig in Server-Logs verarbeitet, um den Betrieb sicher
            und stabil zu halten.
          </p>
        </Section>

        <Section title="Konto & Anmeldung">
          <p>
            Die Anmeldung erfolgt per Magic Link — ihr gebt eure E-Mail-Adresse ein und erhaltet einen Anmelde-Link
            per E-Mail, ein Passwort wird nicht gespeichert. Gespeichert werden E-Mail-Adresse und ein
            Sitzungstoken, solange euer Konto besteht.
          </p>
        </Section>

        <Section title="Transaktions-E-Mails">
          <p>
            Anmelde-Links, QR-Design-Versand und Bestätigungen zu Druckaufträgen verschicken wir über den
            Dienstleister Resend. Dabei werden Empfänger-E-Mail-Adresse und Inhalt der jeweiligen E-Mail an Resend
            übermittelt.
          </p>
        </Section>

        <Section title="Zahlungen">
          <p>
            Bezahlvorgänge (Einladungs-Pakete, Zusatzpakete, Druckaufträge) laufen vollständig über Stripe.
            Kartendaten oder sonstige Zahlungsinformationen laufen ausschließlich über Stripe und werden von uns
            nicht gespeichert.
          </p>
        </Section>

        <Section title="KI-Funktionen (optional)">
          <p>
            Wenn ihr aktiv eine KI-Funktion nutzt — Text-Assistent, Gästebuch-Übersetzung, Sitzplan-Vorschlag,
            Foto-Kuration oder KI-Hochzeitsporträt — wird der dafür nötige Text bzw. das Bild zur Verarbeitung an
            OpenAI (USA) übermittelt. Beim KI-Hochzeitsporträt ist das ein von euch selbst hochgeladenes eigenes
            Foto, kein Gästefoto. Das passiert ausschließlich, wenn ihr diese Funktionen selbst auslöst, nicht
            automatisch im Hintergrund.
          </p>
          {/* TODO: von Anwalt/Datenschutzbeauftragten pruefen lassen — Entwurf,
              siehe RECHTSPRUEFUNG.md. Deckt die automatische Hintergrund-
              Moderation von Gaestefotos ab (ai-moderation.ts), die vom Absatz
              oben ("nicht automatisch im Hintergrund") nicht erfasst ist.
              KI-Anbieter/Serverstandort bewusst als Platzhalter belassen, bis
              das final benannt ist — NICHT ohne Ausfuellen deployen. Der
              Gesichtserkennungs-Absatz ist hier bewusst weggelassen (siehe
              Punkt 2 des zugehoerigen Auftrags) — die zweite Einwilligungs-
              Checkbox ist entsprechend vorerst aus dem Upload-Formular
              entfernt (biometrische Verarbeitung findet aktuell nicht statt). */}
          <p style={{ marginTop: 16 }}>
            <strong>KI-Verarbeitung von Gästefotos und -videos</strong>
            <br />
            Wenn Gäste Fotos oder Videos zur Foto-/Videogalerie eines Events hochladen, können sie beim Hochladen
            freiwillig zustimmen, dass ihr Foto/Video zusätzlich durch automatisierte KI-Systeme verarbeitet wird.
            Diese Einwilligung ist optional und hat keinen Einfluss darauf, ob das Foto/Video hochgeladen werden
            kann.
            <br />
            <br />
            Mit der „Allgemeinen KI-Verarbeitung“ dürfen hochgeladene Fotos/Videos automatisiert auf unangemessene
            Inhalte geprüft werden (Inhalts-Moderation). Rechtsgrundlage: Einwilligung, Art. 6 Abs. 1 lit. a DSGVO.
            Die Verarbeitung erfolgt durch OpenAI, mit Servern in den USA.
            <br />
            <br />
            Die Einwilligung kann jederzeit über den Widerruf-Link, der direkt nach dem Hochladen angezeigt wird,
            zurückgezogen werden.
          </p>
        </Section>

        <Section title="Hintergrund freistellen (optional)">
          <p>
            Wenn ihr beim Titelbild „Hintergrund entfernen“ nutzt, wird dieses Foto an den Dienst remove.bg
            übermittelt und dort verarbeitet. Das passiert nur, wenn ihr die Funktion selbst auslöst.
          </p>
        </Section>

        <Section title="Kontakt, Widerruf und Schutz vor Missbrauch">
          <p>
            Angaben aus dem Kontaktformular und aus der Widerrufsfunktion verwenden wir, um euer Anliegen zu
            bearbeiten (Art. 6 Abs. 1 lit. b und c DSGVO). Widerrufe bewahren wir im Rahmen der gesetzlichen
            Aufbewahrungsfristen auf. Zum Schutz vor Angriffen zählen wir Anfragen je IP-Adresse kurzzeitig im
            Arbeitsspeicher (Art. 6 Abs. 1 lit. f DSGVO); diese Zähler werden nicht dauerhaft gespeichert.
          </p>
        </Section>

        <Section title="Speicherdauer">
          <p>
            Eventseiten und die dort gesammelten Inhalte speichern wir mindestens zwölf Monate nach dem Eventdatum
            und danach, bis ihr die Löschung verlangt oder wir sie nach Ankündigung löschen. Rechnungs- und
            Zahlungsdaten bewahren wir nach den gesetzlichen Fristen auf.
          </p>
        </Section>

        <Section title="Google Maps">
          <p>
            Ist für ein Event eine Standortanzeige aktiviert, wird die Karte über die Google Maps Embed- bzw.
            Places-API eingebunden. Dabei gelten die Datenschutzbestimmungen von Google. Ohne aktivierte
            Standort-Funktion wird keine Verbindung zu Google-Diensten aufgebaut.
          </p>
        </Section>

        <Section title="Von euch bereitgestellte Event-Inhalte">
          <p>
            Fotos, Videos und Gästebuch-Nachrichten, die Gäste zu einem Event hochladen, gehören weiterhin den
            jeweiligen Gästen bzw. dem Event-Ersteller — wir erwerben daran keine eigenen Rechte. Inhalte können vor
            der Veröffentlichung vom Event-Ersteller moderiert werden und sind ausschließlich über den
            individuellen Event-Link bzw. QR-Code erreichbar, nicht öffentlich auffindbar.
          </p>
        </Section>

        <Section title="Einwegkamera">
          <p>
            Hat der Event-Ersteller die Einwegkamera eingeschaltet, könnt ihr direkt im Browser fotografieren.
            Die Kamera wird erst nach eurer Freigabe im Browser verwendet, und nur die aufgenommenen Fotos werden
            gespeichert, kein Videobild. Kamerafotos werden ohne vorherige Prüfung in die Galerie des Events
            übernommen. Wer sie ansehen darf, legt der Event-Ersteller fest: nur er selbst, ausgewählte Personen
            oder alle Gäste, je nach Einstellung sofort oder erst, wenn der Film entwickelt wird. Wird eine Person
            ausgewählt, speichern wir ihren Namen und, falls angegeben, ihre Telefonnummer oder ihren
            Instagram-Namen; öffnet sie ihren persönlichen Link, merkt sich ein Cookie diesen Zugang auf ihrem
            Gerät. Der Event-Ersteller sieht alle Fotos immer und kann sie verbergen oder löschen. Damit die Zahl der Bilder pro
            Gast gezählt werden kann, speichert euer Browser eine zufällige Kennung auf eurem Gerät
            (lokaler Speicher); sie enthält keinen Namen und wird nicht für Werbung verwendet.
          </p>
        </Section>

        <Section title="Cookies">
          <p>
            Wir setzen nur funktionale Cookies: eines für die Sprachauswahl (Deutsch/Türkisch) und eines für eure
            Anmelde-Sitzung, falls ihr ein Konto habt. Es werden keine Tracking- oder Analyse-Cookies von
            Drittanbietern eingesetzt.
          </p>
        </Section>

        <Section title="Eure Rechte">
          <p>
            Ihr habt jederzeit das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der Verarbeitung
            eurer Daten sowie ein Beschwerderecht bei einer Datenschutz-Aufsichtsbehörde. Wendet euch dazu einfach
            an die oben genannte E-Mail-Adresse.
          </p>
        </Section>

        <Link href="/" style={{ fontSize: 13, color: "var(--terracotta-dark)" }}>
          ← Zurück zur Startseite
        </Link>
      </div>
    </main>
    <SiteFooter />
    </>
  );
}
