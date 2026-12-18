import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { viewerCookieName } from "@/lib/photo-access";

// Persoenlicher Foto-Link: merkt sich die Person auf diesem Geraet und leitet
// ohne Schluessel in der Adresse zur Galerie weiter.
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string; token: string }> }) {
  const { slug, token } = await params;
  const event = await prisma.event.findUnique({ where: { slug }, select: { id: true } });
  const viewer =
    event && /^[A-Za-z0-9_-]{20,64}$/.test(token)
      ? await prisma.photoViewer.findFirst({ where: { eventId: event.id, token }, select: { id: true } })
      : null;

  // Relative Adresse: hinter dem Proxy kennt die Anfrage nur den internen Host.
  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: `/e/${encodeURIComponent(slug)}${viewer ? "#galerie" : ""}`, "Referrer-Policy": "no-referrer", "Cache-Control": "no-store" },
  });
  if (event && viewer) {
    await prisma.photoViewer.update({ where: { id: viewer.id }, data: { lastSeenAt: new Date() } });
    response.cookies.set(viewerCookieName(event.id), token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}
