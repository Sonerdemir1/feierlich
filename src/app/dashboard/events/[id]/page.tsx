import { CheckoutConsent } from "@/components/legal/CheckoutConsent";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { publicHost } from "@/lib/site";
import {
  uploadCoverImage,
  removeCoverImageBackground,
  startAddOnCheckout,
  generateAiDesignForCover,
  saveModules,
  toggleModule,
  publishEvent,
  gatedModuleKeys,
  setEventLook,
  resetDesign,
  changeTemplate,
  updateSlug,
  updateEventDetails,
  uploadEnvelopeVideo,
  removeEnvelopeVideo,
  uploadBackgroundMusic,
  removeBackgroundMusic,
  uploadAudioInvitation,
  removeAudioInvitation,
  generateAudioInvitationSpeech,
  uploadVideoMessage,
  removeVideoMessage,
} from "../actions";
import { createMenuItem, deleteMenuItem } from "./menu-actions";
import { deleteMusicRequest } from "./music-requests-actions";
import { checkInGuest } from "./checkin-actions";
import { saveCameraSettings, developFilmNow } from "./film-actions";
import { CameraTab } from "@/components/dashboard/panels/CameraTab";
import { QrPrintDesignFields } from "@/components/dashboard/QrPrintDesignFields";
import { saveQrDesignFields } from "./qr/actions";
import { backgroundRemovalConfigured } from "@/lib/background-removal";
import { aiDesignConfigured, AI_DESIGN_ADDON_KEY, AI_DESIGN_ATTEMPT_QUOTA } from "@/lib/ai-design";
import { aiTextConfigured, AI_TEXT_ATTEMPT_QUOTA } from "@/lib/ai-text";
import { aiAudioTtsConfigured } from "@/lib/ai-audio-tts";
import { AI_BUDGET_EXCEEDED_MESSAGE } from "@/lib/ai-budget-constants";
import { weddingPortraitConfigured } from "@/lib/ai-wedding-portrait";
import { eventHasFeature, hasPaidPhotoAddOn, PHOTO_ADDON_KEY } from "@/lib/event-features";
import { FileField } from "@/components/public/FileField";
import { TemplatePreview } from "@/components/marketing/TemplatePreview";
import type { StyleElements } from "@/lib/text-style";
import type { AgendaItem } from "@/lib/agenda";
import type { WishlistItemData } from "@/lib/wishlist";
import type { WeddingPartyMemberData } from "@/lib/wedding-party";
import { CopyLinkButton } from "@/components/dashboard/CopyLinkButton";
import { getViewsTrend } from "@/lib/analytics";
import { ViewsTrendChart } from "@/components/dashboard/ViewsTrendChart";
import { RsvpBreakdownBar } from "@/components/dashboard/RsvpBreakdownBar";
import { PlaceAutocompleteInput } from "@/components/dashboard/PlaceAutocompleteInput";
import { DeleteEventButton } from "@/components/dashboard/DeleteEventButton";
import { GOOGLE_MAPS_API_KEY } from "@/lib/google-maps";
import { NextSteps } from "@/components/dashboard/NextSteps";
import { LookPanel, LookSwitch } from "@/components/dashboard/LookPanel";
import { LOOKS, lookFromStyleJson } from "@/lib/looks";
import { DesignEditor } from "@/components/dashboard/DesignEditor";
import { activeSectionOrder } from "@/lib/section-order";
import { EinladiKiChat } from "@/components/dashboard/EinladiKiChat";
import { einladiKiConfigured } from "@/lib/einladi-ki";
import { SocialGraphicPreview } from "@/components/dashboard/SocialGraphicPreview";

const statusLabel: Record<string, string> = {
  DRAFT: "Entwurf",
  PUBLISHED: "Veröffentlicht",
  ARCHIVED: "Archiviert",
};

const menuCourseLabel: Record<string, string> = {
  STARTER: "Vorspeise",
  MAIN: "Hauptgang",
  DESSERT: "Dessert",
  DRINK: "Getränke",
};

// Bugfix: alle vier Kategorien zeigten denselben Platzhalter "z. B.
// Lachsfilet" im Eingabefeld — bei "Getränke" offensichtlich falsch.
const menuCoursePlaceholder: Record<string, string> = {
  STARTER: "z. B. Lachsfilet",
  MAIN: "z. B. Rinderfilet",
  DESSERT: "z. B. Crème brûlée",
  DRINK: "z. B. Hauswein rot/weiß",
};

const orderStatusLabel: Record<string, string> = {
  PENDING: "Ausstehend",
  PAID: "Bezahlt",
  CANCELLED: "Storniert",
  REFUNDED: "Erstattet",
};

const uploadErrorLabel: Record<string, string> = {
  "no-file": "Bitte eine Datei auswählen.",
  "bad-type": "Nur JPG, PNG, WEBP oder GIF sind erlaubt.",
  "too-large": "Datei ist größer als 8 MB.",
  "no-cover-image": "Bitte zuerst ein Titelbild hochladen.",
  "bg-removal-failed": "Hintergrund-Freistellung ist fehlgeschlagen. Bitte später erneut versuchen.",
  "ai-design-unavailable": "KI-Design ist gerade nicht verfügbar.",
  "ai-design-no-prompt": "Bitte beschreibe, was angepasst werden soll.",
  "ai-design-not-activated": "Bitte zuerst KI-Design aktivieren.",
  "ai-design-quota": `Kontingent von ${AI_DESIGN_ATTEMPT_QUOTA} Versuchen aufgebraucht.`,
  "ai-design-failed": "KI-Design ist fehlgeschlagen. Bitte später erneut versuchen.",
  "stripe-not-configured": "Zahlungen sind noch nicht eingerichtet. Bitte später erneut versuchen.",
  "addon-cancelled": "Zahlung abgebrochen. Du kannst es jederzeit erneut versuchen.",
  "consent-required": "Bitte setzt vor dem Bestellen das Häkchen.",
  "payment-required": "Bitte zuerst das Einladungs-Paket bezahlen, bevor das Event veröffentlicht werden kann.",
  "slug-invalid": "Der Link muss mindestens 3 Zeichen haben (Buchstaben, Zahlen, Bindestriche).",
  "slug-taken": "Dieser Link ist schon vergeben — bitte einen anderen wählen.",
  "ai-budget": AI_BUDGET_EXCEEDED_MESSAGE,
  "audio-tts-not-included": "Die KI-Audiobegrüßung ist im aktuell gebuchten Paket noch nicht enthalten.",
  "audio-tts-no-description": "Bitte zuerst eine Beschreibung für euer Event eintragen — die wird vorgelesen.",
  "audio-tts-failed": "Die Sprachgenerierung ist gerade nicht möglich. Bitte später erneut versuchen.",
  "details-invalid": "Bitte Titel und Datum ausfüllen.",
  "delete-confirm-mismatch": "Der eingegebene Titel stimmte nicht überein — Event wurde nicht gelöscht.",
};

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="card" style={{ background: "var(--ivory-2)", padding: "18px 20px" }}>
      <div style={{ fontSize: 11, letterSpacing: "0.06em", color: "var(--ink-faint)", textTransform: "uppercase" }}>
        {label}
      </div>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 24, marginTop: 6, color: "var(--ink)" }}>{value}</div>
      {note && <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginTop: 4 }}>{note}</div>}
    </div>
  );
}

export default async function EventDetailPage({
  params,
  searchParams,
}: PageProps<"/dashboard/events/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const session = await auth();

  const event = await prisma.event.findUnique({
    where: { id },
    include: {
      eventType: true,
      template: true,
      guests: { include: { rsvp: true, checkIn: true } },
      coverImage: true,
      envelopeVideo: true,
      backgroundMusic: true,
      audioInvitation: true,
      videoMessage: true,
      order: { include: { package: true } },
    },
  });

  if (!event || event.ownerId !== session!.user.id) {
    notFound();
  }

  const yesCount = event.guests.filter((g) => g.rsvp?.status === "YES").length;
  const noCount = event.guests.filter((g) => g.rsvp?.status === "NO").length;
  const unsureCount = event.guests.filter((g) => g.rsvp?.status === "PENDING").length;

  const [allModules, eventModules, pendingGallery, pendingGuestbook, aiDesignAddOn, aiDesignAttemptCount, allAddOns, eventAddOns, viewsTrend, tables, wishlistItems, weddingPartyMembers, menuItems, musicRequests, aiTextAttemptCount] =
    await Promise.all([
      prisma.module.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.eventModule.findMany({ where: { eventId: id } }),
      prisma.galleryItem.count({ where: { eventId: id, status: "PENDING" } }),
      prisma.guestbookEntry.count({ where: { eventId: id, status: "PENDING" } }),
      prisma.addOn.findUnique({ where: { key: AI_DESIGN_ADDON_KEY } }),
      prisma.aiDesignAttempt.count({ where: { eventId: id } }),
      prisma.addOn.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
      prisma.eventAddOn.findMany({ where: { eventId: id } }),
      getViewsTrend(id),
      prisma.table.findMany({ where: { eventId: id }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
      prisma.wishlistItem.findMany({ where: { eventId: id }, orderBy: [{ type: "asc" }, { sortOrder: "asc" }] }),
      prisma.weddingPartyMember.findMany({ where: { eventId: id }, include: { photo: true }, orderBy: { sortOrder: "asc" } }),
      prisma.menuItem.findMany({ where: { eventId: id }, orderBy: [{ course: "asc" }, { sortOrder: "asc" }] }),
      prisma.musicRequest.findMany({ where: { eventId: id }, orderBy: { createdAt: "desc" } }),
      prisma.aiTextAttempt.count({ where: { eventId: id } }),
    ]);
  // Fuer den KI-Vorschlag-Button im Beschreibungstext-Panel von DesignEditor
  // (Teil C) — dieselbe Kontingent-Berechnung wie auf der Text-Assistent-
  // Seite (text/page.tsx), server-seitig ermittelt statt vom Client erraten,
  // damit der Button nach einem Reload sofort den korrekten Stand zeigt.
  const aiTextAttemptsLeft = Math.max(0, AI_TEXT_ATTEMPT_QUOTA - aiTextAttemptCount);
  const enabledByModuleId = new Map(eventModules.map((em) => [em.moduleId, em.enabled]));
  const gatedKeys = await gatedModuleKeys(id);
  // Fuer die Anzeige: zu welchem (noch nicht bezahlten) AddOn gehoert ein
  // gesperrtes Modul, damit direkt ein "Kaufen"-Link daneben stehen kann.
  const addOnByModuleKey = new Map<string, (typeof allAddOns)[number]>();
  for (const addOn of allAddOns) {
    const keys: string[] = JSON.parse(addOn.moduleKeys || "[]");
    keys.forEach((k) => addOnByModuleKey.set(k, addOn));
  }
  const pendingMemories = pendingGallery + pendingGuestbook;
  const photoPaid = hasPaidPhotoAddOn({
    addOns: eventAddOns.map((row) => ({ status: row.status, addOn: { key: allAddOns.find((a) => a.id === row.addOnId)?.key ?? "" } })),
  });
  const photoAddOn = allAddOns.find((a) => a.key === PHOTO_ADDON_KEY);
  const hasPhotos = photoPaid || eventHasFeature(event, "gallery");
  const canPublish = session!.user.role === "ADMIN" || event.order?.status === "PAID" || photoPaid;
  const hasPhotobook = eventHasFeature(event, "photobook");
  const hasSeating = eventHasFeature(event, "seating");
  const hasGuestbookOrGallery = photoPaid || eventHasFeature(event, "guestbook") || eventHasFeature(event, "gallery");
  const hasAudioInvitationAiAccess = eventHasFeature(event, "audio-invitation");
  const templateColors: { primary: string; accent: string; background: string } = JSON.parse(event.template.colors);
  const activeColors = event.colorOverride ? { ...templateColors, ...JSON.parse(event.colorOverride) } : templateColors;
  const hasColorOverride = Boolean(event.colorOverride && event.colorOverride !== "{}");
  const activeStyle: { fontId?: string; ornaments?: boolean; elements?: StyleElements; sectionOrder?: string[] } = event.styleJson
    ? JSON.parse(event.styleJson)
    : {};
  const look = lookFromStyleJson(event.styleJson);
  const switchLook = setEventLook.bind(null, event.id);
  const hasStyleOverride = Boolean(event.styleJson && event.styleJson !== "{}");
  // Inline Ein-/Ausblenden + Umsortieren direkt am Element auf der echten
  // Gaeste-Seite (ReorderableSection.tsx) — dieselbe Quelle/Fallback-Liste
  // wie e/[slug]/page.tsx' activeOrder, damit beide Seiten nie auseinanderlaufen.
  const initialSectionOrder = activeSectionOrder(activeStyle.sectionOrder);
  const activeAgendaItems: AgendaItem[] = event.agendaJson ? JSON.parse(event.agendaJson) : [];
  const activeWishlistItems: WishlistItemData[] = wishlistItems.map((w) => ({
    id: w.id,
    type: w.type,
    title: w.title,
    description: w.description ?? "",
    url: w.url ?? "",
  }));
  const activeWeddingPartyItems: WeddingPartyMemberData[] = weddingPartyMembers.map((m) => ({
    id: m.id,
    role: m.role,
    name: m.name,
    photoUrl: m.photo?.url ?? "",
    photoId: m.photoId ?? undefined,
  }));

  const allTemplates = await prisma.template.findMany({ where: { status: "ACTIVE" }, orderBy: { sortOrder: "asc" } });
  const templatesByCategory = new Map<string, typeof allTemplates>();
  for (const t of allTemplates) {
    const list = templatesByCategory.get(t.category) ?? [];
    list.push(t);
    templatesByCategory.set(t.category, list);
  }
  const aiDesignEventAddOn = aiDesignAddOn
    ? await prisma.eventAddOn.findUnique({ where: { eventId_addOnId: { eventId: id, addOnId: aiDesignAddOn.id } } })
    : null;
  const aiDesignActivated = aiDesignEventAddOn?.status === "PAID";
  const aiDesignAttemptsLeft = Math.max(0, AI_DESIGN_ATTEMPT_QUOTA - aiDesignAttemptCount);

  // KI-Design hat oben (im Titelbild-Bereich) eine eigene, spezialisierte
  // Oberflaeche inkl. Kontingent-Anzeige — hier nur die uebrigen AddOns
  // generisch auflisten, damit sie nicht doppelt (und mit widerspruechlichem
  // Status) auftauchen.
  const eventAddOnByAddOnId = new Map(eventAddOns.map((ea) => [ea.addOnId, ea]));
  const otherAddOns = allAddOns.filter((a) => a.key !== AI_DESIGN_ADDON_KEY);

  const errorKey = typeof sp.error === "string" ? sp.error : undefined;
  const modulesSaved = sp.modulesSaved === "1";
  const slugSaved = sp.slugSaved === "1";
  const detailsSaved = sp.detailsSaved === "1";
  const menuModuleId = allModules.find((m) => m.key === "menu")?.id;
  const menuEnabled = menuModuleId ? (enabledByModuleId.get(menuModuleId) ?? true) : true;
  // Gleiche Vorschaubild-Logik wie generateMetadata in /e/[slug] — eigenes
  // Titelbild zuerst, sonst das Kartendesign der Vorlage, damit der Kunde
  // hier sieht, was beim Teilen in WhatsApp/Facebook/Instagram ankommt.
  const shareImage = event.coverImage?.url ?? event.template.previewUrl ?? null;
  const shareUrl = `https://${publicHost()}/e/${event.slug}`;
  const liveWallUrl = `https://${publicHost()}/live/${event.id}`;
  const shareDescription =
    event.description ?? `${event.eventType.name} am ${new Intl.DateTimeFormat("de-DE").format(event.eventDate)}`;

  // Editor-Konsistenz-Auftrag, Teil B: als eigene Variable statt inline im
  // JSX-Baum, damit sie als detailsFormSlot-Prop in DesignEditor.tsx (Client
  // Component) hineingereicht werden kann — dort jetzt als eigener "Details"-
  // Tab im selben Zwei-Spalten-Sticky-Panel wie Karten-Design/Umschlag/etc.,
  // NEBEN statt UNTER der (jetzt groesseren) Vorschau. Bleibt bewusst
  // dasselbe normale Server-Formular/dieselbe Server-Action wie vorher, nur
  // umpositioniert (Nutzer-Entscheidung: nicht entfernen, nur verschieben).
  const cameraStats = await prisma.media.groupBy({ by: ["shooterKey"], where: { eventId: event.id, viaCamera: true }, _count: { _all: true } });
  const cameraPanel = (
    <CameraTab
      photoAccess={event.photoAccess}
      sharingHref={`/dashboard/events/${event.id}/memories#freigabe`}
      cameraEnabled={event.cameraEnabled}
      shotLimit={event.cameraShotLimit}
      cameraStyle={event.cameraStyle}
      film={event}
      shots={cameraStats.reduce((n, g) => n + g._count._all, 0)}
      shooters={cameraStats.length}
      cameraUrl={`https://${publicHost()}/e/${event.slug}/kamera`}
      saveAction={saveCameraSettings.bind(null, event.id)}
      developAction={developFilmNow.bind(null, event.id)}
      hasGallery={hasPhotos}
    />
  );

  const detailsForm = (
    <form action={updateEventDetails.bind(null, event.id)} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" }}>
        Titel
        <input
          type="text"
          name="title"
          required
          defaultValue={event.title}
          style={{ padding: "12px 14px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13.5 }}
        />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" }}>
        Untertitel (optional)
        <input
          type="text"
          name="subtitle"
          defaultValue={event.subtitle ?? ""}
          style={{ padding: "12px 14px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13.5 }}
        />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" }}>
        Anlass-Label (optional)
        <input
          type="text"
          name="eventLabel"
          placeholder={`Standard: ${event.eventType.name}`}
          defaultValue={event.eventLabel ?? ""}
          style={{ padding: "12px 14px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13.5 }}
        />
        <span style={{ fontSize: 11, color: "var(--ink-faint)" }}>
          Ersetzt das kleine Label über dem Namen auf der Karte, z. B. &bdquo;DÜĞÜN DAVETİYESİ&ldquo; — leer lassen für
          den Standardtext.
        </span>
      </label>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <label style={{ flex: "1 1 150px", display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" }}>
          Familie (links, optional)
          <input
            type="text"
            name="familyLeft"
            placeholder="z. B. Demir"
            defaultValue={event.familyLeft ?? ""}
            style={{ padding: "12px 14px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13.5 }}
          />
        </label>
        <label style={{ flex: "1 1 150px", display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" }}>
          Familie (rechts, optional)
          <input
            type="text"
            name="familyRight"
            placeholder="z. B. Yılmaz"
            defaultValue={event.familyRight ?? ""}
            style={{ padding: "12px 14px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13.5 }}
          />
        </label>
      </div>
      <span style={{ fontSize: 11, color: "var(--ink-faint)", marginTop: -6 }}>
        Zeigt einen Zwei-Familien-Block auf der Karte, nur wenn mindestens eines der beiden Felder ausgefüllt ist —
        beide leer lassen, um ihn auszublenden.
      </span>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <label style={{ flex: "1 1 150px", display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" }}>
          Datum
          <input
            type="date"
            name="eventDate"
            required
            defaultValue={event.eventDate.toISOString().slice(0, 10)}
            style={{ padding: "12px 14px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13.5 }}
          />
        </label>
        <label style={{ flex: "1 1 150px", display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" }}>
          Uhrzeit (optional)
          <input
            type="time"
            name="eventTime"
            defaultValue={event.eventTime ?? ""}
            style={{ padding: "12px 14px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13.5 }}
          />
        </label>
      </div>
      <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" }}>
        Location (optional)
        <input
          type="text"
          name="locationName"
          placeholder="z. B. Schloss Ehrenfels"
          defaultValue={event.locationName ?? ""}
          style={{ padding: "12px 14px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13.5 }}
        />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" }}>
        Adresse (optional)
        {GOOGLE_MAPS_API_KEY ? (
          <PlaceAutocompleteInput
            apiKey={GOOGLE_MAPS_API_KEY}
            name="locationAddress"
            latName="locationLat"
            lngName="locationLng"
            placeholder="Adresse eingeben und Vorschlag auswählen"
            defaultValue={event.locationAddress ?? ""}
          />
        ) : (
          <input
            type="text"
            name="locationAddress"
            defaultValue={event.locationAddress ?? ""}
            style={{ padding: "12px 14px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13.5 }}
          />
        )}
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" }}>
        Beschreibung (optional)
        <textarea
          name="description"
          rows={3}
          defaultValue={event.description ?? ""}
          style={{ padding: "12px 14px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13.5, fontFamily: "inherit" }}
        />
      </label>
      <button type="submit" className="btn btn-primary" style={{ padding: "10px 20px", fontSize: 12.5, alignSelf: "flex-start" }}>
        Speichern
      </button>
    </form>
  );

  return (
    <div>
      <Link href="/dashboard" style={{ display: "inline-block", padding: "8px 0", fontSize: 13, color: "var(--terracotta)" }}>
        ← Meine Events
      </Link>
      <div style={{ fontSize: 12, color: "var(--terracotta-dark)", marginBottom: 8 }}>
        {event.eventType.name} · {look ? `Look ${LOOKS[look].name}` : event.template.name}
      </div>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 32, color: "var(--ink)", marginBottom: 6 }}>
        {event.title}
      </h1>
      <p style={{ fontSize: 13.5, color: "var(--ink-soft)", marginBottom: 12 }}>
        {new Intl.DateTimeFormat("de-DE", { dateStyle: "long" }).format(event.eventDate)} · Status:{" "}
        {statusLabel[event.status] ?? event.status}
      </p>

      <NextSteps
        steps={[
          { title: "Seite angelegt", text: "", done: true },
          {
            title: "Euer Foto",
            text: "Es wird der Hintergrund eurer Seite.",
            done: Boolean(event.coverImage),
            action: (
              <form action={uploadCoverImage.bind(null, event.id)} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required aria-label="Foto auswählen" style={{ maxWidth: 220, fontSize: 12 }} />
                <button type="submit" className="btn btn-primary">Hochladen</button>
              </form>
            ),
          },
          {
            title: "Freischalten",
            text: "Einmal bezahlen, kein Abo: nur Fotos sammeln oder ein Einladungs-Paket.",
            done: photoPaid || event.order?.status === "PAID",
            action: (
              <>
                {photoAddOn && (
                  <form action={startAddOnCheckout.bind(null, event.id)}>
                    <input type="hidden" name="addOnKey" value={photoAddOn.key} />
                    <CheckoutConsent />
                    <button type="submit" className="btn btn-primary">
                      Zahlungspflichtig bestellen: Nur Fotos {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(photoAddOn.priceCents / 100)}
                    </button>
                  </form>
                )}
                <Link href={`/dashboard/events/${event.id}/billing`} className="btn btn-ghost">Pakete ansehen</Link>
              </>
            ),
          },
          {
            title: "Veröffentlichen",
            text: "Danach erreichen eure Gäste die Seite über Link und QR-Code.",
            done: event.status === "PUBLISHED",
            action: (
              <form action={publishEvent.bind(null, event.id)}>
                <button type="submit" className="btn btn-primary">Jetzt veröffentlichen</button>
              </form>
            ),
          },
          {
            title: "QR-Code verteilen",
            text: hasPhotos
              ? "Druckt den Code für die Tische. Neue Fotos prüft ihr unter „Fotos ansehen“."
              : "Druckt den Code oder teilt den Link mit euren Gästen.",
            done: false,
            action: (
              <>
                <a className="btn btn-primary" href={`/dashboard/events/${event.id}/qr/EVENT_PAGE?format=png&download=1`}>QR-Code laden</a>
                {hasPhotos && <Link className="btn btn-ghost" href={`/dashboard/events/${event.id}/memories`}>Fotos ansehen</Link>}
              </>
            ),
          },
        ]}
      />

      {/* Design & Vorschau — bewusst ganz oben, direkt sichtbar ohne
          Scrollen (frueheres Nutzer-Feedback: "rechts ist komplett frei,
          man muss komplett nach unten scrollen"). */}
      <div className="card" style={{ padding: "20px 22px", marginBottom: 32 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>Design &amp; Vorschau</div>
        <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 16 }}>
          {look ? "So sehen eure Gäste die Seite (der Umschlag wird hier übersprungen)." : "Farben, Schriftart & Verzierungen anpassen — wirkt sofort auf die Vorschau rechts, ohne Neuladen."}
        </div>
        {!look && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink)", marginBottom: 8 }}>Neu: eigene Seite mit Umschlag. Wählt einen Look.</div>
            <LookSwitch current={null} action={switchLook} />
          </div>
        )}
        <DesignEditor
          eventId={event.id}
          eventSlug={event.slug}
          // Bei Looks laedt die Vorschau auch nach Aenderungen an den Details neu.
          coverImageVersion={
            look
              ? [look, event.status, event.order?.status, photoPaid, event.coverImageId, event.title, event.eventDate.toISOString(), event.eventTime, event.locationName, event.locationAddress, event.description].join("|")
              : (event.coverImageId ?? "none")
          }
          lookPanelSlot={
            look ? (
              <LookPanel current={look} photoUrl={event.coverImage?.url ?? null} switchAction={switchLook} photoAction={uploadCoverImage.bind(null, event.id)} />
            ) : undefined
          }
          initialColors={activeColors}
          initialFontId={activeStyle.fontId}
          initialOrnaments={Boolean(activeStyle.ornaments)}
          initialElements={activeStyle.elements}
          initialEventDate={event.eventDate.toISOString().slice(0, 10)}
          initialEventTime={event.eventTime ?? ""}
          initialLocationName={event.locationName ?? ""}
          initialLocationAddress={event.locationAddress ?? ""}
          initialAgendaItems={activeAgendaItems}
          initialWishlistItems={activeWishlistItems}
          initialWeddingPartyItems={activeWeddingPartyItems}
          initialSectionOrder={initialSectionOrder}
          hasOverride={hasColorOverride || hasStyleOverride}
          onReset={resetDesign.bind(null, event.id)}
          envelopeVideoUrl={event.envelopeVideo?.url ?? null}
          uploadEnvelopeVideoAction={uploadEnvelopeVideo.bind(null, event.id)}
          removeEnvelopeVideoAction={removeEnvelopeVideo.bind(null, event.id)}
          backgroundMusicUrl={event.backgroundMusic?.url ?? null}
          uploadBackgroundMusicAction={uploadBackgroundMusic.bind(null, event.id)}
          removeBackgroundMusicAction={removeBackgroundMusic.bind(null, event.id)}
          audioInvitationUrl={event.audioInvitation?.url ?? null}
          uploadAudioInvitationAction={uploadAudioInvitation.bind(null, event.id)}
          removeAudioInvitationAction={removeAudioInvitation.bind(null, event.id)}
          generateAudioInvitationSpeechAction={generateAudioInvitationSpeech.bind(null, event.id)}
          aiAudioTtsConfigured={aiAudioTtsConfigured}
          hasAudioInvitationAiAccess={hasAudioInvitationAiAccess}
          hasDescriptionForAudioTts={Boolean(event.description?.trim())}
          videoMessageUrl={event.videoMessage?.url ?? null}
          uploadVideoMessageAction={uploadVideoMessage.bind(null, event.id)}
          removeVideoMessageAction={removeVideoMessage.bind(null, event.id)}
          aiTextConfigured={aiTextConfigured}
          aiTextAttemptsLeft={aiTextAttemptsLeft}
          detailsFormSlot={detailsForm}
          cameraTabSlot={cameraPanel}
        />
      </div>

      {errorKey && (
        <div style={{ border: "1px solid #C97E5E", background: "#F5E1DE", color: "#6B2F1A", padding: "12px 16px", fontSize: 13, marginBottom: 24 }}>
          {uploadErrorLabel[errorKey] ?? "Da ist etwas schiefgelaufen."}
        </div>
      )}
      {modulesSaved && (
        <div style={{ border: "1px solid var(--sage)", background: "#EEF2E8", color: "#3E4A2E", padding: "12px 16px", fontSize: 13, marginBottom: 24 }}>
          Module gespeichert.
        </div>
      )}
      {slugSaved && (
        <div style={{ border: "1px solid var(--sage)", background: "#EEF2E8", color: "#3E4A2E", padding: "12px 16px", fontSize: 13, marginBottom: 24 }}>
          Link gespeichert.
        </div>
      )}
      {detailsSaved && (
        <div style={{ border: "1px solid var(--sage)", background: "#EEF2E8", color: "#3E4A2E", padding: "12px 16px", fontSize: 13, marginBottom: 24 }}>
          Details gespeichert.
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14, marginBottom: 36 }}>
        <Tile label="Gäste" value={String(event.guests.length)} />
        <Tile
          label="Zusagen"
          value={String(yesCount)}
          note={
            [noCount > 0 ? `${noCount} Absagen` : null, unsureCount > 0 ? `${unsureCount} unsicher` : null]
              .filter(Boolean)
              .join(" · ") || undefined
          }
        />
        <Tile label="Aufrufe" value={String(event.viewCount)} />
        <Tile label="QR-Codes" value="2" note="Eventseite · RSVP" />
      </div>

      <div className="card" style={{ padding: "20px 22px", marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>Statistik</div>
        <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 18 }}>
          Aufrufe der letzten 14 Tage und Zusage-Verteilung unter den Gästen.
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 28 }}>
          <div style={{ flex: "1 1 280px", minWidth: 240 }}>
            <div style={{ fontSize: 11, letterSpacing: "0.06em", color: "var(--ink-faint)", textTransform: "uppercase", marginBottom: 8 }}>
              Aufrufe
            </div>
            <ViewsTrendChart data={viewsTrend.map((d) => ({ date: d.date.toISOString(), count: d.count }))} />
          </div>
          <div style={{ flex: "1 1 220px", minWidth: 200 }}>
            <div style={{ fontSize: 11, letterSpacing: "0.06em", color: "var(--ink-faint)", textTransform: "uppercase", marginBottom: 12 }}>
              Zusagen
            </div>
            <RsvpBreakdownBar yes={yesCount} pending={unsureCount} no={noCount} />
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: "20px 22px", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 6 }}>Öffentliche Event-Seite</div>
            <div style={{ fontSize: 13, color: "var(--ink-soft)" }}>{publicHost()}/e/{event.slug}</div>
            {event.status !== "PUBLISHED" && (
              <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginTop: 6 }}>
                Nur du kannst sie schon jetzt als Vorschau sehen.
              </div>
            )}
          </div>
          <a href={`/e/${event.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost" style={{ padding: "9px 16px", fontSize: 12.5 }}>
            {event.status === "PUBLISHED" ? "Seite ansehen" : "Vorschau ansehen"}
          </a>
        </div>

        <details style={{ marginTop: 14 }}>
          <summary style={{ cursor: "pointer", fontSize: 12.5, color: "var(--terracotta-dark)", fontWeight: 600 }}>
            Link bearbeiten
          </summary>
          <form
            action={updateSlug.bind(null, event.id)}
            style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 12 }}
          >
            <span style={{ fontSize: 12.5, color: "var(--ink-faint)" }}>{publicHost()}/e/</span>
            <input
              type="text"
              name="slug"
              defaultValue={event.slug}
              minLength={3}
              required
              style={{ flex: "1 1 180px", padding: "9px 11px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13 }}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: "9px 16px", fontSize: 12.5 }}>
              Speichern
            </button>
          </form>
          <div style={{ fontSize: 11, color: "var(--ink-faint)", marginTop: 6 }}>
            Nur Buchstaben, Zahlen und Bindestriche. Bestehende QR-Codes und geteilte Links zeigen danach ins Leere —
            am besten vor dem ersten Teilen festlegen.
          </div>
        </details>

        <div style={{ borderTop: "1px solid var(--line)", marginTop: 18, paddingTop: 16 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--ink-faint)", marginBottom: 10 }}>
            So sieht der Link aus, wenn du ihn teilst
          </div>
          <div style={{ display: "flex", gap: 12, border: "1px solid var(--line)", background: "var(--ivory-2)", padding: 12, maxWidth: 420 }}>
            {shareImage && (
              // eslint-disable-next-line @next/next/no-img-element -- Titelbild/Kartendesign, variables Seitenverhaeltnis
              <img src={shareImage} alt="" style={{ width: 56, height: 56, objectFit: "cover", flexShrink: 0, border: "1px solid var(--line)" }} />
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {event.title} – einladi
              </div>
              <div style={{ fontSize: 11.5, color: "var(--ink-soft)", marginTop: 2, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                {shareDescription}
              </div>
              <div style={{ fontSize: 10.5, color: "var(--ink-faint)", marginTop: 4, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {publicHost()}
              </div>
            </div>
          </div>

          {event.status === "PUBLISHED" && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${event.title} 💌 ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost"
                style={{ padding: "8px 14px", fontSize: 12 }}
              >
                WhatsApp
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost"
                style={{ padding: "8px 14px", fontSize: 12 }}
              >
                Facebook
              </a>
              <CopyLinkButton url={shareUrl} className="btn btn-ghost" style={{ padding: "8px 14px", fontSize: 12 }} />
              <span style={{ fontSize: 11, color: "var(--ink-faint)", alignSelf: "center" }}>
                Instagram &amp; Story: Link kopieren, dann in der Bio oder als Sticker einfügen.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Vorlage wechseln — nur fuer Events im alten Karten-Design */}
      {!look && (
        <div className="card" style={{ padding: "20px 22px", marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>Vorlage</div>
          <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 14 }}>
            Aktuell: <strong>{event.template.name}</strong> ({event.template.category}). Beim Wechsel werden Farben,
            Schriftart und Verzierungen auf die neue Vorlage zurückgesetzt.
          </div>
          <details>
            <summary style={{ cursor: "pointer", fontSize: 12.5, color: "var(--terracotta-dark)", fontWeight: 600 }}>
              Andere Vorlage wählen
            </summary>
            <form action={changeTemplate.bind(null, event.id)} style={{ marginTop: 16 }}>
              {[...templatesByCategory.entries()].map(([category, items]) => (
                <div key={category} style={{ marginBottom: 22 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--ink-soft)", marginBottom: 8 }}>{category}</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 10 }}>
                    {items.map((t) => (
                      <label key={t.id} className="tpl-pick">
                        <input type="radio" name="templateId" value={t.id} defaultChecked={t.id === event.templateId} style={{ position: "absolute", opacity: 0 }} />
                        <TemplatePreview layoutKey={t.layoutKey} />
                        <div className="tpl-pick-label">{t.name}</div>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <button type="submit" className="btn btn-primary" style={{ padding: "10px 20px", fontSize: 12.5 }}>
                Vorlage übernehmen
              </button>
            </form>
          </details>
        </div>
      )}

      {/* Titelbild */}
      <div className="card" style={{ padding: "20px 22px", marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 14 }}>Titelbild</div>
        {event.coverImage && (
          <div style={{ marginBottom: 14, maxWidth: 320 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- user upload with unknown dimensions, no image-processing dep installed yet */}
            <img
              src={event.coverImage.url}
              alt=""
              style={{ width: "100%", height: "auto", display: "block", border: "1px solid var(--line)" }}
            />
          </div>
        )}
        <form action={uploadCoverImage.bind(null, event.id)} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", maxWidth: 320 }}>
          <FileField
            name="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            required
            label="Bild auswählen"
            colors={{ primary: "var(--ink)", accent: "var(--terracotta)", background: "var(--ivory)" }}
            autoSubmit
          />
          <button type="submit" className="btn btn-ghost" style={{ padding: "9px 16px", fontSize: 12.5 }}>
            {event.coverImage ? "Bild ersetzen" : "Bild hochladen"}
          </button>
        </form>
        {event.coverImage && backgroundRemovalConfigured && (
          <form action={removeCoverImageBackground.bind(null, event.id)} style={{ marginTop: 10 }}>
            <button type="submit" className="btn btn-ghost" style={{ padding: "9px 16px", fontSize: 12.5 }}>
              Hintergrund entfernen
            </button>
          </form>
        )}

        {event.coverImage && aiDesignConfigured && aiDesignAddOn && (
          <div style={{ marginTop: 20, paddingTop: 20, borderTop: "1px solid var(--line)" }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>KI-Design</div>
            {!aiDesignActivated ? (
              <>
                <p style={{ fontSize: 12, color: "var(--ink-soft)", marginBottom: 10 }}>
                  Titelbild per KI-Prompt anpassen (z. B. Hintergrund, Lichtstimmung) —{" "}
                  {(aiDesignAddOn.priceCents / 100).toFixed(2)} € für {AI_DESIGN_ATTEMPT_QUOTA} Versuche.
                </p>
                <form action={startAddOnCheckout.bind(null, event.id)}>
                  <input type="hidden" name="addOnKey" value={AI_DESIGN_ADDON_KEY} />
                  <CheckoutConsent />
                  <button type="submit" className="btn btn-ghost" style={{ padding: "9px 16px", fontSize: 12.5 }}>
                    Zahlungspflichtig bestellen
                  </button>
                </form>
              </>
            ) : aiDesignAttemptsLeft > 0 ? (
              <form action={generateAiDesignForCover.bind(null, event.id)} style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 420 }}>
                <textarea
                  name="prompt"
                  placeholder="z. B. warmes Abendlicht, goldenes Bokeh im Hintergrund"
                  required
                  rows={2}
                  style={{ padding: "10px 12px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 13, fontFamily: "inherit" }}
                />
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <button type="submit" className="btn btn-ghost" style={{ padding: "9px 16px", fontSize: 12.5 }}>
                    Generieren
                  </button>
                  <span style={{ fontSize: 11.5, color: "var(--ink-faint)" }}>
                    {aiDesignAttemptsLeft} von {AI_DESIGN_ATTEMPT_QUOTA} Versuchen übrig
                  </span>
                </div>
              </form>
            ) : (
              <p style={{ fontSize: 12, color: "var(--ink-faint)" }}>
                Kontingent von {AI_DESIGN_ATTEMPT_QUOTA} Versuchen aufgebraucht.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Module */}
      <div className="card" style={{ padding: "20px 22px", marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>Module für dieses Event</div>
        <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 16 }}>
          Nur aktivierte Module erscheinen später auf der Event-Seite.
        </div>
        <form action={saveModules.bind(null, event.id)}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 8, marginBottom: 18 }}>
            {allModules.map((m) => {
              const isGated = gatedKeys.has(m.key);
              const checked = !isGated && (enabledByModuleId.get(m.id) ?? true);
              const gatingAddOn = isGated ? addOnByModuleKey.get(m.key) : undefined;
              return (
                <label
                  key={m.id}
                  className="card"
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 9,
                    fontSize: 13,
                    color: isGated ? "var(--ink-faint)" : "var(--ink-soft)",
                    padding: "10px 12px",
                    background: "var(--ivory-2)",
                  }}
                >
                  <input type="checkbox" name="modules" value={m.key} defaultChecked={checked} disabled={isGated} style={{ marginTop: 2 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontWeight: 600, color: isGated ? "var(--ink-faint)" : "var(--ink)" }}>{m.name}</span>
                      {isGated && gatingAddOn ? (
                        <span style={{ marginLeft: "auto", fontSize: 9.5, color: "var(--terracotta-dark)", fontWeight: 600, whiteSpace: "nowrap" }}>
                          Zusatzpaket · {(gatingAddOn.priceCents / 100).toFixed(2)} €
                        </span>
                      ) : (
                        m.isPremium && (
                          <span style={{ marginLeft: "auto", fontSize: 9.5, color: "var(--gold)", fontWeight: 600 }}>PREMIUM</span>
                        )
                      )}
                    </div>
                    {m.description && (
                      <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginTop: 3, lineHeight: 1.4 }}>{m.description}</div>
                    )}
                  </div>
                </label>
              );
            })}
          </div>
          <button type="submit" className="btn btn-primary" style={{ padding: "10px 20px", fontSize: 12.5 }}>
            Module speichern
          </button>
        </form>
      </div>

      {/* Zusatzpakete */}
      {otherAddOns.length > 0 && (
        <div className="card" style={{ padding: "20px 22px", marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>Zusatzpakete</div>
          <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 16 }}>
            Unabhängig vom gewählten Einladungs-Paket dazubuchbar.
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {otherAddOns.map((addOn) => {
              const eventAddOn = eventAddOnByAddOnId.get(addOn.id);
              const isPaid = eventAddOn?.status === "PAID";
              return (
                <div
                  key={addOn.id}
                  style={{
                    border: "1px solid var(--line)",
                    background: "var(--ivory-2)",
                    padding: "14px 16px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink)" }}>
                      {addOn.name} · {(addOn.priceCents / 100).toFixed(2)} €
                    </div>
                    {addOn.description && (
                      <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginTop: 2, maxWidth: 480 }}>
                        {addOn.description}
                      </div>
                    )}
                  </div>
                  {isPaid ? (
                    <span style={{ fontSize: 11, color: "var(--sage)", fontWeight: 700 }}>Aktiv</span>
                  ) : (
                    <form action={startAddOnCheckout.bind(null, event.id)}>
                      <input type="hidden" name="addOnKey" value={addOn.key} />
                      <CheckoutConsent />
                      <button type="submit" className="btn btn-ghost" style={{ padding: "9px 16px", fontSize: 12.5 }}>
                        Zahlungspflichtig bestellen
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* QR-Codes & Karte — ein Bereich statt zwei getrennter Karten, da
          beide dasselbe Ziel bedienen (QR-Code zum Aufstellen/Verteilen). */}
      <div className="card" style={{ padding: "20px 22px", marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>QR-Codes &amp; Karte</div>
        <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 16 }}>
          Gestaltete Tisch-/Aufsteller-Karte mit eurem QR-Code — Design, Format und Schriftart wählen, herunterladen,
          selbst ausdrucken.
        </div>
        <QrPrintDesignFields
          eventId={event.id}
          tables={tables}
          initialAccentColor={event.qrAccentColor ?? ""}
          initialInstructionsText={event.qrInstructionsText ?? ""}
          saveQrDesignFieldsAction={saveQrDesignFields.bind(null, event.id)}
          cameraEnabled={event.cameraEnabled}
        />

        <details style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--line)" }}>
          <summary style={{ cursor: "pointer", fontSize: 12.5, color: "var(--terracotta-dark)", fontWeight: 600 }}>
            Nur den rohen QR-Code (ohne Kartendesign)
          </summary>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginTop: 16 }}>
            {[
              ["EVENT_PAGE", "Eventseite"],
              ["RSVP", "RSVP"],
            ].map(([type, label]) => (
              <div key={type} style={{ textAlign: "center" }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- server-generated SVG, not an optimizable asset */}
                <img
                  src={`/dashboard/events/${event.id}/qr/${type}?format=svg`}
                  alt={`QR-Code ${label}`}
                  width={110}
                  height={110}
                  style={{ border: "1px solid var(--line)", background: "var(--ivory)" }}
                />
                <div style={{ fontSize: 12, fontWeight: 600, marginTop: 8 }}>{label}</div>
                <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 6 }}>
                  <a href={`/dashboard/events/${event.id}/qr/${type}?format=svg&download=1`} style={{ fontSize: 11 }}>
                    SVG
                  </a>
                  <a href={`/dashboard/events/${event.id}/qr/${type}?format=png&download=1`} style={{ fontSize: 11 }}>
                    PNG
                  </a>
                </div>
              </div>
            ))}
          </div>
        </details>
      </div>

      {/* Digitale Menükarte */}
      <div className="card" style={{ padding: "20px 22px", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>Digitale Menükarte</div>
            <div style={{ fontSize: 11.5, color: "var(--ink-faint)" }}>
              Gänge und Gerichte — Hauptgänge stehen euren Gästen bei der RSVP zur Auswahl.
            </div>
          </div>
          {menuModuleId && (
            <form action={toggleModule.bind(null, event.id, "menu")}>
              <input type="hidden" name="enabled" value={menuEnabled ? "0" : "1"} />
              <button
                type="submit"
                className="btn btn-ghost"
                style={{ padding: "8px 14px", fontSize: 12, whiteSpace: "nowrap" }}
              >
                {menuEnabled ? "Aktiv — ausschalten" : "Ausgeschaltet — einschalten"}
              </button>
            </form>
          )}
        </div>
        {!menuEnabled && (
          <div style={{ fontSize: 11.5, color: "var(--terracotta-dark)", marginBottom: 16 }}>
            Ausgeschaltet — Gäste sehen diesen Bereich auf der Event-Seite nicht, auch wenn unten schon Gerichte
            eingetragen sind.
          </div>
        )}
        {Object.entries(menuCourseLabel).map(([course, label]) => {
          const items = menuItems.filter((m) => m.course === course);
          return (
            <div key={course} style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11, letterSpacing: "0.05em", color: "var(--ink-faint)", textTransform: "uppercase", marginBottom: 8 }}>
                {label}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
                {items.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      border: "1px solid var(--line)",
                      background: "var(--ivory-2)",
                      padding: "10px 14px",
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      fontSize: 13,
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{m.name}</span>
                    <form action={deleteMenuItem.bind(null, event.id, m.id)}>
                      <button type="submit" style={{ fontSize: 11, color: "#B2543A", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                        Entfernen
                      </button>
                    </form>
                  </div>
                ))}
              </div>
              <form action={createMenuItem.bind(null, event.id)} style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <input type="hidden" name="course" value={course} />
                <input name="name" placeholder={menuCoursePlaceholder[course] ?? "z. B. Lachsfilet"} required style={{ padding: "8px 12px", border: "1px solid var(--line)", background: "var(--ivory-2)", fontSize: 12.5, flex: "1 1 180px", minWidth: 0 }} />
                <button type="submit" className="btn btn-ghost" style={{ padding: "8px 14px", fontSize: 12 }}>
                  + Hinzufügen
                </button>
              </form>
            </div>
          );
        })}
      </div>

      {/* Musikwünsche */}
      <div className="card" style={{ padding: "20px 22px", marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>
          Musikwünsche {musicRequests.length > 0 && `(${musicRequests.length})`}
        </div>
        <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 16 }}>
          Nur für euch sichtbar — Gäste reichen Wünsche ein, ohne die Liste anderer zu sehen.
        </div>
        {musicRequests.length === 0 ? (
          <p style={{ fontSize: 12.5, color: "var(--ink-faint)" }}>Hier erscheinen Musikwünsche, sobald Gäste welche einreichen.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {musicRequests.map((r) => (
              <div
                key={r.id}
                style={{
                  border: "1px solid var(--line)",
                  background: "var(--ivory-2)",
                  padding: "10px 14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 10,
                  fontSize: 13,
                }}
              >
                <span>
                  <strong>{r.guestName}</strong> — {r.song} · {r.artist}
                  {r.message && <span style={{ color: "var(--ink-faint)" }}> ({r.message})</span>}
                </span>
                <form action={deleteMusicRequest.bind(null, event.id, r.id)}>
                  <button type="submit" style={{ fontSize: 11, color: "#B2543A", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                    Entfernen
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Check-in-Übersicht */}
      <div className="card" style={{ padding: "20px 22px", marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>Check-in-Übersicht</div>
        <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 16 }}>
          {event.guests.filter((g) => g.checkIn).length} von {event.guests.length} Gästen eingecheckt — Gäste checken
          sich selbst über ihren persönlichen Link oder den Check-in-QR-Code am Eingang ein.
        </div>
        {event.guests.filter((g) => !g.checkIn).length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {event.guests
              .filter((g) => !g.checkIn)
              .map((g) => (
                <form key={g.id} action={checkInGuest.bind(null, event.id, g.id)}>
                  <button
                    type="submit"
                    style={{ fontSize: 11.5, padding: "6px 10px", border: "1px solid var(--line)", background: "var(--ivory-2)", color: "var(--ink-soft)", cursor: "pointer" }}
                  >
                    {g.firstName} {g.lastName ?? ""} manuell einchecken
                  </button>
                </form>
              ))}
          </div>
        )}
      </div>

      {/* Live-Wand */}
      <div className="card" style={{ padding: "20px 22px", marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>Live-Wand für den Saal</div>
        <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 16 }}>
          Öffnet diesen Link auf einem Bildschirm im Saal (Smart-TV, Laptop am Beamer, Tablet) — die Wand zeigt
          automatisch alle freigegebenen Fotos als ruhige Diashow, jedes neu freigegebene Foto erscheint von selbst.
        </div>
        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            alignItems: "center",
            padding: "10px 12px",
            border: "1px solid var(--line)",
            background: "var(--ivory-2)",
            marginBottom: 12,
          }}
        >
          <a
            href={liveWallUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontSize: 12.5, color: "var(--terracotta-dark)", wordBreak: "break-all", flex: "1 1 200px" }}
          >
            {liveWallUrl}
          </a>
          <CopyLinkButton url={liveWallUrl} className="btn btn-ghost" style={{ padding: "8px 14px", fontSize: 12 }} />
        </div>
      </div>

      {/* Social-Grafik */}
      <div className="card" style={{ padding: "20px 22px", marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>Social-Grafik</div>
        <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 16 }}>
          Teilbares Bild mit euren Event-Daten und QR-Code zur Einladung — für Instagram Story oder als Beitrag.
        </div>
        <SocialGraphicPreview eventId={event.id} />
      </div>

      {/* Veroeffentlichen */}
      <div className="card" style={{ padding: "20px 22px", marginBottom: 32, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 4 }}>Veröffentlichen</div>
          <div style={{ fontSize: 11.5, color: "var(--ink-faint)" }}>
            {event.status === "PUBLISHED"
              ? "Dieses Event ist veröffentlicht."
              : canPublish
                ? "Noch nicht veröffentlicht — nur du siehst es."
                : "Noch nichts bezahlt — mit einem Paket oder der Fotosammlung könnt ihr veröffentlichen."}
          </div>
        </div>
        {event.status !== "PUBLISHED" && (
          canPublish ? (
            <form action={publishEvent.bind(null, event.id)}>
              <button type="submit" className="btn btn-primary">
                Event veröffentlichen
              </button>
            </form>
          ) : (
            <Link href={`/dashboard/events/${event.id}/billing`} className="btn btn-primary">
              Zur Zahlung
            </Link>
          )
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
        {aiTextConfigured && (
          <Link
            href={`/dashboard/events/${event.id}/text`}
            className="card"
            style={{
              background: "var(--ivory-2)",
              padding: "16px 18px",
              fontSize: 13,
              color: "var(--ink)",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span>Text-Assistent (KI)</span>
            <span style={{ fontSize: 11, color: "var(--terracotta-dark)" }}>Öffnen →</span>
          </Link>
        )}
        {aiTextConfigured && (
          <Link
            href={`/dashboard/events/${event.id}/love-story`}
            className="card"
            style={{
              background: "var(--ivory-2)",
              padding: "16px 18px",
              fontSize: 13,
              color: "var(--ink)",
              fontWeight: 600,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "2px 8px",
            }}
          >
            {/* Bugfix: "Kennenlerngeschichte" ist ein einzelnes, nicht
                trennbares Wort, das bei dieser Kartenbreite bereits allein
                fast die komplette Breite braucht — ohne flexWrap/gap lief
                der Titel beim Umbruch mit "Öffnen →" optisch zusammen
                ("KennenlerngeschichteÖffnen"), live gefunden. */}
            <span>Kennenlerngeschichte (KI)</span>
            <span style={{ fontSize: 11, color: "var(--terracotta-dark)" }}>Öffnen →</span>
          </Link>
        )}
        {weddingPortraitConfigured && (
          <Link
            href={`/dashboard/events/${event.id}/wedding-portrait`}
            className="card"
            style={{
              background: "var(--ivory-2)",
              padding: "16px 18px",
              fontSize: 13,
              color: "var(--ink)",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span>KI-Hochzeitsporträt</span>
            <span style={{ fontSize: 11, color: "var(--terracotta-dark)" }}>Öffnen →</span>
          </Link>
        )}
        <Link
          href={`/dashboard/events/${event.id}/guests`}
          className="card"
          style={{
            background: "var(--ivory-2)",
            padding: "16px 18px",
            fontSize: 13,
            color: "var(--ink)",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span>Gästeliste</span>
          <span style={{ fontSize: 11, color: "var(--terracotta-dark)" }}>Öffnen →</span>
        </Link>
        {hasSeating ? (
          <Link
            href={`/dashboard/events/${event.id}/seating`}
            className="card"
            style={{
              background: "var(--ivory-2)",
              padding: "16px 18px",
              fontSize: 13,
              color: "var(--ink)",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span>Sitzplan</span>
            <span style={{ fontSize: 11, color: "var(--terracotta-dark)" }}>Öffnen →</span>
          </Link>
        ) : (
          <div
            className="card"
            style={{
              background: "var(--ivory-2)",
              padding: "16px 18px",
              fontSize: 13,
              color: "var(--ink-faint)",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              opacity: 0.6,
            }}
          >
            <span>Sitzplan</span>
            <span style={{ fontSize: 10.5, color: "var(--gold)", fontWeight: 700 }}>Ab Premium Plus</span>
          </div>
        )}
        <Link
          href={`/dashboard/events/${event.id}/billing`}
          className="card"
          style={{
            background: "var(--ivory-2)",
            padding: "16px 18px",
            fontSize: 13,
            color: "var(--ink)",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span>
            Paket &amp; Zahlung
            {event.order && (
              <span
                style={{
                  marginLeft: 8,
                  fontSize: 10.5,
                  color: event.order.status === "PAID" ? "var(--sage)" : "var(--gold)",
                  fontWeight: 700,
                }}
              >
                {event.order.package.name} · {orderStatusLabel[event.order.status] ?? event.order.status}
              </span>
            )}
          </span>
          <span style={{ fontSize: 11, color: "var(--terracotta-dark)" }}>Öffnen →</span>
        </Link>
        {hasGuestbookOrGallery ? (
          <Link
            href={`/dashboard/events/${event.id}/memories`}
            className="card"
            style={{
              background: "var(--ivory-2)",
              padding: "16px 18px",
              fontSize: 13,
              color: "var(--ink)",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span>
              Gästebuch &amp; Galerie
              {pendingMemories > 0 && (
                <span style={{ marginLeft: 8, fontSize: 10.5, color: "var(--gold)", fontWeight: 700 }}>{pendingMemories} neu</span>
              )}
            </span>
            <span style={{ fontSize: 11, color: "var(--terracotta-dark)" }}>Öffnen →</span>
          </Link>
        ) : (
          <div
            className="card"
            style={{
              background: "var(--ivory-2)",
              padding: "16px 18px",
              fontSize: 13,
              color: "var(--ink-faint)",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              opacity: 0.6,
            }}
          >
            <span>Gästebuch &amp; Galerie</span>
            <span style={{ fontSize: 10.5, color: "var(--gold)", fontWeight: 700 }}>Ab Premium Plus</span>
          </div>
        )}
        {hasPhotobook ? (
          <Link
            href={`/dashboard/events/${event.id}/photobook`}
            className="card"
            style={{
              background: "var(--ivory-2)",
              padding: "16px 18px",
              fontSize: 13,
              color: "var(--ink)",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span>Gästefotobuch</span>
            <span style={{ fontSize: 11, color: "var(--terracotta-dark)" }}>Öffnen →</span>
          </Link>
        ) : (
          <div
            className="card"
            style={{
              background: "var(--ivory-2)",
              padding: "16px 18px",
              fontSize: 13,
              color: "var(--ink-faint)",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              opacity: 0.6,
            }}
          >
            <span>Gästefotobuch</span>
            <span style={{ fontSize: 10.5, color: "var(--gold)", fontWeight: 700 }}>Ab Premium Plus</span>
          </div>
        )}
      </div>

      {/* Gefahrenzone — bislang gab es im ganzen Projekt (weder hier noch im
          Admin-Bereich) keine Moeglichkeit, ein Event wieder zu loeschen,
          gefunden bei der Vollstaendigkeitspruefung vor dem Kunden-Launch. */}
      <div style={{ marginTop: 32 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginBottom: 10 }}>Gefahrenzone</div>
        <DeleteEventButton eventId={event.id} eventTitle={event.title} />
      </div>

      {einladiKiConfigured && <EinladiKiChat eventId={event.id} />}
    </div>
  );
}
