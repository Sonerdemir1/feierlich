import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import styles from "./legal.module.css";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader back={{ href: "/", label: "Zur Startseite" }} />
      <main className={styles.page}>
        <article className={styles.text}>
          <h1>{title}</h1>
          {children}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
