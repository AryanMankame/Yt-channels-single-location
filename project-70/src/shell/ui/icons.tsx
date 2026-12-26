import type { SVGProps } from "react";
import type { Path } from "../nav";

const base: SVGProps<SVGSVGElement> = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };

/** Each place, drawn as what you see when you arrive there. */
export function PlaceIcon({ place }: { place: Path }) {
  switch (place) {
    case "/training":
      return (
        <svg {...base}>
          <path d="M3 19.5h18M5.5 19.5V9.5l2.5-1v11M11 19.5v-14l2.8-1.2v15.2M17 19.5v-8l2-.8v8.8" />
        </svg>
      );
    case "/observatory":
      return (
        <svg {...base}>
          <path d="M4 15.5a8 8 0 0 1 16 0M3 15.5h18M6.5 19.5h11M12 7.5V4M9.4 11.6l4.6-2.4" />
        </svg>
      );
    case "/arena":
      return (
        <svg {...base}>
          <ellipse cx="12" cy="13.5" rx="9" ry="5" />
          <path d="M12 8.5v10M3.6 10.6C5 7 8.200 5 12 5s7 2 8.400 5.600" />
        </svg>
      );
    case "/archive":
      return (
        <svg {...base}>
          <path d="M8.400 6.500h7.200l1.300 5.700-1.500 7.300H8.600l-1.500-7.300zM10 6.500V4h4v2.500M12 10.500v4.500" />
        </svg>
      );
    default:
      return (
        <svg {...base}>
          <path d="M4 12a8 8 0 0 1 16 0" />
          <path d="M2.500 12h19" />
          <path d="M5.300 15.500c1.300 2.700 3.800 4.500 6.700 4.500s5.400-1.800 6.700-4.500" opacity="0.5" />
        </svg>
      );
  }
}

export const Close = () => (
  <svg {...base}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
export const Gear = () => (
  <svg {...base}>
    <path d="M4 7.500h9M18.500 7.500H20M4 16.500h1.500M11 16.500h9" />
    <circle cx="15.800" cy="7.500" r="2.600" />
    <circle cx="8.300" cy="16.500" r="2.600" />
  </svg>
);
export const Mic = () => (
  <svg {...base}>
    <rect x="9" y="3.500" width="6" height="11" rx="3" />
    <path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v2.500" />
  </svg>
);
export const Stop = () => (
  <svg {...base}>
    <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none" />
  </svg>
);
