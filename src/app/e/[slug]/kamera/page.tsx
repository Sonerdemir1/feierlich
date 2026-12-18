import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { ADDONS_FOR_FEATURES, eventHasFeature } from "@/lib/event-features";
import { getLocale } from "@/lib/i18n";
import { DisposableCamera } from "@/components/camera/DisposableCamera";

export const metadata: Metadata = { title: "Einwegkamera", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function CameraPage({ params, searchParams }: PageProps<"/e/[slug]/kamera">) {
  const { slug } = await params;
  const sp = await searchParams;
  const event = await prisma.event.findUnique({
    where: { slug },
    select: {
      title: true,
      status: true,
      ownerId: true,
      cameraEnabled: true,
      cameraShotLimit: true,
      cameraStyle: true,
      revealMode: true,
      photoAccess: true,
      order: { select: { status: true, package: { select: { features: true } } } },
      addOns: ADDONS_FOR_FEATURES,
    },
  });
  if (!event || !event.cameraEnabled || !eventHasFeature(event, "gallery")) notFound();
  if (event.status !== "PUBLISHED") {
    const session = await auth();
    if (session?.user?.id !== event.ownerId) notFound();
  }
  const table = typeof sp.tisch === "string" ? sp.tisch : undefined;
  const locale = await getLocale();
  return <DisposableCamera slug={slug} title={event.title} limit={event.cameraShotLimit} table={table} lang={locale === "tr" ? "tr" : "de"} cameraStyle={event.cameraStyle} instant={event.revealMode === "instant"} isPrivate={event.photoAccess !== "all"} />;
}
