import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Nodemailer from "next-auth/providers/nodemailer";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { Prisma } from "@/generated/prisma/client";
import { ipFrom, rateLimited, HOUR } from "@/lib/rate-limit";
import { createLoginCode } from "@/lib/login-code";

// PrismaAdapter loescht beim Einloggen die alte Session, die zum Browser-
// Cookie gehoert (Session-Rotation). Existiert diese DB-Zeile nicht mehr
// (z.B. weil sie schon abgelaufen/aufgeraeumt wurde, aber der Cookie noch
// im Browser lag), wirft Prisma "P2025 record not found" und der komplette
// Login schlaegt mit einer Fehlermeldung fehl — obwohl aus Nutzersicht
// gar nichts falsch gemacht wurde ("beim zweiten Mal funktioniert es
// nicht"). deleteSession/deleteUser hier idempotent gemacht: eine bereits
// fehlende Zeile ist kein Fehler, das Ziel (Zeile weg) ist ja erreicht.
function tolerantAdapter(adapter: ReturnType<typeof PrismaAdapter>): typeof adapter {
  const originalDeleteSession = adapter.deleteSession?.bind(adapter);
  if (originalDeleteSession) {
    adapter.deleteSession = (async (sessionToken: string) => {
      try {
        return await originalDeleteSession(sessionToken);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
          return undefined;
        }
        throw error;
      }
    }) as typeof adapter.deleteSession;
  }
  return adapter;
}

const emailProvider = Nodemailer({
  // Required by the provider's validation even though it's unused —
  // sendVerificationRequest below never touches the SMTP transport.
  server: "smtp://localhost:1025",
  from: process.env.EMAIL_FROM ?? "no-reply@einladi.local",
  async sendVerificationRequest({ identifier, url, request }) {
    // Verhindert, dass jemand fremde Postfaecher mit Anmelde-Links flutet.
    if (
      rateLimited(`magic-mail:${identifier.toLowerCase()}`, 5, HOUR) ||
      rateLimited(`magic-ip:${ipFrom(request.headers)}`, 20, HOUR)
    ) {
      throw new Error("Zu viele Anmelde-Links angefordert.");
    }
    // Gleiche Mail, zwei Wege: Code zum Eintippen (z. B. am Laptop, wenn die
    // Mail auf dem Handy liegt) oder Link zum Antippen auf demselben Gerät.
    const code = await createLoginCode(identifier);
    await sendEmail({
      to: identifier,
      subject: `Dein Anmeldecode für einladi: ${code}`,
      html: `<div style="font-family:Arial,sans-serif;max-width:480px;color:#1a1410">
<p style="font-size:16px">Dein Anmeldecode:</p>
<p style="font-size:34px;font-weight:700;letter-spacing:8px;margin:8px 0 4px">${code}</p>
<p style="font-size:14px;color:#555">Gib diesen Code auf der Anmeldeseite ein — zum Beispiel am Laptop. Er ist 15 Minuten gültig.</p>
<hr style="border:none;border-top:1px solid #ddd;margin:24px 0">
<p style="font-size:14px">Oder du meldest dich direkt auf <strong>diesem Gerät</strong> an:</p>
<p><a href="${url}" style="display:inline-block;background:#6e1f33;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-size:15px">Jetzt anmelden</a></p>
<p style="font-size:12px;color:#777">Der Link ist 24 Stunden gültig und nur einmal verwendbar. Wenn du das nicht angefordert hast, ignoriere diese E-Mail — niemand kann sich ohne den Code oder Link anmelden. Gib den Code niemals an andere weiter.</p>
</div>`,
    });
  },
});

// Kein Credentials-Provider hier: Auth.js erzwingt fuer "credentials"-Typ
// Provider technisch IMMER eine JWT-Session (siehe @auth/core/lib/actions/
// callback), unabhaengig von der hier global gesetzten "database"-Strategie
// — auth() liest bei "database" aber ausschliesslich per Adapter aus der
// Session-Tabelle, das JWT-Cookie eines Credentials-Logins waere fuer den
// Rest der App unsichtbar (eingehend getestet: Login "gelingt", direkt
// danach ist man trotzdem ausgeloggt). Der Passwort-Login (siehe
// /login/actions.ts) legt deshalb bewusst manuell eine echte Session-Zeile
// per Adapter an, statt ueber signIn("credentials", ...) zu gehen — bleibt
// dadurch fuer den Rest der App ununterscheidbar vom Anmelde-Link.
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: tolerantAdapter(PrismaAdapter(prisma)),
  // Ohne dies lehnt Auth.js in production ausserhalb von Vercel/Cloudflare
  // Pages Requests als "untrusted host" ab (es kennt Railway/Render/Fly
  // nicht automatisch). Unbedenklich hier: die App laeuft nur unter der
  // eigenen Domain, kein Multi-Tenant-Host-Szenario.
  trustHost: true,
  providers: [emailProvider],
  // 60 statt der Auth.js-Standard-30-Tage: Kunden bearbeiten ihre
  // Einladung ueber Wochen/Monate hinweg immer wieder — jedes Mal per
  // E-Mail-Link neu anmelden zu muessen ("muss einfacher sein"), ist bei
  // einem Hochzeits-/Feier-Tool unnoetige Reibung, kein Sicherheitsrisiko
  // wie bei sensibleren Anwendungen. Siehe auch SESSION_MAX_AGE_SECONDS in
  // src/lib/db-session.ts — muss mit diesem Wert uebereinstimmen.
  session: { strategy: "database", maxAge: 60 * 24 * 60 * 60 },
  pages: {
    signIn: "/login",
    verifyRequest: "/login/verify-request",
    // Ohne eigene Fehlerseite landet ein bereits benutzter/abgelaufener
    // Anmelde-Link auf Auth.js' eingebauter, unbrandeter Standardseite —
    // fuer Kunden verwirrend ("es kommt eine Fehlermeldung").
    error: "/login/error",
  },
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
        session.user.role = (user as { role?: string }).role ?? "CUSTOMER";
      }
      return session;
    },
  },
});
