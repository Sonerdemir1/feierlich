import Link from "next/link";
import { CHECKOUT_CONSENT_TEXT } from "@/lib/legal-text";
import styles from "./legal.module.css";

// Pflicht vor jedem Kauf einer digitalen Leistung — die Server-Aktion prueft
// das Haekchen zusaetzlich (Feld "withdrawalConsent").
export function CheckoutConsent() {
  return (
    <label className={styles.consent}>
      <input type="checkbox" name="withdrawalConsent" required />
      <span>
        Es gelten unsere <Link href="/agb" target="_blank">AGB</Link> und die{" "}
        <Link href="/widerruf" target="_blank">Widerrufsbelehrung</Link>. {CHECKOUT_CONSENT_TEXT}
      </span>
    </label>
  );
}
