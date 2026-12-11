import { useId } from "react";
import { script } from "../fonts";

// Wachssiegel mit den Anfangsbuchstaben des Paares (erst die Braut, dann der
// Braeutigam). Komplett als SVG gezeichnet: unregelmaessiger Wachsrand,
// erhabener Ring und Buchstaben, alles von einem Licht-Filter "gepraegt".
export function WaxSeal({ initials, wax, className }: { initials: [string, string]; wax: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const [a, b] = initials;
  // Breite Schreibschrift-Buchstaben (M, W …) etwas kleiner, damit sie im Ring bleiben.
  const size = (letter: string) => (/[MWmwHKNQ]/.test(letter) ? 31 : 40);
  return (
    <svg className={className} viewBox="-64 -64 128 128" aria-hidden="true">
      <defs>
        <filter id={`w${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id={`e${id}`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="h" />
          <feDiffuseLighting in="h" surfaceScale="3.2" diffuseConstant="1" lightingColor="#fff" result="d">
            <feDistantLight azimuth="235" elevation="50" />
          </feDiffuseLighting>
          <feSpecularLighting in="h" surfaceScale="3.2" specularConstant="0.75" specularExponent="22" lightingColor="#fff" result="s">
            <feDistantLight azimuth="235" elevation="50" />
          </feSpecularLighting>
          <feFlood floodColor={wax} result="c" />
          <feComposite in="d" in2="c" operator="arithmetic" k1="1.31" result="lit" />
          <feComposite in="s" in2="lit" operator="arithmetic" k2="0.8" k3="1" result="all" />
          <feComponentTransfer in="SourceAlpha" result="m">
            <feFuncA type="linear" slope="30" />
          </feComponentTransfer>
          <feComposite in="all" in2="m" operator="in" />
        </filter>
        <filter id={`s${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>
      <ellipse cx="2" cy="6" rx="50" ry="48" fill="#2b1d10" opacity="0.32" filter={`url(#s${id})`} />
      <g filter={`url(#e${id})`}>
        <g filter={`url(#w${id})`}>
          <circle r="51" fillOpacity="0.4" />
          <circle r="47" fillOpacity="0.18" />
        </g>
        <circle r="41" fill="none" stroke="#000" strokeOpacity="0.85" strokeWidth="2.6" />
        <circle r="36.5" fill="none" stroke="#000" strokeOpacity="0.6" strokeWidth="1" />
        <circle r="35" fillOpacity="0.08" />
        <g fontFamily={script.style.fontFamily} textAnchor="middle" fillOpacity="0.95">
          <text x="-13" y="8" fontSize={size(a)}>
            {a}
          </text>
          <text x="13" y="15" fontSize={size(b)}>
            {b}
          </text>
          <text x="1" y="23" fontSize="12">
            &amp;
          </text>
        </g>
      </g>
    </svg>
  );
}
