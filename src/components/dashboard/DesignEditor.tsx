"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FONT_OPTIONS } from "@/lib/fonts";
import { TEXT_ELEMENT_LABELS, TEXT_ELEMENT_KEYS, type StyleElements, type TextElementKey, type TextElementStyle } from "@/lib/text-style";
import type { LiveDesignState } from "@/lib/live-design-state";
import { TextControls } from "@/components/editor/TextControls";
import { DateQuickEdit } from "@/components/editor/DateQuickEdit";
import { LocationQuickEdit, type LocationPatch } from "@/components/editor/LocationQuickEdit";
import { AgendaItemQuickEdit } from "@/components/editor/AgendaItemQuickEdit";
import { newAgendaItem, moveAgendaItem, type AgendaItem } from "@/lib/agenda";
import { WishlistItemQuickEdit } from "@/components/editor/WishlistItemQuickEdit";
import { newWishlistItem, moveWishlistItem, type WishlistItemData } from "@/lib/wishlist";
import { WeddingPartyMemberQuickEdit } from "@/components/editor/WeddingPartyMemberQuickEdit";
import { newWeddingPartyMember, moveWeddingPartyMember, type WeddingPartyMemberData, type WeddingPartyRole } from "@/lib/wedding-party";
import { GOOGLE_MAPS_API_KEY } from "@/lib/google-maps";
import { ContextPanel } from "@/components/editor/ContextPanel";
import { EnvelopeTab } from "@/components/dashboard/panels/EnvelopeTab";
import { MusicTab } from "@/components/dashboard/panels/MusicTab";
import { AudioInvitationTab } from "@/components/dashboard/panels/AudioInvitationTab";
import { VideoMessageTab } from "@/components/dashboard/panels/VideoMessageTab";
import { AI_TEXT_ATTEMPT_QUOTA, AI_TEXT_QUOTA_EXHAUSTED_MESSAGE } from "@/lib/ai-text-quota";
import { AI_BUDGET_EXCEEDED_MESSAGE } from "@/lib/ai-budget-constants";

// Editor-Konsistenz-Auftrag, Teil B: "Details bearbeiten" (Titel, Untertitel,
// Anlass-Label, Familie, Datum, Location, Adresse, Beschreibung) war bisher
// ein eigenes, separates Formular UNTER der Karte+dem Panel — wandert jetzt
// als eigener Tab INS Panel (siehe detailsFormSlot-Prop), damit es echt
// NEBEN statt unter der Karte liegt, im selben Zwei-Spalten-Sticky-Layout
// wie die anderen Tabs (siehe page.tsx fuer das ausgelagerte Formular selbst
// — bleibt bewusst ein normales Server-Formular/Server-Action statt hierher
// dupliziert zu werden, da diese Komponente ein Client Component ist).
const PANEL_TABS = [
  { id: "design", label: "Karten-Design" },
  { id: "details", label: "Details" },
  { id: "envelope", label: "Umschlag-Design" },
  { id: "camera", label: "Einwegkamera" },
  { id: "music", label: "Hintergrundmusik" },
  { id: "audio-invitation", label: "Audio-Einladung" },
  { id: "video-message", label: "Video-Einladung" },
];

type Colors = { primary: string; accent: string; background: string };

// Ersetzt die fruehere Kombination aus AutoSubmitForm + saveDesign-Server-
// Action + LivePreviewFrame-Remount (frameKey enthielt colorOverride/
// styleJson, jede Aenderung liess den Vorschau-iframe komplett neu laden —
// "kompletter Neustart" laut Nutzer-Feedback). Stattdessen: jede Aenderung
// aktualisiert lokalen State, schickt ihn per postMessage SOFORT in den
// iframe (HeroCard.tsx dort hoert darauf und rendert live neu, ohne
// Reload), und speichert separat, entprellt, im Hintergrund ueber
// /dashboard/events/[id]/design (gleiches Muster wie inline-text/route.ts
// fuer Titel/Untertitel).
export function DesignEditor({
  eventId,
  eventSlug,
  coverImageVersion,
  initialColors,
  initialFontId,
  initialOrnaments,
  initialElements,
  initialEventDate,
  initialEventTime,
  initialLocationName,
  initialLocationAddress,
  initialAgendaItems,
  initialWishlistItems,
  initialWeddingPartyItems,
  initialSectionOrder,
  hasOverride,
  onReset,
  envelopeVideoUrl,
  uploadEnvelopeVideoAction,
  removeEnvelopeVideoAction,
  backgroundMusicUrl,
  uploadBackgroundMusicAction,
  removeBackgroundMusicAction,
  audioInvitationUrl,
  uploadAudioInvitationAction,
  removeAudioInvitationAction,
  generateAudioInvitationSpeechAction,
  aiAudioTtsConfigured,
  hasAudioInvitationAiAccess,
  hasDescriptionForAudioTts,
  videoMessageUrl,
  uploadVideoMessageAction,
  removeVideoMessageAction,
  aiTextConfigured,
  aiTextAttemptsLeft,
  detailsFormSlot,
  cameraTabSlot,
  lookPanelSlot,
}: {
  eventId: string;
  eventSlug: string;
  // Wechselt (Media-ID oder "none"), sobald sich das Titelbild aendert
  // (Upload/Ersetzen/Hintergrund entfernen/KI-Design, siehe events/actions.ts)
  // — als iframe-key genutzt, damit die Vorschau danach WIRKLICH neu laedt.
  // Ohne das behaelt der Browser den alten iframe-Inhalt (andere Farb-/
  // Text-Aenderungen erreichen die Vorschau per postMessage OHNE Neuladen,
  // sodass hierfuer sonst nichts einen Reload ausloest) — live als Ursache
  // fuer "Titelbild-Upload aktualisiert die Editor-Vorschau nicht" gefunden.
  coverImageVersion: string;
  initialColors: Colors;
  initialFontId: string | undefined;
  initialOrnaments: boolean;
  initialElements: StyleElements | undefined;
  initialEventDate: string;
  initialEventTime: string;
  initialLocationName: string;
  initialLocationAddress: string;
  initialAgendaItems: AgendaItem[];
  initialWishlistItems: WishlistItemData[];
  initialWeddingPartyItems: WeddingPartyMemberData[];
  // Inline Ein-/Ausblenden + Umsortieren direkt am Element auf der echten
  // Gaeste-Seite (ReorderableSection.tsx) — volle Liste, dieselbe Quelle wie
  // e/[slug]/page.tsx' activeOrder (lib/section-order.ts).
  initialSectionOrder: string[];
  hasOverride: boolean;
  onReset: () => Promise<void>;
  envelopeVideoUrl: string | null;
  uploadEnvelopeVideoAction: (formData: FormData) => void;
  removeEnvelopeVideoAction: (formData: FormData) => void;
  backgroundMusicUrl: string | null;
  uploadBackgroundMusicAction: (formData: FormData) => void;
  removeBackgroundMusicAction: (formData: FormData) => void;
  audioInvitationUrl: string | null;
  uploadAudioInvitationAction: (formData: FormData) => void;
  removeAudioInvitationAction: (formData: FormData) => void;
  // KI-Audiobegruessung (Roadmap-Punkt 4) — Alternative zur eigenen
  // Aufnahme direkt im selben Panel, gleiches Server-Ermittlungsmuster wie
  // aiTextConfigured/aiTextAttemptsLeft oben.
  generateAudioInvitationSpeechAction: (formData: FormData) => void;
  aiAudioTtsConfigured: boolean;
  hasAudioInvitationAiAccess: boolean;
  hasDescriptionForAudioTts: boolean;
  videoMessageUrl: string | null;
  uploadVideoMessageAction: (formData: FormData) => void;
  removeVideoMessageAction: (formData: FormData) => void;
  // KI-Vorschlag-Button im Beschreibungstext-Panel (Teil C) — beides
  // serverseitig ermittelt (page.tsx), damit der Button nach einem Reload
  // sofort den korrekten Kontingent-Stand zeigt statt bei 0 zu starten.
  aiTextConfigured: boolean;
  aiTextAttemptsLeft: number;
  // Fertig gerendertes "Details bearbeiten"-Formular (Server Component/
  // Server Action aus page.tsx) — siehe Kommentar bei PANEL_TABS oben.
  detailsFormSlot: ReactNode;
  // Fertig gerendertes "Einwegkamera"-Panel (Server Component, siehe page.tsx).
  cameraTabSlot?: ReactNode;
  // Gesetzt bei Events mit Look: ersetzt die Karten-Einstellungen (Farben,
  // Schrift), die auf der neuen Paar-Seite nicht gelten.
  lookPanelSlot?: ReactNode;
}) {
  const router = useRouter();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [aiDescriptionLoading, setAiDescriptionLoading] = useState(false);
  const [aiDescriptionError, setAiDescriptionError] = useState<string | null>(null);
  const [aiHashtagLoading, setAiHashtagLoading] = useState(false);
  const [aiHashtagError, setAiHashtagError] = useState<string | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState(aiTextAttemptsLeft);
  const [state, setState] = useState<LiveDesignState>({
    colors: initialColors,
    fontId: initialFontId,
    ornaments: initialOrnaments,
    elements: initialElements,
    agendaItems: initialAgendaItems,
    wishlistItems: initialWishlistItems,
    weddingPartyItems: initialWeddingPartyItems,
    sectionOrder: initialSectionOrder,
  });
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [selectedKey, setSelectedKey] = useState<TextElementKey | undefined>(undefined);
  // Wie selectedAgendaId in DesignStudio.tsx: eine variable Liste hat keinen
  // festen TextElementKey, jeder Eintrag braucht seine eigene id zusaetzlich
  // zu selectedKey === "agenda".
  const [selectedAgendaItemId, setSelectedAgendaItemId] = useState<string | undefined>(undefined);
  const [selectedWishlistItemId, setSelectedWishlistItemId] = useState<string | undefined>(undefined);
  const [selectedWeddingPartyItemId, setSelectedWeddingPartyItemId] = useState<string | undefined>(undefined);
  const [activeTab, setActiveTab] = useState("design");
  // Auf schmalen Bildschirmen (siehe .editor-panel-sticky-Mobile-Regel in
  // globals.css) wird das Panel bei einer Auswahl zu einem fixierten
  // Bottom-Sheet — vorher stand es einfach im normalen Textfluss unter der
  // Karte/dem Vorschau-iframe und war dadurch praktisch unerreichbar ohne
  // langes Scrollen, obwohl es technisch da war (Bugfix). hasSelection
  // fasst alle drei sich gegenseitig ausschliessenden Auswahl-States
  // zusammen, deselectAll() ist der "X schliessen"-Handler des Sheets.
  const hasSelection = Boolean(selectedKey || selectedAgendaItemId || selectedWishlistItemId || selectedWeddingPartyItemId);
  // Body-Scroll-Sperre waehrend das mobile Bottom-Sheet offen ist — siehe
  // gleichnamiger Effekt in DesignStudio.tsx (Marketing-Customizer), reine
  // CSS-Klasse, wirkungslos ausserhalb der @media (max-width:900px)-Regel.
  useEffect(() => {
    document.body.classList.toggle("mobile-sheet-scroll-lock", hasSelection);
    return () => document.body.classList.remove("mobile-sheet-scroll-lock");
  }, [hasSelection]);
  function deselectAll() {
    setSelectedKey(undefined);
    setSelectedAgendaItemId(undefined);
    setSelectedWishlistItemId(undefined);
    setSelectedWeddingPartyItemId(undefined);
  }

  useEffect(() => {
    return () => {
      if (saveTimeout.current) clearTimeout(saveTimeout.current);
    };
  }, []);

  // Klick-Auswahl auf der Karte (siehe HeroCard.tsx, selectElement()) steuert
  // von dort aus, welches Element hier im Panel bearbeitbar ist — die Karte
  // ist die alleinige Quelle der Auswahl, dieses Panel spiegelt sie nur.
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "einladi-element-selected") return;
      const key = event.data.key as string;
      // "wishlist" ist bewusst KEIN TextElementKey (siehe lib/wishlist.ts —
      // ein Wunschartikel hat keinen eigenen Stil, also braucht es auch
      // keine TextControls-Anbindung darueber) — deshalb eigener Zweig statt
      // wie bei "agenda" einfach durchzureichen.
      if (key === "wishlist") {
        setSelectedKey(undefined);
        setSelectedAgendaItemId(undefined);
        setSelectedWishlistItemId(event.data.itemId as string);
        setSelectedWeddingPartyItemId(undefined);
      } else if (key === "wedding-party") {
        setSelectedKey(undefined);
        setSelectedAgendaItemId(undefined);
        setSelectedWishlistItemId(undefined);
        setSelectedWeddingPartyItemId(event.data.itemId as string);
      } else {
        setSelectedKey(key as TextElementKey);
        setSelectedAgendaItemId(key === "agenda" ? (event.data.itemId as string) : undefined);
        setSelectedWishlistItemId(undefined);
        setSelectedWeddingPartyItemId(undefined);
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  // Kontext-Toolbar am Element (ElementToolbar.tsx, siehe EditableSectionText.tsx
  // & Co.) meldet Groesse/Ausrichtung/Farbe/Schrift-Aenderungen direkt aus dem
  // iframe statt wie bisher nur ueber das Seitenpanel — landet auf demselben
  // setElementStyle()-Pfad wie die TextControls-Instanz im Panel, also eine
  // einzige Quelle der Wahrheit fuer state.elements.
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "einladi-style-patch") return;
      const key = event.data.key as TextElementKey;
      const patch = event.data.patch as Partial<TextElementStyle>;
      setElementStyle(key, patch);
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setElementStyle liest/schreibt state per Closure, siehe Agenda-Request-Effekt unten
  }, [state.elements]);

  // Inline Umsortieren direkt am Abschnitt (ReorderableSection.tsx) — anders
  // als beim Ablaufplan/Wunschliste (Aenderung wird hier berechnet) liefert
  // das iframe hier bereits das FERTIGE neue Array: es kennt als einziges
  // die gerade sichtbaren Geschwister-Abschnitte, ein Nachbau dieser Logik
  // hier haette dieselbe "wer ist sichtbar"-Pruefung ein zweites Mal noetig
  // gemacht. Bleibt komplett live (wie ein Textstil-Patch) — kein Neuladen.
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "einladi-section-reorder-request") return;
      const order = event.data.order as string[];
      if (!Array.isArray(order)) return;
      pushLive({ ...state, sectionOrder: order });
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pushLive liest/schreibt state per Closure, siehe Agenda-Request-Effekt unten
  }, [state]);

  // Inline Ausblenden direkt am Abschnitt — schaltet ein echtes EventModule
  // aus (dieselbe Wirkung wie der bestehende "Aktiv — ausschalten"-Button
  // auf der Dashboard-Seite), dann laedt die Vorschau neu, damit Server und
  // Anzeige garantiert uebereinstimmen (bewusst NICHT live wie Textstile/
  // Reihenfolge — siehe Kommentar in ReorderableSection.tsx).
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "einladi-section-hide-request") return;
      const key = event.data.key as string;
      fetch(`/dashboard/events/${eventId}/modules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, enabled: false }),
      })
        .then(() => {
          iframeRef.current?.contentWindow?.location.reload();
        })
        .catch(() => {
          // Ausblenden fehlgeschlagen — Abschnitt bleibt einfach sichtbar,
          // naechster Klick versucht es erneut.
        });
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [eventId]);

  // Hinzufuegen/Entfernen/Umsortieren werden von EditableAgenda.tsx nur als
  // Wunsch nach oben gemeldet (siehe Kommentar dort) — die eigentliche
  // Listenberechnung passiert hier, auf demselben state.agendaItems, das
  // auch das Panel fuer Uhrzeit/Bezeichnung/Stil-Aenderungen nutzt. So gibt
  // es nur eine einzige Quelle der Wahrheit statt zweier auseinanderlaufender Kopien.
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "einladi-agenda-request") return;
      const current = state.agendaItems ?? [];
      const { action, itemId, direction } = event.data as { action: string; itemId?: string; direction?: "up" | "down" };
      if (action === "add") {
        const item = newAgendaItem();
        pushAgenda([...current, item]);
        setSelectedKey("agenda");
        setSelectedAgendaItemId(item.id);
      } else if (action === "remove" && itemId) {
        pushAgenda(current.filter((it) => it.id !== itemId));
        if (selectedAgendaItemId === itemId) {
          setSelectedKey(undefined);
          setSelectedAgendaItemId(undefined);
        }
      } else if (action === "move" && itemId && direction) {
        pushAgenda(moveAgendaItem(current, itemId, direction));
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pushAgenda liest/schreibt ueber state per Closure, absichtlich bei jeder Aenderung neu registriert (naechster Abschnitt)
  }, [state.agendaItems, selectedAgendaItemId]);

  // Analog zum Ablaufplan-Request-Effekt oben, fuer die Wunschliste (siehe
  // EditableWishlist.tsx) — echte WishlistItem-Zeilen statt eines JSON-Bags,
  // aber dieselbe "Liste lebt hier, Karte meldet nur Wuensche"-Architektur.
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "einladi-wishlist-request") return;
      const current = state.wishlistItems ?? [];
      const { action, itemId, direction } = event.data as { action: string; itemId?: string; direction?: "up" | "down" };
      if (action === "add") {
        const item = newWishlistItem();
        pushWishlist([...current, item]);
        setSelectedKey(undefined);
        setSelectedWishlistItemId(item.id);
      } else if (action === "remove" && itemId) {
        pushWishlist(current.filter((it) => it.id !== itemId));
        if (selectedWishlistItemId === itemId) {
          setSelectedKey(undefined);
          setSelectedWishlistItemId(undefined);
        }
      } else if (action === "move" && itemId && direction) {
        pushWishlist(moveWishlistItem(current, itemId, direction));
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pushWishlist liest/schreibt ueber state per Closure, absichtlich bei jeder Aenderung neu registriert (naechster Abschnitt)
  }, [state.wishlistItems, selectedWishlistItemId]);

  // Analog zum Wunschliste-Request-Effekt, fuer Trauzeugen/Brautjungfern
  // (siehe EditableWeddingParty.tsx) — echte WeddingPartyMember-Zeilen.
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "einladi-wedding-party-request") return;
      const current = state.weddingPartyItems ?? [];
      const { action, itemId, direction, role } = event.data as {
        action: string;
        itemId?: string;
        direction?: "up" | "down";
        role?: WeddingPartyRole;
      };
      if (action === "add") {
        const item = newWeddingPartyMember(role);
        pushWeddingParty([...current, item]);
        setSelectedKey(undefined);
        setSelectedWeddingPartyItemId(item.id);
      } else if (action === "remove" && itemId) {
        pushWeddingParty(current.filter((it) => it.id !== itemId));
        if (selectedWeddingPartyItemId === itemId) {
          setSelectedKey(undefined);
          setSelectedWeddingPartyItemId(undefined);
        }
      } else if (action === "move" && itemId && direction) {
        pushWeddingParty(moveWeddingPartyMember(current, itemId, direction));
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pushWeddingParty liest/schreibt ueber state per Closure, absichtlich bei jeder Aenderung neu registriert (naechster Abschnitt)
  }, [state.weddingPartyItems, selectedWeddingPartyItemId]);

  // Bugfix: Foto-Klick auf eine Trauzeugen/Brautjungfern-Kachel im iframe
  // (siehe EditableWeddingParty.tsx) oeffnet den Datei-Dialog jetzt direkt
  // IM iframe (echter User-Klick, same-origin) und reicht die ausgewaehlte
  // Datei per postMessage hierher weiter — derselbe uploadWeddingPartyPhoto()
  // wie im Seitenpanel, nur ohne den bisher noetigen zweiten Klick dort.
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "einladi-wedding-party-photo-upload") return;
      const { itemId, file } = event.data as { itemId: string; file: File };
      if (!itemId || !file) return;
      setSelectedKey(undefined);
      setSelectedAgendaItemId(undefined);
      setSelectedWishlistItemId(undefined);
      setSelectedWeddingPartyItemId(itemId);
      uploadWeddingPartyPhoto(itemId, file);
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- uploadWeddingPartyPhoto liest/schreibt ueber state per Closure, absichtlich bei jeder Aenderung neu registriert (gleiches Muster wie die anderen Request-Effekte oben)
  }, [state.weddingPartyItems]);

  // Titel/Untertitel/Beschreibung werden weiterhin direkt im iframe per
  // InlineEditableText gespeichert (siehe HeroCard.tsx) — die meldet sich
  // per postMessage zurueck, damit die umgebende Dashboard-Seite (Titel-
  // Ueberschrift, "Details bearbeiten") sich synchronisiert. Gleiches
  // Muster wie zuvor in LivePreviewFrame.tsx.
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "einladi-inline-saved") router.refresh();
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [router]);

  function pushLive(next: LiveDesignState) {
    setState(next);
    iframeRef.current?.contentWindow?.postMessage({ type: "einladi-style-preview", state: next }, window.location.origin);

    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(() => {
      const body: Record<string, string | boolean> = {
        primary: next.colors.primary,
        accent: next.colors.accent,
        background: next.colors.background,
        fontId: next.fontId ?? "",
        ornaments: next.ornaments,
      };
      if (next.sectionOrder) body.sectionOrder = JSON.stringify(next.sectionOrder);
      for (const key of TEXT_ELEMENT_KEYS) {
        const el = next.elements?.[key];
        if (el?.size) body[`${key}Size`] = el.size;
        if (el?.color) {
          body[`${key}ColorOn`] = true;
          body[`${key}Color`] = el.color;
        }
        if (el?.fontId) body[`${key}FontId`] = el.fontId;
        if (el?.align) body[`${key}Align`] = el.align;
        if (el?.bold) body[`${key}Bold`] = true;
        if (el?.underline) body[`${key}Underline`] = true;
        if (el?.strikethrough) body[`${key}Strikethrough`] = true;
        if (el?.italic) body[`${key}Italic`] = true;
      }
      fetch(`/dashboard/events/${eventId}/design`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).catch(() => {
        // still verworfen — naechste Aenderung sendet den aktuellen Stand ohnehin erneut
      });
    }, 400);
  }

  function setColor(key: keyof Colors, value: string) {
    pushLive({ ...state, colors: { ...state.colors, [key]: value } });
  }

  function setFont(id: string) {
    pushLive({ ...state, fontId: id || undefined });
  }

  function setOrnaments(value: boolean) {
    pushLive({ ...state, ornaments: value });
  }

  function setElementStyle(key: TextElementKey, patch: Partial<TextElementStyle>) {
    const elements = { ...state.elements, [key]: { ...state.elements?.[key], ...patch } };
    pushLive({ ...state, elements });
  }

  // Datum/Uhrzeit sind eigene Event-Spalten, nicht Teil von colorOverride/
  // styleJson — deshalb eigener Speicherpfad (/date statt /design), aber
  // dieselbe postMessage/State-Mechanik: beides landet gemeinsam in einem
  // LiveDesignState-Objekt, das HeroCard.tsx als Ganzes empfaengt.
  const dateSaveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  function pushDate(next: { eventDate: string; eventTime: string }) {
    const nextState: LiveDesignState = { ...state, eventDateIso: new Date(next.eventDate).toISOString(), eventTime: next.eventTime || null };
    setState(nextState);
    iframeRef.current?.contentWindow?.postMessage({ type: "einladi-style-preview", state: nextState }, window.location.origin);

    if (dateSaveTimeout.current) clearTimeout(dateSaveTimeout.current);
    dateSaveTimeout.current = setTimeout(() => {
      fetch(`/dashboard/events/${eventId}/date`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventDate: next.eventDate, eventTime: next.eventTime || null }),
      }).catch(() => {
        // still verworfen — naechste Aenderung sendet den aktuellen Stand ohnehin erneut
      });
    }, 400);
  }

  const currentLocationName = state.locationName !== undefined ? (state.locationName ?? "") : initialLocationName;
  const currentLocationAddress = state.locationAddress !== undefined ? (state.locationAddress ?? "") : initialLocationAddress;

  // Location ist kein reines Text-Feld wie Titel/Familie (Adresse braucht
  // Places-Autocomplete + Koordinaten) — deshalb ein eigener Speicherpfad
  // wie bei pushDate() statt ueber buildDesignUpdate()/den Element-Style-Weg.
  const locationSaveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  function pushLocation(patch: LocationPatch) {
    const nextState: LiveDesignState = {
      ...state,
      locationName: patch.locationName ?? currentLocationName,
      locationAddress: patch.locationAddress ?? currentLocationAddress,
    };
    setState(nextState);
    iframeRef.current?.contentWindow?.postMessage({ type: "einladi-style-preview", state: nextState }, window.location.origin);

    if (locationSaveTimeout.current) clearTimeout(locationSaveTimeout.current);
    locationSaveTimeout.current = setTimeout(() => {
      fetch(`/dashboard/events/${eventId}/location`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationName: nextState.locationName,
          locationAddress: nextState.locationAddress,
          locationLat: patch.locationLat ?? null,
          locationLng: patch.locationLng ?? null,
        }),
      }).catch(() => {
        // still verworfen — naechste Aenderung sendet den aktuellen Stand ohnehin erneut
      });
    }, 400);
  }

  // Ablaufplan: anders als Datum/Location gibt es hier keinen eigenen
  // "initial* vs. state.x !== undefined"-Fallback, weil state.agendaItems
  // bereits beim useState(...)-Aufruf oben auf initialAgendaItems gesetzt
  // wurde — die Liste lebt von Anfang an vollstaendig in state.
  const agendaSaveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  function pushAgenda(items: AgendaItem[]) {
    const nextState: LiveDesignState = { ...state, agendaItems: items };
    setState(nextState);
    iframeRef.current?.contentWindow?.postMessage({ type: "einladi-style-preview", state: nextState }, window.location.origin);

    if (agendaSaveTimeout.current) clearTimeout(agendaSaveTimeout.current);
    agendaSaveTimeout.current = setTimeout(() => {
      fetch(`/dashboard/events/${eventId}/agenda`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      }).catch(() => {
        // still verworfen — naechste Aenderung sendet den aktuellen Stand ohnehin erneut
      });
    }, 400);
  }
  function updateAgendaItem(id: string, patch: Partial<AgendaItem>) {
    pushAgenda((state.agendaItems ?? []).map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }
  function updateAgendaItemStyle(id: string, patch: Partial<TextElementStyle>) {
    const current = (state.agendaItems ?? []).find((it) => it.id === id);
    updateAgendaItem(id, { style: { ...current?.style, ...patch } });
  }

  // Wunschliste: gleiches Push-Muster wie pushAgenda, speichert aber gegen
  // die echte WishlistItem-Tabelle (siehe /wishlist/route.ts) statt eines
  // JSON-Bags — fuer die Live-Vorschau/den Speicher-Rhythmus macht das
  // keinen Unterschied, beides ist "State hier, Server spiegelt entprellt".
  const wishlistSaveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  function pushWishlist(items: WishlistItemData[]) {
    const nextState: LiveDesignState = { ...state, wishlistItems: items };
    setState(nextState);
    iframeRef.current?.contentWindow?.postMessage({ type: "einladi-style-preview", state: nextState }, window.location.origin);

    if (wishlistSaveTimeout.current) clearTimeout(wishlistSaveTimeout.current);
    wishlistSaveTimeout.current = setTimeout(() => {
      fetch(`/dashboard/events/${eventId}/wishlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      }).catch(() => {
        // still verworfen — naechste Aenderung sendet den aktuellen Stand ohnehin erneut
      });
    }, 400);
  }
  function updateWishlistItem(id: string, patch: Partial<WishlistItemData>) {
    pushWishlist((state.wishlistItems ?? []).map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  // Trauzeugen/Brautjungfern: gleiches Push-Muster wie pushWishlist, speichert
  // gegen die echte WeddingPartyMember-Tabelle (siehe /wedding-party/route.ts).
  const weddingPartySaveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  function pushWeddingParty(items: WeddingPartyMemberData[]) {
    const nextState: LiveDesignState = { ...state, weddingPartyItems: items };
    setState(nextState);
    iframeRef.current?.contentWindow?.postMessage({ type: "einladi-style-preview", state: nextState }, window.location.origin);

    if (weddingPartySaveTimeout.current) clearTimeout(weddingPartySaveTimeout.current);
    weddingPartySaveTimeout.current = setTimeout(() => {
      fetch(`/dashboard/events/${eventId}/wedding-party`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      }).catch(() => {
        // still verworfen — naechste Aenderung sendet den aktuellen Stand ohnehin erneut
      });
    }, 400);
  }
  function updateWeddingPartyMember(id: string, patch: Partial<WeddingPartyMemberData>) {
    pushWeddingParty((state.weddingPartyItems ?? []).map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }
  // Echter Server-Upload (anders als im Gestalten-Entwurf, wo eine data:-URL
  // reicht) — es existiert bereits ein echtes Event, das Foto wird sofort
  // dauerhaft gespeichert. Ergebnis (photoId+URL) landet direkt im Eintrag,
  // die naechste debounced pushWeddingParty()-Aenderung schickt photoId beim
  // Speichern der Gesamtliste mit.
  const [weddingPartyPhotoUploading, setWeddingPartyPhotoUploading] = useState<string | null>(null);
  async function uploadWeddingPartyPhoto(id: string, file: File) {
    setWeddingPartyPhotoUploading(id);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/dashboard/events/${eventId}/wedding-party/photo`, { method: "POST", body: formData });
      if (!res.ok) throw new Error("upload failed");
      const { mediaId, url } = (await res.json()) as { mediaId: string; url: string };
      updateWeddingPartyMember(id, { photoId: mediaId, photoUrl: url });
    } catch {
      // Fehlschlag bewusst still — der Eintrag behaelt sein bisheriges Foto,
      // der Gastgeber kann den Upload jederzeit erneut versuchen.
    } finally {
      setWeddingPartyPhotoUploading(null);
    }
  }

  // KI-Vorschlag fuer den Beschreibungstext (Teil C) — ruft dieselbe
  // generateAndRecordAttempt()-Logik wie die Text-Assistent-Seite auf (siehe
  // suggest-description/route.ts), aber die Route schreibt das Ergebnis
  // direkt in Event.description (kein Formular/Zwischenschritt hier). Die
  // eigentliche Textanzeige lebt in EditableDescription.tsx INNERHALB des
  // Vorschau-iframes (nicht in diesem Panel) — deshalb genuegt kein
  // postMessage, sondern der iframe wird neu geladen, sobald die Route den
  // neuen Text bestaetigt hat.
  async function suggestDescription() {
    if (attemptsLeft <= 0 || aiDescriptionLoading) return;
    setAiDescriptionLoading(true);
    setAiDescriptionError(null);
    try {
      const response = await fetch(`/dashboard/events/${eventId}/text/suggest-description`, { method: "POST" });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) {
        if (json?.error === "quota") setAttemptsLeft(0);
        throw new Error(json?.error === "budget" ? "budget" : "failed");
      }
      setAttemptsLeft(json.attemptsLeft);
      iframeRef.current?.contentWindow?.location.reload();
    } catch (err) {
      setAiDescriptionError(
        err instanceof Error && err.message === "budget"
          ? AI_BUDGET_EXCEEDED_MESSAGE
          : "Der KI-Vorschlag ist gerade nicht verfügbar. Bitte später erneut versuchen."
      );
    } finally {
      setAiDescriptionLoading(false);
    }
  }

  // KI-Vorschlag fuer den Hashtag-Text (Social-Media-Sektion) — gleiches
  // Muster wie suggestDescription() oben, aber ohne Kontingent-Zaehlung
  // (siehe generateHashtagSuggestions()-Kommentar): kein attemptsLeft, der
  // Button bleibt nach jedem Klick aktiv.
  async function suggestHashtags() {
    if (aiHashtagLoading) return;
    setAiHashtagLoading(true);
    setAiHashtagError(null);
    try {
      const response = await fetch(`/dashboard/events/${eventId}/text/suggest-hashtags`, { method: "POST" });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) {
        throw new Error(json?.error === "budget" ? "budget" : "failed");
      }
      iframeRef.current?.contentWindow?.location.reload();
    } catch (err) {
      setAiHashtagError(
        err instanceof Error && err.message === "budget"
          ? AI_BUDGET_EXCEEDED_MESSAGE
          : "Der KI-Vorschlag ist gerade nicht verfügbar. Bitte später erneut versuchen."
      );
    } finally {
      setAiHashtagLoading(false);
    }
  }

  const currentEventDate = state.eventDateIso ? state.eventDateIso.slice(0, 10) : initialEventDate;
  const currentEventTime = state.eventTime !== undefined ? (state.eventTime ?? "") : initialEventTime;

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "flex-start" }}>
      {/* Editor-Konsistenz-Auftrag, Teil B: Vorschau vergroessert (vorher
          1 1 480px/280px fix — knapper als der Gestalten-Bereich, dessen
          .studio-grid 1fr/minmax(280px,340px) nutzt). Karte waechst per
          flex-grow im verfuegbaren Raum, Panel etwas breiter (300px statt
          280px). Basis-Werte bewusst NICHT auf 560/320 gesetzt: das
          umgebende Dashboard-<main> ist auf maxWidth 960px begrenzt
          (dashboard/layout.tsx), die Karte selbst hat noch eigenes Padding
          — der real verfuegbare Platz fuer dieses Flex-Paar liegt bei ca.
          858px. Da flex-wrap Zeilenumbrueche anhand der SUMME der
          Basis-Werte entscheidet (vor Anwendung von grow/shrink), haette
          560+300+24 > 858 die Karte trotz Schrumpf-Faehigkeit immer in eine
          eigene Zeile gezwungen — das Panel waere darunter gelandet statt
          daneben, und genau das sollte dieser Umbau ja verhindern. */}
      <div style={{ flex: "2 1 460px", minWidth: 320, order: 1 }}>
        <div style={{ fontSize: 11.5, color: "var(--ink-faint)", marginBottom: 8 }}>
          {lookPanelSlot
            ? "Namen und Datum ändert ihr im Reiter „Details“."
            : "Tipp: Titel, Untertitel und Beschreibung direkt in der Vorschau anklicken und bearbeiten."}
        </div>
        <div className="card" style={{ height: "min(82vh, 920px)", minHeight: 560 }}>
          <iframe
            key={coverImageVersion}
            ref={iframeRef}
            title="Vorschau der Einladungsseite"
            src={`/e/${eventSlug}?dashboardPreview=1`}
            style={{ width: "100%", height: "100%", border: "none" }}
          />
        </div>
      </div>
      <div
        className={`editor-panel-sticky${hasSelection && activeTab === "design" ? " mobile-edit-sheet-open" : ""}`}
        style={{ flex: "0 0 300px", minWidth: 280, order: 2 }}
      >
        {hasSelection && activeTab === "design" && (
          <button type="button" className="mobile-sheet-close" onClick={deselectAll} aria-label="Bearbeitung schließen">
            ✕
          </button>
        )}
        <ContextPanel
          tabs={lookPanelSlot ? PANEL_TABS.map((t) => (t.id === "design" ? { ...t, label: "Look & Foto" } : t)) : PANEL_TABS}
          activeTabId={activeTab}
          onTabChange={setActiveTab}
        >
          {activeTab === "details" ? (
            detailsFormSlot
          ) : activeTab === "camera" ? (
            cameraTabSlot
          ) : activeTab === "envelope" ? (
            <EnvelopeTab
              eventId={eventId}
              envelopeVideoUrl={envelopeVideoUrl}
              uploadAction={uploadEnvelopeVideoAction}
              removeAction={removeEnvelopeVideoAction}
            />
          ) : activeTab === "music" ? (
            <MusicTab
              eventId={eventId}
              backgroundMusicUrl={backgroundMusicUrl}
              uploadAction={uploadBackgroundMusicAction}
              removeAction={removeBackgroundMusicAction}
            />
          ) : activeTab === "audio-invitation" ? (
            <AudioInvitationTab
              eventId={eventId}
              audioInvitationUrl={audioInvitationUrl}
              uploadAction={uploadAudioInvitationAction}
              removeAction={removeAudioInvitationAction}
              generateSpeechAction={generateAudioInvitationSpeechAction}
              aiAudioTtsConfigured={aiAudioTtsConfigured}
              hasAiAccess={hasAudioInvitationAiAccess}
              hasDescription={hasDescriptionForAudioTts}
            />
          ) : activeTab === "video-message" ? (
            <VideoMessageTab
              eventId={eventId}
              videoMessageUrl={videoMessageUrl}
              uploadAction={uploadVideoMessageAction}
              removeAction={removeVideoMessageAction}
            />
          ) : lookPanelSlot && !hasSelection ? (
            lookPanelSlot
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {/* Ausgewaehltes Element steht ZUERST im Panel (wie in
                  DesignStudio.tsx) — Klick auf ein Kartenelement soll das
                  Panel sofort, ohne Scrollen, auf genau dieses Element
                  ausrichten. "Abwählen" (bzw. der onDeselect-Callback der
                  TextControls) fuehrt zurueck zum allgemeinen Karten-
                  Design-Bereich darunter. */}
              {selectedKey === "date" ? (
                <div style={{ borderBottom: "1px solid var(--line)", paddingBottom: 12, marginBottom: 4 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)" }}>{TEXT_ELEMENT_LABELS.date}</div>
                    <button
                      type="button"
                      onClick={() => setSelectedKey(undefined)}
                      style={{ fontSize: 11, color: "var(--ink-faint)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                    >
                      Abwählen
                    </button>
                  </div>
                  <DateQuickEdit eventDate={currentEventDate} eventTime={currentEventTime} onChange={pushDate} />
                </div>
              ) : selectedKey === "location" ? (
                <div style={{ borderBottom: "1px solid var(--line)", paddingBottom: 12, marginBottom: 4 }}>
                  <LocationQuickEdit
                    apiKey={GOOGLE_MAPS_API_KEY}
                    locationName={currentLocationName}
                    locationAddress={currentLocationAddress}
                    onChange={pushLocation}
                  />
                  <div style={{ borderTop: "1px solid var(--line)", paddingTop: 12, marginTop: 12 }}>
                    <TextControls
                      elementKey="location"
                      label={TEXT_ELEMENT_LABELS.location}
                      style={state.elements?.location ?? {}}
                      defaultColor={state.colors.primary}
                      onChange={(patch) => setElementStyle("location", patch)}
                      onDeselect={() => setSelectedKey(undefined)}
                    />
                  </div>
                </div>
              ) : selectedKey === "description" ? (
                <div style={{ borderBottom: "1px solid var(--line)", paddingBottom: 12, marginBottom: 4 }}>
                  <TextControls
                    elementKey="description"
                    label={TEXT_ELEMENT_LABELS.description}
                    style={state.elements?.description ?? {}}
                    defaultColor={state.colors.primary}
                    onChange={(patch) => setElementStyle("description", patch)}
                    onDeselect={() => setSelectedKey(undefined)}
                  />
                  {aiTextConfigured && (
                    <div style={{ borderTop: "1px solid var(--line)", paddingTop: 12, marginTop: 12 }}>
                      {attemptsLeft > 0 ? (
                        <>
                          <button
                            type="button"
                            onClick={suggestDescription}
                            disabled={aiDescriptionLoading}
                            className="btn btn-ghost"
                            style={{ padding: "9px 16px", fontSize: 12.5, width: "100%" }}
                          >
                            {aiDescriptionLoading ? "Generiert …" : "✨ KI-Vorschlag"}
                          </button>
                          <div style={{ fontSize: 11, color: "var(--ink-faint)", marginTop: 6 }}>
                            {attemptsLeft} von {AI_TEXT_ATTEMPT_QUOTA} KI-Vorschlägen übrig
                          </div>
                        </>
                      ) : (
                        <div style={{ fontSize: 11.5, color: "var(--ink-faint)" }}>{AI_TEXT_QUOTA_EXHAUSTED_MESSAGE}</div>
                      )}
                      {aiDescriptionError && (
                        <div style={{ fontSize: 11, color: "#B2543A", marginTop: 6 }}>{aiDescriptionError}</div>
                      )}
                    </div>
                  )}
                </div>
              ) : selectedKey === "agenda" && selectedAgendaItemId ? (
                (() => {
                  const item = (state.agendaItems ?? []).find((it) => it.id === selectedAgendaItemId);
                  if (!item) return null;
                  return (
                    <div style={{ borderBottom: "1px solid var(--line)", paddingBottom: 12, marginBottom: 4 }}>
                      <TextControls
                        elementKey="agenda"
                        label={TEXT_ELEMENT_LABELS.agenda}
                        style={item.style ?? {}}
                        defaultColor={state.colors.primary}
                        onChange={(patch) => updateAgendaItemStyle(item.id, patch)}
                        onDeselect={() => {
                          setSelectedKey(undefined);
                          setSelectedAgendaItemId(undefined);
                        }}
                      />
                      <div style={{ borderTop: "1px solid var(--line)", paddingTop: 12, marginTop: 12 }}>
                        <AgendaItemQuickEdit
                          time={item.time}
                          label={item.label}
                          onChange={(patch) => updateAgendaItem(item.id, patch)}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            pushAgenda((state.agendaItems ?? []).filter((it) => it.id !== item.id));
                            setSelectedKey(undefined);
                            setSelectedAgendaItemId(undefined);
                          }}
                          className="btn btn-ghost"
                          style={{ marginTop: 12, padding: "8px 14px", fontSize: 12, width: "100%" }}
                        >
                          Eintrag löschen
                        </button>
                      </div>
                    </div>
                  );
                })()
              ) : selectedWishlistItemId ? (
                (() => {
                  const item = (state.wishlistItems ?? []).find((it) => it.id === selectedWishlistItemId);
                  if (!item) return null;
                  return (
                    <div style={{ borderBottom: "1px solid var(--line)", paddingBottom: 12, marginBottom: 4 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)" }}>Wunschlisten-Artikel</div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedKey(undefined);
                            setSelectedWishlistItemId(undefined);
                          }}
                          style={{ fontSize: 11, color: "var(--ink-faint)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                        >
                          Abwählen
                        </button>
                      </div>
                      <WishlistItemQuickEdit
                        type={item.type}
                        title={item.title}
                        description={item.description}
                        url={item.url}
                        onChange={(patch) => updateWishlistItem(item.id, patch)}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          pushWishlist((state.wishlistItems ?? []).filter((it) => it.id !== item.id));
                          setSelectedKey(undefined);
                          setSelectedWishlistItemId(undefined);
                        }}
                        className="btn btn-ghost"
                        style={{ marginTop: 12, padding: "8px 14px", fontSize: 12, width: "100%" }}
                      >
                        Artikel löschen
                      </button>
                    </div>
                  );
                })()
              ) : selectedWeddingPartyItemId ? (
                (() => {
                  const item = (state.weddingPartyItems ?? []).find((it) => it.id === selectedWeddingPartyItemId);
                  if (!item) return null;
                  return (
                    <div style={{ borderBottom: "1px solid var(--line)", paddingBottom: 12, marginBottom: 4 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)" }}>Trauzeuge/Brautjungfer</div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedKey(undefined);
                            setSelectedWeddingPartyItemId(undefined);
                          }}
                          style={{ fontSize: 11, color: "var(--ink-faint)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                        >
                          Abwählen
                        </button>
                      </div>
                      <WeddingPartyMemberQuickEdit
                        role={item.role}
                        name={item.name}
                        onChange={(patch) => updateWeddingPartyMember(item.id, patch)}
                      />
                      <label className="btn btn-ghost" style={{ marginTop: 12, padding: "8px 14px", fontSize: 12, width: "100%", display: "block", textAlign: "center", cursor: "pointer" }}>
                        {weddingPartyPhotoUploading === item.id ? "Lädt hoch…" : item.photoId ? "Foto ersetzen" : "Foto hochladen"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          style={{ display: "none" }}
                          disabled={weddingPartyPhotoUploading === item.id}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) uploadWeddingPartyPhoto(item.id, file);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          pushWeddingParty((state.weddingPartyItems ?? []).filter((it) => it.id !== item.id));
                          setSelectedKey(undefined);
                          setSelectedWeddingPartyItemId(undefined);
                        }}
                        className="btn btn-ghost"
                        style={{ marginTop: 8, padding: "8px 14px", fontSize: 12, width: "100%" }}
                      >
                        Eintrag löschen
                      </button>
                    </div>
                  );
                })()
              ) : selectedKey ? (
                <div style={{ borderBottom: "1px solid var(--line)", paddingBottom: 12, marginBottom: 4 }}>
                  <TextControls
                    elementKey={selectedKey}
                    label={TEXT_ELEMENT_LABELS[selectedKey]}
                    style={state.elements?.[selectedKey] ?? {}}
                    defaultColor={state.colors.primary}
                    onChange={(patch) => setElementStyle(selectedKey, patch)}
                    onDeselect={() => setSelectedKey(undefined)}
                  />
                  {selectedKey === "loveStoryText" && aiTextConfigured && (
                    <a
                      href={`/dashboard/events/${eventId}/love-story`}
                      className="btn btn-ghost"
                      style={{ display: "block", textAlign: "center", padding: "9px 16px", fontSize: 12.5, marginTop: 12 }}
                    >
                      ✨ Zum Kennenlern-Formular →
                    </a>
                  )}
                  {selectedKey === "socialMediaText" && aiTextConfigured && (
                    <div style={{ borderTop: "1px solid var(--line)", paddingTop: 12, marginTop: 12 }}>
                      <button
                        type="button"
                        onClick={suggestHashtags}
                        disabled={aiHashtagLoading}
                        className="btn btn-ghost"
                        style={{ padding: "9px 16px", fontSize: 12.5, width: "100%" }}
                      >
                        {aiHashtagLoading ? "Generiert …" : "✨ KI-Vorschlag"}
                      </button>
                      {aiHashtagError && (
                        <div style={{ fontSize: 11, color: "#B2543A", marginTop: 6 }}>{aiHashtagError}</div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ fontSize: 12, color: "var(--ink-faint)" }}>
                  Klicke Anlass-Label, Titel, Untertitel, Familiennamen, Datum, Ort, Ablaufplan-Eintraege,
                  Gästebuch-, Wunschlisten-, Musikwünsche-, Countdown-, Kalender-, Zusagen-, Sitzplan-,
                  Galerie-, Dresscode-, Social-Media-, Menükarte-, Dankeskarte-, Audio- oder Video-Einladung-
                  Texte direkt in der Vorschau an, um genau dieses Element einzustellen.
                </div>
              )}

              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--ink)", marginTop: 4 }}>Karten-Design</div>
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "var(--ink-soft)" }}>
                Primär (Text)
                <input type="color" value={state.colors.primary} onChange={(e) => setColor("primary", e.target.value)} style={{ width: "100%", height: 40, border: "1px solid var(--line)", cursor: "pointer" }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "var(--ink-soft)" }}>
                Akzent
                <input type="color" value={state.colors.accent} onChange={(e) => setColor("accent", e.target.value)} style={{ width: "100%", height: 40, border: "1px solid var(--line)", cursor: "pointer" }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "var(--ink-soft)" }}>
                Hintergrund
                <input type="color" value={state.colors.background} onChange={(e) => setColor("background", e.target.value)} style={{ width: "100%", height: 40, border: "1px solid var(--line)", cursor: "pointer" }} />
              </label>

              <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "var(--ink-soft)" }}>
                Schriftart
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(74px, 1fr))", gap: 6 }}>
                  <label className="customizer-font-btn" style={{ display: "block", cursor: "pointer", position: "relative" }}>
                    <input type="radio" name="fontId" checked={!state.fontId} onChange={() => setFont("")} style={{ position: "absolute", opacity: 0, pointerEvents: "none" }} />
                    <span style={{ display: "block", fontFamily: "var(--font-display)", fontStyle: "italic" }}>Aa</span>
                    <small style={{ display: "block", fontFamily: "var(--font-body)", fontSize: 9.5, marginTop: 4 }}>Standard</small>
                  </label>
                  {FONT_OPTIONS.map((f) => (
                    <label key={f.id} className="customizer-font-btn" style={{ display: "block", cursor: "pointer", position: "relative" }}>
                      <input type="radio" name="fontId" checked={state.fontId === f.id} onChange={() => setFont(f.id)} style={{ position: "absolute", opacity: 0, pointerEvents: "none" }} />
                      <span style={{ display: "block", fontFamily: f.cssVar, fontStyle: f.italic ? "italic" : "normal", textTransform: f.uppercase ? "uppercase" : "none" }}>Aa</span>
                      <small style={{ display: "block", fontFamily: "var(--font-body)", fontSize: 9.5, marginTop: 4 }}>{f.label}</small>
                    </label>
                  ))}
                </div>
              </div>

              <label className="customizer-toggle">
                <input type="checkbox" checked={state.ornaments} onChange={(e) => setOrnaments(e.target.checked)} />
                <span className="customizer-switch" aria-hidden="true" />
                <span className="customizer-toggle-text">Verzierungen (Eck-Ornamente) anzeigen</span>
              </label>

              <span style={{ fontSize: 11, color: "var(--ink-faint)" }}>Änderungen werden automatisch gespeichert.</span>

              {hasOverride && (
                <button type="button" onClick={onReset} className="btn btn-ghost" style={{ padding: "9px 14px", fontSize: 12, width: "100%" }}>
                  Zurücksetzen auf Vorlage
                </button>
              )}
            </div>
          )}
        </ContextPanel>
      </div>
    </div>
  );
}
