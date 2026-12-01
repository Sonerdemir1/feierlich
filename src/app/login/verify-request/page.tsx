import { redirect } from "next/navigation";

// Auth.js leitet nach dem Mailversand hierher — wir zeigen stattdessen
// direkt die Code-Eingabe.
export default function VerifyRequestPage() {
  redirect("/login/code");
}
