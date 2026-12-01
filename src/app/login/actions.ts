"use server";

import { redirect } from "next/navigation";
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
