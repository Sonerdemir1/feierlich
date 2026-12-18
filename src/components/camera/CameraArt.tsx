// Kleine Zeichnung einer Einwegkamera in der Farbe des Modells.
export function CameraArt({ body, ink }: { body: string; ink: string }) {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true" width="100%">
      <rect x="14" y="8" width="26" height="12" rx="3" fill={ink} opacity="0.75" />
      <rect x="4" y="16" width="112" height="60" rx="11" fill={body} />
      <rect x="4" y="30" width="112" height="28" fill={ink} opacity="0.14" />
      <circle cx="62" cy="45" r="22" fill="#171412" />
      <circle cx="62" cy="45" r="14" fill="#2c3440" />
      <circle cx="56" cy="39" r="4" fill="#fff" opacity="0.75" />
      <rect x="14" y="24" width="20" height="13" rx="2.5" fill="#fdf6df" />
      <rect x="92" y="23" width="14" height="10" rx="2" fill="#171412" opacity="0.85" />
      <circle cx="102" cy="13" r="5" fill={ink} opacity="0.55" />
    </svg>
  );
}
