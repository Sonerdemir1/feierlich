import Link from "next/link";
import { PhotoSharing } from "@/components/dashboard/PhotoSharing";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { moderateGalleryItem, moderateGuestbookEntry, analyzeGalleryPhotos, analyzeGuestbookEntries, suggestThankYouCard } from "./actions";
import { aiPhotoCurationConfigured } from "@/lib/ai-photo-curation";
import { aiGuestbookCurationConfigured } from "@/lib/ai-guestbook-curation";
import { aiTextConfigured } from "@/lib/ai-text";
import { AI_BUDGET_EXCEEDED_MESSAGE } from "@/lib/ai-budget-constants";
import { CATEGORY_LABEL_DE } from "@/lib/ai-moderation";
import { ADDONS_FOR_FEATURES, eventHasFeature } from "@/lib/event-features";

function LockedSection({ title, description, eventId }: { title: string; description: string; eventId: string }) {
  return (
    <div style={{ border: "1px solid var(--line)", background: "var(--ivory-2)", padding: "20px 22px", marginBottom: 24 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 10 }}>{title}</div>
      <p style={{ fontSize: 13, color: "var(--ink-soft)", marginBottom: 14 }}>{description}</p>
      <p style={{ fontSize: 12.5, color: "var(--terracotta-dark)", fontWeight: 600, marginBottom: 16 }}>
        Ab Premium Plus verfügbar — im aktuell gebuchten Paket noch nicht enthalten.
      </p>
      <Link href={`/dashboard/events/${eventId}/billing`} className="btn btn-primary" style={{ padding: "8px 16px", fontSize: 12.5 }}>
        Paket ansehen
      </Link>
    </div>
  );
}

const statusLabel: Record<string, string> = { PENDING: "Wartet auf Freigabe", APPROVED: "Freigegeben", HIDDEN: "Ausgeblendet", DELETED: "Gelöscht" };
const statusColor: Record<string, string> = { PENDING: "#B9975B", APPROVED: "#5B7A4E", HIDDEN: "#8A7F6E", DELETED: "#B2543A" };

const verdictLabel: Record<string, string> = { empfehlung: "Empfehlung", unscharf: "Unscharf", duplikat: "Duplikat", ok: "In Ordnung" };
const verdictColor: Record<string, string> = { empfehlung: "#5B7A4E", unscharf: "#B2543A", duplikat: "#8A7F6E", ok: "#B9975B" };
const verdictRank: Record<string, number> = { empfehlung: 0, ok: 1, unscharf: 2, duplikat: 3 };

const guestbookVerdictLabel: Record<string, string> = { unangemessen: "Bitte prüfen", herzlich: "Besonders herzlich", ok: "In Ordnung" };
const guestbookVerdictColor: Record<string, string> = { unangemessen: "#B2543A", herzlich: "#5B7A4E", ok: "#B9975B" };
const guestbookVerdictRank: Record<string, number> = { unangemessen: 0, herzlich: 1, ok: 2 };

function ModerationButtons({ approve, hide, del }: { approve: () => Promise<void>; hide: () => Promise<void>; del: () => Promise<void> }) {
  // Karten in diesem Grid koennen bis auf 160px schmal werden
  // (repeat(auto-fill, minmax(160px,1fr)), siehe Render-Stelle) — die drei
  // Buttons nebeneinander brauchen bei "Freigeben"/"Ausblenden"/"Löschen"
  // deutlich mehr als die dann verfuegbaren ~140px Innenbreite. Ohne
  // flexWrap waeren sie ueber den Kartenrand hinausgelaufen statt
  // umzubrechen — auf dem Handy (wo Kunden Gaeste-Fotos oft freigeben)
  // waere das kaputt ausgesehen.
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      <form action={approve}>
        <button type="submit" style={{ fontSize: 11.5, color: "#5B7A4E", background: "none", border: "1px solid #5B7A4E55", padding: "6px 10px", cursor: "pointer" }}>
          Freigeben
        </button>
      </form>
      <form action={hide}>
        <button type="submit" style={{ fontSize: 11.5, color: "#8A7F6E", background: "none", border: "1px solid var(--line)", padding: "6px 10px", cursor: "pointer" }}>
          Ausblenden
        </button>
      </form>
      <form action={del}>
        <button type="submit" style={{ fontSize: 11.5, color: "#B2543A", background: "none", border: "1px solid #B2543A55", padding: "6px 10px", cursor: "pointer" }}>
          Löschen
        </button>
      </form>
    </div>
  );
}

export default async function MemoriesPage({ params, searchParams }: PageProps<"/dashboard/events/[id]/memories">) {
  const { id } = await params;
  const sp = await searchParams;
  const session = await auth();
  const event = await prisma.event.findUnique({ where: { id }, include: { order: { include: { package: true } }, addOns: ADDONS_FOR_FEATURES } });
  if (!event || event.ownerId !== session!.user.id) notFound();

  const hasGallery = eventHasFeature(event, "gallery");
  const hasGuestbook = eventHasFeature(event, "guestbook");

  const [galleryItemsRaw, guestbookEntries] = await Promise.all([
    prisma.galleryItem.findMany({ where: { eventId: id, status: { not: "DELETED" } }, include: { media: true }, orderBy: { createdAt: "desc" } }),
    prisma.guestbookEntry.findMany({ where: { eventId: id, status: { not: "DELETED" } }, include: { media: true }, orderBy: { createdAt: "desc" } }),
  ]);

  // Von der KI als unangemessen markierte Fotos ganz nach oben — unabhaengig
  // vom sonstigen Status (auch ein bereits vom Gastgeber freigegebenes Foto
  // kann per Sicherheitsnetz nachtraeglich auf HIDDEN gesetzt worden sein,
  // siehe moderateMediaContent()), damit es sofort auffaellt statt in der
  // Menge unterzugehen. Danach wie bisher: PENDING-Fotos mit KI-Empfehlung,
  // der Rest chronologisch.
  const galleryItems = [...galleryItemsRaw].sort((a, b) => {
    const aFlagged = a.media.moderationCheckStatus === "flagged" ? 0 : 1;
    const bFlagged = b.media.moderationCheckStatus === "flagged" ? 0 : 1;
    if (aFlagged !== bFlagged) return aFlagged - bFlagged;
    const aPending = a.status === "PENDING" ? 0 : 1;
    const bPending = b.status === "PENDING" ? 0 : 1;
    if (aPending !== bPending) return aPending - bPending;
    if (aPending === 0) {
      const aRank = verdictRank[a.media.aiVerdict ?? ""] ?? 1;
      const bRank = verdictRank[b.media.aiVerdict ?? ""] ?? 1;
      if (aRank !== bRank) return aRank - bRank;
    }
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
  const pendingPhotoCount = galleryItemsRaw.filter((item) => item.status === "PENDING" && item.media.type === "IMAGE").length;
  const curationError = sp.error === "photo-curation-failed";

  // Gleiches Sortiermuster wie bei den Fotos: PENDING zuerst, darunter nach
  // Verdict (unangemessen ganz oben, damit es nicht in der Menge untergeht).
  const guestbookEntriesSorted = [...guestbookEntries].sort((a, b) => {
    const aPending = a.status === "PENDING" ? 0 : 1;
    const bPending = b.status === "PENDING" ? 0 : 1;
    if (aPending !== bPending) return aPending - bPending;
    if (aPending === 0) {
      const aRank = guestbookVerdictRank[a.aiVerdict ?? ""] ?? 1;
      const bRank = guestbookVerdictRank[b.aiVerdict ?? ""] ?? 1;
      if (aRank !== bRank) return aRank - bRank;
    }
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
  const pendingMessageCount = guestbookEntries.filter((e) => e.status === "PENDING" && e.message).length;
  const guestbookCurationError = sp.error === "guestbook-curation-failed";

  // Dankeskarte (Roadmap-Punkt 6) — aktuelle Foto-Auswahl + Text laden, um
  // den letzten Vorschlag anzuzeigen. Gleiche Config-Stelle wie
  // inline-text/route.ts (EventModule "thank-you-card").
  const thankYouPhotoIds: string[] = event.thankYouPhotoIds ? JSON.parse(event.thankYouPhotoIds) : [];
  const [thankYouPhotos, thankYouModule] = await Promise.all([
    thankYouPhotoIds.length > 0 ? prisma.media.findMany({ where: { id: { in: thankYouPhotoIds } } }) : Promise.resolve([]),
    prisma.eventModule.findFirst({ where: { eventId: id, module: { key: "thank-you-card" } } }),
  ]);
  const thankYouPhotosOrdered = thankYouPhotoIds.map((mid) => thankYouPhotos.find((m) => m.id === mid)).filter((m): m is NonNullable<typeof m> => Boolean(m));
  const thankYouMessage = thankYouModule?.config ? (JSON.parse(thankYouModule.config).message ?? "") : "";
  const thankYouError = sp.error === "thank-you-failed" ? "Der Vorschlag ist gerade nicht möglich. Bitte später erneut versuchen." : sp.error === "ai-budget" ? AI_BUDGET_EXCEEDED_MESSAGE : undefined;
  const thankYouSuggested = sp.thankYouSuggested === "1";

  return (
    <div>
      <Link href={`/dashboard/events/${id}`} style={{ fontSize: 12.5, color: "var(--terracotta-dark)" }}>
        ← Zurück zum Event
      </Link>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 28, color: "var(--ink)", margin: "14px 0 28px" }}>
        Gästebuch &amp; Galerie — {event.title}
      </h1>

      {(hasGallery || hasGuestbook) && <PhotoSharing event={event} />}

      {!hasGallery ? (
        <LockedSection
          eventId={id}
          title={`Galerie (${galleryItems.length})`}
          description="Gäste laden eigene Fotos/Videos hoch, die in einer gemeinsamen Galerie erscheinen."
        />
      ) : (
      <div style={{ border: "1px solid var(--line)", padding: "20px 22px", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)" }}>Galerie ({galleryItems.length})</div>
          {aiPhotoCurationConfigured && pendingPhotoCount > 0 && (
            <form action={analyzeGalleryPhotos.bind(null, id)}>
              <button type="submit" className="btn btn-ghost" style={{ padding: "7px 14px", fontSize: 11.5 }}>
                KI-Fotos sortieren
              </button>
            </form>
          )}
        </div>
        {curationError && (
          <div style={{ border: "1px solid #C97E5E", background: "#F5E1DE", color: "#6B2F1A", padding: "10px 14px", fontSize: 12.5, marginBottom: 16 }}>
            Die Foto-Analyse ist gerade nicht verfügbar. Bitte später erneut versuchen.
          </div>
        )}
        {galleryItems.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--ink-soft)" }}>Noch keine Fotos hochgeladen.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 14 }}>
            {galleryItems.map((item) => (
              <div key={item.id} style={{ border: "1px solid var(--line)" }}>
                {item.media.type === "VIDEO" ? (
                  <video src={item.media.url} controls style={{ width: "100%", aspectRatio: "1", objectFit: "cover", display: "block" }} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- guest upload, unknown dimensions
                  <img src={item.media.url} alt="" style={{ width: "100%", aspectRatio: "1", objectFit: "cover", display: "block" }} />
                )}
                <div style={{ padding: "8px 10px" }}>
                  {item.media.moderationCheckStatus === "flagged" && (
                    <div style={{ fontSize: 10.5, color: "#B2543A", fontWeight: 600, background: "#F5E1DE", border: "1px solid #B2543A55", padding: "5px 7px", marginBottom: 6 }}>
                      ⚠️ Von KI als möglicherweise unangemessen markiert
                      {(() => {
                        const categories: string[] = item.media.moderationCategories ? JSON.parse(item.media.moderationCategories) : [];
                        return categories.length > 0 ? `: ${categories.map((c) => CATEGORY_LABEL_DE[c] ?? c).join(", ")}` : "";
                      })()}
                    </div>
                  )}
                  <div style={{ fontSize: 11, color: statusColor[item.status], fontWeight: 600, marginBottom: 6 }}>{statusLabel[item.status]}</div>
                  {item.media.aiVerdict && (
                    <div
                      title={item.media.aiVerdictReason ?? undefined}
                      style={{ display: "inline-block", fontSize: 10, color: verdictColor[item.media.aiVerdict], fontWeight: 600, border: `1px solid ${verdictColor[item.media.aiVerdict]}55`, padding: "2px 7px", marginBottom: 6 }}
                    >
                      {verdictLabel[item.media.aiVerdict] ?? item.media.aiVerdict}
                    </div>
                  )}
                  <div style={{ fontSize: 10.5, color: "var(--ink-faint)", marginBottom: 8 }}>{item.media.uploaderName ?? "Anonym"}</div>
                  <ModerationButtons
                    approve={moderateGalleryItem.bind(null, id, item.id, "APPROVED")}
                    hide={moderateGalleryItem.bind(null, id, item.id, "HIDDEN")}
                    del={moderateGalleryItem.bind(null, id, item.id, "DELETED")}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {!hasGuestbook ? (
        <LockedSection
          eventId={id}
          title={`Gästebuch (${guestbookEntries.length})`}
          description="Gäste hinterlassen Text- oder Videonachrichten für euch."
        />
      ) : (
      <div style={{ border: "1px solid var(--line)", padding: "20px 22px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)" }}>Gästebuch ({guestbookEntries.length})</div>
          {aiGuestbookCurationConfigured && pendingMessageCount > 0 && (
            <form action={analyzeGuestbookEntries.bind(null, id)}>
              <button type="submit" className="btn btn-ghost" style={{ padding: "7px 14px", fontSize: 11.5 }}>
                KI-Nachrichten sortieren
              </button>
            </form>
          )}
        </div>
        {guestbookCurationError && (
          <div style={{ border: "1px solid #C97E5E", background: "#F5E1DE", color: "#6B2F1A", padding: "10px 14px", fontSize: 12.5, marginBottom: 16 }}>
            Die Nachrichten-Analyse ist gerade nicht verfügbar. Bitte später erneut versuchen.
          </div>
        )}
        {guestbookEntries.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--ink-soft)" }}>Noch keine Nachrichten.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {guestbookEntriesSorted.map((entry) => (
              <div key={entry.id} style={{ border: "1px solid var(--line)", padding: "14px 16px", display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{entry.authorName}</div>
                  {entry.aiVerdict && (
                    <div
                      title={entry.aiVerdictReason ?? undefined}
                      style={{
                        display: "inline-block",
                        fontSize: 10,
                        color: guestbookVerdictColor[entry.aiVerdict],
                        fontWeight: 600,
                        border: `1px solid ${guestbookVerdictColor[entry.aiVerdict]}55`,
                        padding: "2px 7px",
                        marginTop: 6,
                      }}
                    >
                      {guestbookVerdictLabel[entry.aiVerdict] ?? entry.aiVerdict}
                    </div>
                  )}
                  {entry.message && <div style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 4 }}>{entry.message}</div>}
                  {entry.translatedMessage && (
                    <div style={{ fontSize: 12, color: "var(--ink-faint)", marginTop: 4, fontStyle: "italic" }}>
                      Deutsch ({entry.detectedLanguage}): {entry.translatedMessage}
                    </div>
                  )}
                  {entry.media && entry.media.type === "VIDEO" && (
                    <video src={entry.media.url} controls style={{ width: 160, marginTop: 8, display: "block" }} />
                  )}
                  {entry.media && entry.media.type !== "VIDEO" && (
                    // eslint-disable-next-line @next/next/no-img-element -- guest upload, unknown dimensions
                    <img src={entry.media.url} alt="" style={{ width: 100, marginTop: 8, display: "block" }} />
                  )}
                  <div style={{ fontSize: 11, color: statusColor[entry.status], fontWeight: 600, marginTop: 8 }}>{statusLabel[entry.status]}</div>
                </div>
                <ModerationButtons
                  approve={moderateGuestbookEntry.bind(null, id, entry.id, "APPROVED")}
                  hide={moderateGuestbookEntry.bind(null, id, entry.id, "HIDDEN")}
                  del={moderateGuestbookEntry.bind(null, id, entry.id, "DELETED")}
                />
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {hasGallery && (
        <div style={{ border: "1px solid var(--line)", padding: "20px 22px", marginTop: 24 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)" }}>Dankeskarte</div>
            {aiTextConfigured && (
              <form action={suggestThankYouCard.bind(null, id)}>
                <button type="submit" className="btn btn-ghost" style={{ padding: "7px 14px", fontSize: 11.5 }}>
                  🎉 Dankeskarte vorschlagen (KI)
                </button>
              </form>
            )}
          </div>
          <p style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 16 }}>
            Wählt automatisch eure besten, von der KI empfohlenen Gäste-Fotos aus (siehe &bdquo;Empfehlung&ldquo;-
            Markierung oben in der Galerie) und schlägt einen Dankestext vor — beides erscheint direkt auf eurer
            Einladungsseite, sobald das Event vorbei ist.
          </p>
          {thankYouSuggested && (
            <div style={{ border: "1px solid var(--sage)", background: "#EEF2E8", color: "#3E4A2E", padding: "10px 14px", fontSize: 12.5, marginBottom: 16 }}>
              Vorschlag übernommen.
            </div>
          )}
          {thankYouError && (
            <div style={{ border: "1px solid #C97E5E", background: "#F5E1DE", color: "#6B2F1A", padding: "10px 14px", fontSize: 12.5, marginBottom: 16 }}>
              {thankYouError}
            </div>
          )}
          {thankYouMessage && <p style={{ fontSize: 13, color: "var(--ink)", marginBottom: 14 }}>{thankYouMessage}</p>}
          {thankYouPhotosOrdered.length > 0 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))", gap: 8 }}>
              {thankYouPhotosOrdered.map((m) => (
                // eslint-disable-next-line @next/next/no-img-element -- guest upload, unknown dimensions
                <img key={m.id} src={m.url} alt="" style={{ width: "100%", aspectRatio: "1", objectFit: "cover", display: "block", border: "1px solid var(--line)" }} />
              ))}
            </div>
          ) : (
            !thankYouMessage && <p style={{ fontSize: 12, color: "var(--ink-faint)" }}>Noch kein Vorschlag erzeugt.</p>
          )}
        </div>
      )}
    </div>
  );
}
