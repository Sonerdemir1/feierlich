import { prisma } from "@/lib/prisma";
import { packageSlug } from "@/lib/packages";
import { getLocale } from "@/lib/i18n";
import { HomePage } from "@/components/site/HomePage";

// Ohne dies versucht `next build`, diese Seite bei jedem Deploy statisch
// vorzurendern und braucht dafuer eine live erreichbare Datenbank zur
// Build-Zeit — auf Railway (Build-Schritt vor dem Start des
// Postgres-Containers) schlaegt das sonst fehl.
export const dynamic = "force-dynamic";

export default async function Home() {
  const [packages, modules, photoVideoAddOn, locale] = await Promise.all([
    prisma.package.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.module.findMany(),
    prisma.addOn.findUnique({ where: { key: "photo-video-collection" } }),
    getLocale(),
  ]);
  const moduleNameByKey = new Map(modules.map((m) => [m.key, m.name]));

  const packagesForClient = packages.map((pkg) => ({
    id: pkg.id,
    name: pkg.name,
    description: pkg.description,
    priceCents: pkg.priceCents,
    slug: packageSlug(pkg.key),
    highlight: pkg.key === "PREMIUM_PLUS",
    features: (JSON.parse(pkg.features || "[]") as string[]).map((key) => moduleNameByKey.get(key) ?? key),
  }));

  return (
    <HomePage
      packages={packagesForClient}
      photoVideoAddOn={photoVideoAddOn ? { name: photoVideoAddOn.name, priceCents: photoVideoAddOn.priceCents } : null}
      locale={locale}
    />
  );
}
