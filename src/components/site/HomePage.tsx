import Link from "next/link";
import { CameraSection } from "@/components/invitation-sections/CameraSection";
import { LookCards } from "@/components/einladung/LookCards";
import { homepageCopy } from "@/lib/translations/homepage";
import type { Locale } from "@/lib/i18n";
import { SiteFooter, SiteHeader } from "./SiteChrome";
import styles from "./site.module.css";

type HomePackage = {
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
    pills: ["Ohne App", "Videos", "Gästebuch", "Ihr gebt frei"],
    example: "Beispieleinladung öffnen",
    howEyebrow: "So läuft es",
    howTitle: ["Ihr feiert.", "Die Bilder kommen von selbst."],
    steps: [
      ["Karte aufstellen", "Ihr druckt eure QR-Karte und stellt sie auf die Tische."],
      ["Gäste laden hoch", "Scannen, Foto oder Video wählen, senden. Direkt im Browser."],
      ["Album genießen", "Ihr prüft die Bilder und entscheidet, was sichtbar wird."],
    ],
    choose: "Paket ansehen",
    closing: ["Und davor", "eure Einladung."],
    closingText: "Umschlag mit Siegel, euer Foto und alle Infos auf eurer eigenen Seite.",
    closingCta: "Einladung erstellen",
  },
  tr: {
    badge: "Düğün, Kına ve Nikâh için",
    trust: ["Abonelik yok", "Misafirlerin uygulamaya ihtiyacı yok"],
    once: "tek seferlik",
    pills: ["Uygulamasız", "Videolar", "Anı defteri", "Onay sizde"],
    example: "Örnek davetiyeyi aç",
    howEyebrow: "Nasıl işliyor",
    howTitle: ["Siz eğlenin.", "Fotoğraflar kendiliğinden gelsin."],
    steps: [
      ["Kartı yerleştirin", "QR kartınızı yazdırıp masalara koyun."],
      ["Misafirler yüklesin", "Okutup fotoğraf veya video seçsinler. Doğrudan tarayıcıdan."],
      ["Albümün keyfini çıkarın", "Fotoğrafları inceleyip neyin görüneceğine siz karar verin."],
    ],
    choose: "Paketi incele",
    closing: ["Öncesinde ise", "davetiyeniz."],
    closingText: "Mühürlü zarf, fotoğrafınız ve tüm bilgiler size özel sayfada.",
    closingCta: "Davetiye oluştur",
  },
} as const;

const THUMBS = ["dancing", "selfie", "confetti"];

export function HomePage({
  packages,
  photoVideoAddOn,
  locale,
}: {
  packages: HomePackage[];
  photoVideoAddOn: { name: string; priceCents: number } | null;
  locale: Locale;
}) {
  const t = homepageCopy[locale];
  const x = EXTRA[locale];
  const trustLine = [photoVideoAddOn ? `${eur.format(photoVideoAddOn.priceCents / 100)} ${x.once}` : null, ...x.trust].filter(Boolean).join(" · ");

  return (
    <div className={styles.page}>
      <SiteHeader locale={locale} />

      <section className={styles.hero}>
        <div className={styles.heroText}>
          <span className={styles.badge}>{x.badge}</span>
          <h1 className={styles.headline}>
            {t.hero.titleLine1}
            <em>{t.hero.titleLine2}</em>
          </h1>
          <p className={styles.lead}>{t.hero.sub}</p>
          <Link href="/dashboard" className={styles.cta}>
            {t.hero.ctaPrimary} →
          </Link>
          <p className={styles.trust}>{trustLine}</p>
        </div>

        <div className={styles.stage}>
          <div className={styles.phone}>
            {/* eslint-disable-next-line @next/next/no-img-element -- statisches Werbefoto */}
            <img src="/images/marketing/toast.jpg" alt="" className={styles.phonePhoto} />
            <span className={styles.phoneName}>Elif &amp; Jonas</span>
            <span className={styles.thumbs}>
              {THUMBS.map((name) => (
                // eslint-disable-next-line @next/next/no-img-element -- statisches Werbefoto
                <img key={name} src={`/images/marketing/${name}.jpg`} alt="" />
              ))}
            </span>
          </div>
          {x.pills.map((pill, i) => (
            <span key={pill} className={`${styles.pill} ${styles[`pill${i}`]}`}>
              {pill}
            </span>
          ))}
          <Link href="/beispiel" className={styles.example}>
            ▶ {x.example}
          </Link>
        </div>
      </section>

      <CameraSection>
        <section className={`${styles.band} ${styles.sand}`}>
          <span className={styles.eyebrow}>{x.howEyebrow}</span>
          <h2 className={styles.title}>
            {x.howTitle[0]}
            <em>{x.howTitle[1]}</em>
          </h2>
          <ol className={styles.steps}>
            {x.steps.map(([title, text], i) => (
              <li key={title}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <strong>{title}</strong>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </CameraSection>

      <CameraSection>
        <section className={styles.band} id="vorlagen">
          <span className={styles.eyebrow}>{t.nav.templates}</span>
          <h2 className={styles.title}>{t.vorlagen.heading}</h2>
          <p className={styles.lead}>{t.vorlagen.desc}</p>
          <LookCards />
        </section>
      </CameraSection>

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
          {locale === "tr" ? "Tüm paketleri karşılaştır" : "Alle Pakete im Vergleich"} →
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

      <section className={styles.closing}>
        <h2 className={styles.title}>
          {x.closing[0]}
          <em>{x.closing[1]}</em>
        </h2>
        <p>{x.closingText}</p>
        <Link href="/erstellen">{x.closingCta} →</Link>
      </section>

      <SiteFooter locale={locale} tagline={t.footer.tagline} />
    </div>
  );
}
