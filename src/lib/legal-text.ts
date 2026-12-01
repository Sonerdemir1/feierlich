import { COMPANY } from "./company";

// Widerrufsbelehrung nach dem gesetzlichen Muster (Anlage 1 zu Art. 246a
// EGBGB, Fassung ab 19.06.2026) fuer Dienstleistungen. Wortlaut nicht frei
// umformulieren. Wird auf /widerruf und in der Kaufbestaetigung genutzt.
export const WITHDRAWAL_URL = `${COMPANY.site}/vertrag-widerrufen`;

export const WITHDRAWAL_NOTICE: { heading: string; paragraphs: string[] }[] = [
  {
    heading: "Widerrufsrecht",
    paragraphs: [
      "Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen.",
      "Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsabschlusses.",
      `Um Ihr Widerrufsrecht auszuüben, müssen Sie uns (${COMPANY.name}, ${COMPANY.street}, ${COMPANY.city}, Telefon: ${COMPANY.phone}, E-Mail: ${COMPANY.email}) mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder eine E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist.`,
      `Sie können Ihr Widerrufsrecht auch online unter ${WITHDRAWAL_URL} ausüben. Wenn Sie diese Online-Funktion nutzen, übermitteln wir Ihnen auf einem dauerhaften Datenträger (z. B. durch eine E-Mail) unverzüglich eine Eingangsbestätigung mit Informationen zum Inhalt der Widerrufserklärung sowie dem Datum und der Uhrzeit ihres Eingangs.`,
      "Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.",
    ],
  },
  {
    heading: "Folgen des Widerrufs",
    paragraphs: [
      "Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.",
      "Haben Sie verlangt, dass die Dienstleistungen während der Widerrufsfrist beginnen sollen, so haben Sie uns einen angemessenen Betrag zu zahlen, der dem Anteil der bis zu dem Zeitpunkt, zu dem Sie uns von der Ausübung des Widerrufsrechts hinsichtlich dieses Vertrags unterrichten, bereits erbrachten Dienstleistungen im Vergleich zum Gesamtumfang der im Vertrag vorgesehenen Dienstleistungen entspricht.",
    ],
  },
  {
    heading: "Vorzeitiges Erlöschen und Ausnahmen",
    paragraphs: [
      "Bei Dienstleistungen erlischt das Widerrufsrecht, wenn wir die Leistung vollständig erbracht haben, nachdem Sie dem Beginn vor Ablauf der Frist ausdrücklich zugestimmt und Ihre Kenntnis vom Erlöschen bestätigt haben. Bei digitalen Inhalten (z. B. ein Download) erlischt es unter denselben Voraussetzungen bereits mit Beginn der Bereitstellung.",
      "Für Waren, die nach Ihren Vorgaben angefertigt werden (z. B. bedruckte Karten und QR-Aufsteller mit euren Namen), besteht kein Widerrufsrecht (§ 312g Abs. 2 Nr. 1 BGB).",
    ],
  },
];

export const WITHDRAWAL_FORM = [
  "(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)",
  `An ${COMPANY.name}, ${COMPANY.street}, ${COMPANY.city}, E-Mail: ${COMPANY.email}`,
  "Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)",
  "Bestellt am (*)/erhalten am (*)",
  "Name des/der Verbraucher(s)",
  "Anschrift des/der Verbraucher(s)",
  "Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)",
  "Datum",
  "(*) Unzutreffendes streichen.",
];

export const CHECKOUT_CONSENT_TEXT =
  "Ich verlange ausdrücklich, dass einladi schon vor Ablauf der Widerrufsfrist mit der Leistung beginnt. Mir ist bekannt, dass mein Widerrufsrecht erlischt, sobald die Leistung vollständig erbracht ist (bei Downloads: mit Beginn der Bereitstellung), und dass ich bei einem früheren Widerruf den bereits erbrachten Anteil bezahle.";
