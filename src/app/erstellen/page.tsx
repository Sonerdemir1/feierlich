import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { LOOKS, lookKeyFrom, type LookKey } from "@/lib/looks";
import { Builder } from "./Builder";

export const metadata: Metadata = { title: "Einladung erstellen – einladi" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: PageProps<"/erstellen">) {
  const sp = await searchParams;
  const session = await auth();
  const names = Object.values(LOOKS).map((l) => l.templateName);
  const templates = await prisma.template.findMany({ where: { name: { in: names } }, select: { id: true, name: true } });
  const fallback = templates[0] ?? (await prisma.template.findFirst({ select: { id: true, name: true } }));
  if (!fallback) notFound();
  const templateIds = Object.fromEntries(
    (Object.keys(LOOKS) as LookKey[]).map((key) => [key, templates.find((t) => t.name === LOOKS[key].templateName)?.id ?? fallback.id]),
  ) as Record<LookKey, string>;

  return (
    <Builder
      initialLook={lookKeyFrom(sp.look) ?? "bordeaux"}
      photosOnly={sp.ziel === "fotos"}
      paket={typeof sp.paket === "string" && /^[a-z-]{1,30}$/.test(sp.paket) ? sp.paket : undefined}
      templateIds={templateIds}
      loggedIn={Boolean(session?.user)}
    />
  );
}
