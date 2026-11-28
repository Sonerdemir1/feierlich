import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { EventList } from "@/components/dashboard/EventList";
import { ApplyPendingDraft } from "@/components/dashboard/ApplyPendingDraft";

export default async function DashboardPage() {
  const session = await auth();
  // Normalerweise schon durch das Layout abgefangen (redirect bei fehlender
  // Session) — trotzdem hier zusaetzlich abgesichert, statt sich per
  // session!.user auf die Nicht-Null-Behauptung zu verlassen (fuehrte zu
  // einem echten Absturz: "Cannot read properties of null").
  if (!session?.user) redirect("/login");

  const events = await prisma.event.findMany({
    where: { ownerId: session.user.id },
    include: { eventType: true, template: true, coverImage: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <ApplyPendingDraft />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32 }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 30, color: "var(--ink)" }}>
          Meine Events
        </h1>
        <Link href="/dashboard/events/new" className="btn btn-primary">
          + Neues Event
        </Link>
      </div>

      {events.length === 0 ? (
        <div
          style={{
            border: "1px dashed var(--line)",
            padding: "48px 32px",
            textAlign: "center",
            color: "var(--ink-soft)",
          }}
        >
          <p style={{ fontSize: 14, marginBottom: 18 }}>Du hast noch kein Event erstellt.</p>
          <Link href="/dashboard/events/new" className="btn btn-primary">
            Erstes Event anlegen
          </Link>
        </div>
      ) : (
        <EventList
          events={events.map((e) => ({
            id: e.id,
            title: e.title,
            status: e.status,
            typeName: e.eventType.name,
            templateName: e.template.name,
            styleJson: e.styleJson,
            coverUrl: e.coverImage?.url ?? null,
            previewUrl: e.template.previewUrl,
            eventDate: e.eventDate,
          }))}
        />
      )}
    </div>
  );
}
