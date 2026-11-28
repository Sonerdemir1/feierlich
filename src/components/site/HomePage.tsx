import Link from "next/link";
import { LookCards } from "@/components/einladung/LookCards";
import { homepageCopy } from "@/lib/translations/homepage";
import type { Locale } from "@/lib/i18n";
import { SiteFooter, SiteHeader } from "./SiteChrome";
import { FilmStory } from "./FilmStory";
import { Carousel, FlipIn, Marquee } from "./GalleryStage";
import motionStyles from "./gallery.module.css";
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
    hero: { title: "Hundert Blickwinkel.", accent: "Ein gemeinsames Album.", sub: "Eure Gäste laden Fotos und Videos direkt im Browser hoch. Ohne App.", cta: "Jetzt starten" },
    example: "Beispieleinladung öffnen",
    film: {
      title: "Eure Einladung.",
      accent: "Ein Moment wie im Kino.",
      hint: "Scrollt zum Öffnen",
      secondTitle: "Alle Fotos.",
      secondAccent: "Von allen Gästen.",
      sub: "Eure Gäste scannen den QR-Code und laden Fotos und Videos direkt im Browser hoch. Ohne App.",
      cta: "Jetzt starten",
    },
    howTitle: ["Ihr feiert.", "Die Bilder kommen von selbst."],
    steps: [
      ["Karte aufstellen", "Ihr druckt eure QR-Karte und stellt sie auf die Tische."],
      ["Gäste laden hoch", "Scannen, Foto oder Video wählen, senden. Direkt im Browser."],
      ["Album genießen", "Ihr prüft die Bilder und entscheidet, was sichtbar wird."],
    ],
    choose: "Paket ansehen",
    compare: "Alle Pakete im Vergleich",
    closing: ["Bereit für", "euren großen Tag?"],
    closingText: "Umschlag mit Siegel, euer Foto und alle Infos auf eurer eigenen Seite.",
    closingCta: "Einladung erstellen",
  },
  tr: {
    badge: "Düğün, Kına ve Nikâh için",
    trust: ["Abonelik yok", "Misafirlerin uygulamaya ihtiyacı yok"],
    once: "tek seferlik",
    hero: { title: "Yüzlerce bakış açısı.", accent: "Tek ortak albüm.", sub: "Misafirleriniz fotoğraf ve videoları doğrudan tarayıcıdan yükler. Uygulama gerekmez.", cta: "Hemen başla" },
    example: "Örnek davetiyeyi aç",
    film: {
      title: "Davetiyeniz.",
      accent: "Sinema gibi bir an.",
      hint: "Açmak için kaydırın",
      secondTitle: "Tüm fotoğraflar.",
      secondAccent: "Tüm misafirlerden.",
      sub: "Misafirleriniz QR kodu okutup fotoğraf ve videoları doğrudan tarayıcıdan yükler. Uygulama gerekmez.",
      cta: "Hemen başla",
    },
    howTitle: ["Siz eğlenin.", "Fotoğraflar kendiliğinden gelsin."],
    steps: [
      ["Kartı yerleştirin", "QR kartınızı yazdırıp masalara koyun."],
      ["Misafirler yüklesin", "Okutup fotoğraf veya video seçsinler. Doğrudan tarayıcıdan."],
      ["Albümün keyfini çıkarın", "Fotoğrafları inceleyip neyin görüneceğine siz karar verin."],
    ],
    choose: "Paketi incele",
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
      <Carousel badge={x.badge} {...x.hero} trust={trustLine} example={x.example} />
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
        <LookCards />
      </section>

      <Pricing packages={packages} photoVideoAddOn={photoVideoAddOn} locale={locale} />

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
          <Link href="/dashboard" className={styles.cta}>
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
              <summary>{pkg.features.length} ✓</summary>
              <ul>
                {pkg.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </details>
            <Link href={`/preise/${pkg.slug}`} className={styles.ghost}>
              {x.choose}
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
