import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { COMPANY } from "@/lib/company";
import { WithdrawalForm } from "./WithdrawalForm";

export const metadata = { title: "Vertrag widerrufen – einladi", robots: { index: false, follow: false } };

export default function VertragWiderrufenPage() {
  return (
    <LegalPage title="Vertrag widerrufen">
      <p>
        Hier könnt ihr einen Kauf bei einladi widerrufen. Ihr braucht kein Konto und müsst keinen Grund nennen. Die
        Bedingungen stehen in der <Link href="/widerruf">Widerrufsbelehrung</Link>.
      </p>
      <WithdrawalForm email={COMPANY.email} />
    </LegalPage>
  );
}
