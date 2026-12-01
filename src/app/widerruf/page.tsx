import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { WITHDRAWAL_FORM, WITHDRAWAL_NOTICE } from "@/lib/legal-text";

export const metadata = { title: "Widerrufsbelehrung – einladi", robots: { index: false, follow: false } };

export default function WiderrufPage() {
  return (
    <LegalPage title="Widerrufsbelehrung">
      <p>Verbraucherinnen und Verbrauchern steht folgendes Widerrufsrecht zu.</p>
      <p>
        <Link href="/vertrag-widerrufen">Hier könnt ihr euren Vertrag direkt online widerrufen.</Link>
      </p>
      {WITHDRAWAL_NOTICE.map((block) => (
        <section key={block.heading}>
          <h2>{block.heading}</h2>
          {block.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
      ))}
      <h2>Muster-Widerrufsformular</h2>
      {WITHDRAWAL_FORM.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </LegalPage>
  );
}
