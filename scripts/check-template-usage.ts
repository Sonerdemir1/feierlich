import "dotenv/config";
import { prisma } from "@/lib/prisma";

async function main() {
  const templates = await prisma.template.findMany({
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      category: true,
      status: true,
      layoutKey: true,
      _count: { select: { events: true } },
    },
  });

  for (const t of templates) {
    console.log(
      `${t.status.padEnd(8)} ${t.category.padEnd(20)} ${t.name.padEnd(20)} slug=${t.slug.padEnd(25)} layoutKey=${t.layoutKey.padEnd(20)} events=${t._count.events}`,
    );
  }

  const totalEventsOnTemplates = templates.reduce((sum, t) => sum + t._count.events, 0);
  console.log(`\nTotal templates: ${templates.length}, total events referencing any template: ${totalEventsOnTemplates}`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
