import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { NewEventWizard } from "@/components/dashboard/NewEventWizard";
import { aiTextConfigured } from "@/lib/ai-text";
import { LOOKS, type LookKey } from "@/lib/looks";

export default async function NewEventPage() {
  const [eventTypes, templates] = await Promise.all([
    prisma.eventType.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.template.findMany({ where: { status: "ACTIVE" }, orderBy: { sortOrder: "asc" } }),
  ]);

  // Jeder Look haengt technisch an einer bestehenden Vorlage.
  const lookTemplates = Object.fromEntries(
    (Object.keys(LOOKS) as LookKey[]).map((key) => [key, (templates.find((t) => t.name === LOOKS[key].templateName) ?? templates[0])?.id ?? ""]),
  ) as Record<LookKey, string>;

  return (
    <div>
      <Link href="/dashboard" style={{ display: "inline-block", padding: "8px 0", fontSize: 13, color: "var(--terracotta)" }}>
        ← Meine Events
      </Link>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 28, color: "var(--ink)", marginBottom: 8 }}>
        Neues Event
      </h1>
      <p style={{ fontSize: 13.5, color: "var(--ink-soft)", marginBottom: 28 }}>
        Grunddaten für den Start — Bild, Module und Veröffentlichen folgen auf der Event-Seite.
      </p>

      <NewEventWizard
        eventTypes={eventTypes.map((et) => ({ id: et.id, name: et.name, category: et.category }))}
        lookTemplates={lookTemplates}
        aiTextConfigured={aiTextConfigured}
      />
    </div>
  );
}
