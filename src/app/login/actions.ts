"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { cookies } from "next/headers";
import { signIn } from "@/auth";
import { consumeLoginCode, clearLoginCodes } from "@/lib/login-code";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { createDatabaseSession } from "@/lib/db-session";
import { clientIp, rateLimited, MINUTE } from "@/lib/rate-limit";

// Bewusst kein signIn("credentials", ...) — siehe Kommentar in src/auth.ts.
export async function loginWithPassword(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) redirect("/login/error?error=CredentialsSignin");

  // Gegen Passwort-Raten: Grenze je Anschluss und je Konto.
  const ip = await clientIp();
  if (rateLimited(`login-ip:${ip}`, 20, 15 * MINUTE) || rateLimited(`login-mail:${email}`, 8, 15 * MINUTE)) {
    redirect("/login/error?error=RateLimit");
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.passwordHash) redirect("/login/error?error=CredentialsSignin");

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) redirect("/login/error?error=CredentialsSignin");

  await createDatabaseSession(user.id);
  redirect("/dashboard");
}

const EMAIL_COOKIE = "einladi-login-mail";

// Schritt 1: Mail mit Code + Link anfordern. Die Adresse merken wir uns nur
// kurz in einem geschützten Cookie (nicht in der Adresszeile).
export async function requestLoginEmail(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || !email.includes("@")) redirect("/login");
  try {
    await signIn("nodemailer", { email, redirect: false, redirectTo: "/dashboard" });
  } catch (error) {
    unstable_rethrow(error);
    redirect("/login/error?error=RateLimit");
  }
  const jar = await cookies();
  jar.set(EMAIL_COOKIE, email, { httpOnly: true, sameSite: "lax", path: "/login", maxAge: 15 * 60, secure: process.env.NODE_ENV === "production" });
  redirect("/login/code");
}

// Schritt 2: Code prüfen und anmelden — auf dem Gerät, auf dem der Code
// eingegeben wird (z. B. Laptop), egal wo die Mail liegt.
export async function loginWithCode(formData: FormData) {
  const jar = await cookies();
  const email = (String(formData.get("email") ?? "") || jar.get(EMAIL_COOKIE)?.value || "").trim().toLowerCase();
  const code = String(formData.get("code") ?? "");
  if (!email) redirect("/login");

  const ip = await clientIp();
  if (rateLimited(`code-ip:${ip}`, 30, 15 * MINUTE)) redirect("/login/error?error=RateLimit");
  // Höchstens 5 Fehlversuche je Adresse, danach ist der Code verbraucht.
  if (rateLimited(`code-mail:${email}`, 5, 15 * MINUTE)) {
    await clearLoginCodes(email);
    redirect("/login/error?error=RateLimit");
  }

  const ok = await consumeLoginCode(email, code);
  if (!ok) redirect("/login/code?fehler=1");

  const user = await prisma.user.upsert({
    where: { email },
    update: { emailVerified: new Date() },
    create: { email, emailVerified: new Date() },
  });
  jar.delete({ name: EMAIL_COOKIE, path: "/login" });
  await createDatabaseSession(user.id);
  redirect("/dashboard");
}
