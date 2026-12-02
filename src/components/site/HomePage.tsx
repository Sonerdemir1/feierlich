import Link from "next/link";
import { LookCards } from "@/components/einladung/LookCards";
import { homepageCopy } from "@/lib/translations/homepage";
import type { Locale } from "@/lib/i18n";
import { SiteFooter, SiteHeader } from "./SiteChrome";
import { FilmStory } from "./FilmStory";
import { Carousel, FlipIn, Marquee } from "./GalleryStage";
import motionStyles from "./gallery.module.css";
import { HeroPhone } from "./HeroPhone";
import styles from "./site.module.css";

export type HomePageProps = {
  packages: HomePackage[];
  photoVideoAddOn: { name: string; priceCents: number } | null;
  locale: Locale;
};

export type HomePackage = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  slug: string;
  highlight: boolean;
  features: string[];
};

const eur = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

// Texte, die es in translations/homepage.ts noch nicht gibt.
const EXTRA = {
  de: {
    badge: "Für Düğün, Kına und Hochzeit",
    trust: ["Kein Abo", "Gäste brauchen keine App"],
    once: "einmalig",
    hero: { title: "Hundert Blickwinkel.", accent: "Ein gemeinsames Album.", sub: "Eure Gäste laden Fotos und Videos direkt im Browser hoch. Ohne App.", cta: "Fotos & Videos sammeln" },
    phoneHero: { badge: "Für Düğün, Kına und Hochzeit", title: "Eure Einladung.", accent: "Öffnet sich wie ein echter Umschlag.", sub: "Tippt rechts auf den Umschlag und probiert es selbst aus. Genau so erleben es eure Gäste, direkt auf dem Handy und ohne App.", cta: "Einladung erstellen", photos: "Nur Fotos sammeln", tap: "Tippt auf den Umschlag", replay: "Nochmal ansehen", look: "Look wählen", frame: "Beispiel einer fertigen Einladung" },
    example: "So sieht eure Seite aus",
    showcase: { title: "Das bekommen", accent: "eure Gäste.", text: "Eine eigene Seite mit eurem Foto, Countdown, Ort, Ablauf, Zusagen und Fotos. Wählt einen Look und seht ihn euch an.", envelope: "Mit Umschlag ansehen", create: "Diese Seite erstellen", frame: "Beispiel einer fertigen Einladung" },
    faqTitle: "Häufige Fragen",
    faq: [
      ["Brauchen unsere Gäste eine App?", "Nein. Sie scannen den QR-Code oder öffnen euren Link und laden direkt im Browser hoch."],
      ["Wann bezahlen wir?", "Erstellen und Vorschau sind kostenlos. Bezahlt wird einmal, bevor ihr veröffentlicht. Es gibt kein Abo."],
      ["Können wir nur Fotos sammeln, ohne Einladung?", "Ja. Die Foto- & Video-Sammlung ist einzeln buchbar, mit Gästebuch."],
      ["Wer sieht die Fotos?", "Neue Uploads prüft ihr zuerst. Eure Seite teilt ihr per Link oder QR-Code, sie wird nicht in Suchmaschinen gelistet."],
      ["Welche Dateien gehen?", "Fotos als JPG, PNG, WEBP oder GIF bis 8 MB, Videos als MP4, MOV oder WEBM bis 100 MB."],
    ],
    contactLine: "Noch eine Frage? Schreibt uns",
    film: {
      title: "Eure Einladung.",
      accent: "Ein Moment wie im Kino.",
      hint: "Scrollt zum Öffnen",
      secondTitle: "Alle Fotos.",
      secondAccent: "Von allen Gästen.",
      sub: "Eure Gäste scannen den QR-Code und laden Fotos und Videos direkt im Browser hoch. Ohne App.",
      cta: "Fotos & Videos sammeln",
    },
    howTitle: ["Ihr feiert.", "Die Bilder kommen von selbst."],
    steps: [
      ["Karte aufstellen", "Ihr druckt eure QR-Karte und stellt sie auf die Tische."],
      ["Gäste laden hoch", "Scannen, Foto oder Video wählen, senden. Direkt im Browser."],
      ["Album genießen", "Ihr prüft die Bilder und entscheidet, was sichtbar wird."],
    ],
    choose: "Was ist enthalten?",
    start: "Mit diesem Paket starten",
    features: "Funktionen anzeigen",
    compare: "Alle Pakete im Vergleich",
    closing: ["Bereit für", "euren großen Tag?"],
    closingText: "Umschlag mit Siegel, euer Foto und alle Infos auf eurer eigenen Seite.",
    closingCta: "Einladung erstellen",
  },
  tr: {
    badge: "Düğün, Kına ve Nikâh için",
    trust: ["Abonelik yok", "Misafirlerin uygulamaya ihtiyacı yok"],
    once: "tek seferlik",
    hero: { title: "Yüzlerce bakış açısı.", accent: "Tek ortak albüm.", sub: "Misafirleriniz fotoğraf ve videoları doğrudan tarayıcıdan yükler. Uygulama gerekmez.", cta: "Fotoğraf ve video topla" },
    phoneHero: { badge: "Düğün, Kına ve Nikâh için", title: "Davetiyeniz.", accent: "Gerçek bir zarf gibi açılır.", sub: "Sağdaki zarfa dokunun ve kendiniz deneyin. Misafirleriniz de tam olarak böyle görür, doğrudan telefonda ve uygulamasız.", cta: "Davetiye oluştur", photos: "Sadece fotoğraf topla", tap: "Zarfa dokunun", replay: "Tekrar izle", look: "Görünüm seç", frame: "Hazır davetiye örneği" },
    example: "Sayfanız nasıl görünecek",
    showcase: { title: "Misafirleriniz", accent: "bunu görecek.", text: "Fotoğrafınız, geri sayım, konum, program, katılım bildirimi ve fotoğraflarla size özel bir sayfa. Bir görünüm seçin.", envelope: "Zarfla birlikte izle", create: "Bu sayfayı oluştur", frame: "Hazır davetiye örneği" },
    faqTitle: "Sık sorulan sorular",
    faq: [
      ["Misafirlerin uygulamaya ihtiyacı var mı?", "Hayır. QR kodu okutur veya bağlantınızı açar ve doğrudan tarayıcıdan yüklerler."],
      ["Ne zaman ödeme yapıyoruz?", "Oluşturma ve önizleme ücretsizdir. Yayınlamadan önce bir kez ödenir. Abonelik yoktur."],
      ["Davetiye olmadan sadece fotoğraf toplayabilir miyiz?", "Evet. Fotoğraf ve video toplama, anı defteriyle birlikte ayrıca alınabilir."],
      ["Fotoğrafları kim görür?", "Yeni yüklemeleri önce siz incelersiniz. Sayfanızı bağlantı veya QR kod ile paylaşırsınız, arama motorlarında listelenmez."],
      ["Hangi dosyalar olur?", "8 MB'a kadar JPG, PNG, WEBP veya GIF fotoğraflar; 100 MB'a kadar MP4, MOV veya WEBM videolar."],
    ],
    contactLine: "Başka sorunuz mu var? Bize yazın",
    film: {
      title: "Davetiyeniz.",
      accent: "Sinema gibi bir an.",
      hint: "Açmak için kaydırın",
      secondTitle: "Tüm fotoğraflar.",
      secondAccent: "Tüm misafirlerden.",
      sub: "Misafirleriniz QR kodu okutup fotoğraf ve videoları doğrudan tarayıcıdan yükler. Uygulama gerekmez.",
      cta: "Fotoğraf ve video topla",
    },
    howTitle: ["Siz eğlenin.", "Fotoğraflar kendiliğinden gelsin."],
    steps: [
      ["Kartı yerleştirin", "QR kartınızı yazdırıp masalara koyun."],
      ["Misafirler yüklesin", "Okutup fotoğraf veya video seçsinler. Doğrudan tarayıcıdan."],
      ["Albümün keyfini çıkarın", "Fotoğrafları inceleyip neyin görüneceğine siz karar verin."],
    ],
    choose: "Neler dahil?",
    start: "Bu paketle başla",
    features: "Özellikleri göster",
    compare: "Tüm paketleri karşılaştır",
    closing: ["Büyük gününüze", "hazır mısınız?"],
    closingText: "Mühürlü zarf, fotoğrafınız ve tüm bilgiler size özel sayfada.",
    closingCta: "Davetiye oluştur",
  },
} as const;

export function HomePage({ packages, photoVideoAddOn, locale }: HomePageProps) {
  const t = homepageCopy[locale];
  const x = EXTRA[locale];
  const trustLine = [photoVideoAddOn ? `${eur.format(photoVideoAddOn.priceCents / 100)} ${x.once}` : null, ...x.trust].filter(Boolean).join(" · ");

  return (
    <div className={styles.page}>
      <SiteHeader locale={locale} />
      <HeroPhone copy={x.phoneHero} trust={trustLine} locale={locale} />
      <Carousel {...x.hero} />
      <Marquee />
      <FilmStory copy={x.film} />

      <section className={motionStyles.band}>
        <h2 className={motionStyles.heading}>
          {x.howTitle[0]}
          <em>{x.howTitle[1]}</em>
        </h2>
        <div className={motionStyles.cards}>
          {x.steps.map(([title, text], i) => (
            <FlipIn key={title} index={i}>
              <div className={motionStyles.step}>
                <span>{i + 1}</span>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </FlipIn>
          ))}
        </div>
      </section>

      <section className={`${styles.band} ${styles.sand}`} id="vorlagen">
        <h2 className={styles.title}>{t.vorlagen.heading}</h2>
        <p className={styles.lead}>{t.vorlagen.desc}</p>
        <LookCards locale={locale} />
      </section>

      <Pricing packages={packages} photoVideoAddOn={photoVideoAddOn} locale={locale} />

      <section className={styles.band} id="fragen">
        <h2 className={styles.title}>{x.faqTitle}</h2>
        <div className={styles.faq}>
          {x.faq.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
        <Link href="/kontakt" className={styles.more}>
          {x.contactLine} →
        </Link>
      </section>

      <Closing locale={locale} />

      <SiteFooter locale={locale} tagline={t.footer.tagline} />
    </div>
  );
}

function Pricing({ packages, photoVideoAddOn, locale }: HomePageProps) {
  const t = homepageCopy[locale];
  const x = EXTRA[locale];
  return (
    <section className={`${styles.band} ${styles.sand}`} id="preise">
      <span className={styles.eyebrow}>{t.pricing.eyebrow}</span>
      <h2 className={styles.title}>{t.pricing.heading}</h2>
      {photoVideoAddOn && (
        <div className={`${styles.price} ${styles.priceMain}`}>
          <strong>{photoVideoAddOn.name}</strong>
          <span className={styles.amount}>{eur.format(photoVideoAddOn.priceCents / 100)}</span>
          <p>{t.pricing.addOnTag}</p>
          <ul>
            {t.pricing.addOnFeatures.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          <Link href="/erstellen?ziel=fotos" className={styles.cta}>
            {t.hero.ctaPrimary}
          </Link>
        </div>
      )}
      <h3 className={styles.subtitle}>{t.pricing.heading2}</h3>
      <div className={styles.prices}>
        {packages.map((pkg) => (
          <div className={`${styles.price}${pkg.highlight ? ` ${styles.highlight}` : ""}`} key={pkg.id}>
            {pkg.highlight && <span className={styles.badge}>{t.pricing.popularBadge}</span>}
            <strong>{pkg.name}</strong>
            <span className={styles.amount}>{eur.format(pkg.priceCents / 100)}</span>
            {pkg.description && <p>{pkg.description}</p>}
            <details>
              <summary>
                {x.features} ({pkg.features.length})
              </summary>
              <ul>
                {pkg.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </details>
            <Link href={`/erstellen?paket=${pkg.slug}`} className={styles.ghost}>
              {x.start}
            </Link>
            <Link href={`/preise/${pkg.slug}`} className={styles.more}>
              {x.choose} →
            </Link>
          </div>
        ))}
      </div>
      <Link href="/preise/vergleich" className={styles.more}>
        {x.compare} →
      </Link>
      <ul className={styles.facts}>
        {t.trust.items.map((item) => (
          <li key={item.label}>
            <strong>{item.label}</strong>
            <span>{item.desc}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Closing({ locale }: { locale: Locale }) {
  const x = EXTRA[locale];
  return (
    <section className={styles.closing}>
      <h2 className={styles.title}>
        {x.closing[0]}
        <em>{x.closing[1]}</em>
      </h2>
      <p>{x.closingText}</p>
      <Link href="/erstellen">{x.closingCta} →</Link>
    </section>
  );
}
