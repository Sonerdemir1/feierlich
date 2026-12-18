import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";

// Testdaten NUR fuer die lokale Test-Datenbank (Port 5544). Bricht ab, wenn
// DATABASE_URL nicht auf den eigenen Rechner zeigt — damit dieses Skript nie
// versehentlich Testkonten in die echte Datenbank schreibt.
// Aufruf: DATABASE_URL=postgresql://<user>@localhost:5544/einladi_test npx tsx scripts/testdb-seed.ts
const host = new URL(process.env.DATABASE_URL ?? "postgresql://invalid").hostname;
if (host !== "localhost" && host !== "127.0.0.1") {
  console.error(`Abbruch: DATABASE_URL zeigt auf "${host}", nicht auf localhost.`);
  process.exit(1);
}

export const TEST_EMAIL = "test@einladi.local";
export const TEST_PASSWORD = "Lokal-Test-2026!";

async function main() {
  const passwordHash = await hashPassword(TEST_PASSWORD);
  const owner = await prisma.user.upsert({
    where: { email: TEST_EMAIL },
    update: { passwordHash },
    create: { email: TEST_EMAIL, name: "Test Paar", role: "ADMIN", passwordHash, emailVerified: new Date() },
  });
  const eventType = await prisma.eventType.findFirst({ where: { active: true } });
  const template = await prisma.template.findFirst({ where: { status: "ACTIVE" } });
  const addOn = await prisma.addOn.findUnique({ where: { key: "photo-video-collection" } });
  if (!eventType || !template || !addOn) throw new Error("Basisdaten fehlen — zuerst `npx prisma db seed` ausfuehren.");

  const date = new Date();
  date.setDate(date.getDate() + 20);
  const event = await prisma.event.upsert({
    where: { slug: "test-hochzeit" },
    update: {},
    create: {
      slug: "test-hochzeit",
      title: "Elif & Jonas",
      eventDate: date,
      eventTime: "16:00",
      locationName: "Testsaal",
      status: "PUBLISHED",
      ownerId: owner.id,
      templateId: template.id,
      eventTypeId: eventType.id,
      cameraEnabled: true,
    },
  });
  const existing = await prisma.eventAddOn.findFirst({ where: { eventId: event.id, addOnId: addOn.id } });
  if (!existing) await prisma.eventAddOn.create({ data: { eventId: event.id, addOnId: addOn.id, amountCents: 0, status: "PAID" } });
  console.log("Test-Event:", event.slug, "| Konto:", TEST_EMAIL);
}

main().finally(() => prisma.$disconnect());
