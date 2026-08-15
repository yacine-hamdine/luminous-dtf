import type { ReactNode, SVGProps } from "react";

/**
 * The mockups draw every icon with the Material Symbols webfont. That font is
 * not available through next/font in this Next version, and loading it from
 * Google's CDN would add an external request plus a ~100KB download for a few
 * dozen glyphs. These are the same shapes as inline SVG, matching the
 * inline-icon approach already used elsewhere in this codebase.
 */
export type IconName =
  | "arrow_forward"
  | "arrow_back"
  | "cart"
  | "check"
  | "check_circle"
  | "chevron_left"
  | "chevron_right"
  | "close"
  | "delete"
  | "download"
  | "edit"
  | "expand_more"
  | "image"
  | "info"
  | "inventory"
  | "layers"
  | "local_shipping"
  | "location_on"
  | "mail"
  | "menu"
  | "minus"
  | "orders"
  | "payments"
  | "plus"
  | "search"
  | "settings"
  | "upload"
  | "verified"
  | "warning";

const PATHS: Record<IconName, ReactNode> = {
  arrow_forward: (
    <>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </>
  ),
  arrow_back: (
    <>
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </>
  ),
  cart: (
    <>
      <circle cx="9" cy="21" r="1.5" />
      <circle cx="18" cy="21" r="1.5" />
      <path d="M2.5 3h2l2.6 12.4a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.6L21.5 7H6" />
    </>
  ),
  check: <path d="m20 6-11 11-5-5" />,
  check_circle: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  chevron_left: <path d="m15 18-6-6 6-6" />,
  chevron_right: <path d="m9 18 6-6-6-6" />,
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  delete: (
    <>
      <path d="M4 7h16" />
      <path d="M10 11v6M14 11v6" />
      <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 21h14" />
    </>
  ),
  edit: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </>
  ),
  expand_more: <path d="m6 9 6 6 6-6" />,
  image: (
    <>
      <rect height="16" rx="2" width="18" x="3" y="4" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m21 16-5-5-5 5-2-2-6 6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </>
  ),
  inventory: (
    <>
      <path d="M4 8h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />
      <rect height="4" rx="1" width="18" x="3" y="4" />
      <path d="M10 13h4" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5Z" />
      <path d="m3 14 9 5 9-5" />
    </>
  ),
  local_shipping: (
    <>
      <path d="M3 6h11v10H3z" />
      <path d="M14 9h4l3 3v4h-7z" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17.5" cy="18" r="2" />
    </>
  ),
  location_on: (
    <>
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  mail: (
    <>
      <rect height="15" rx="2" width="19" x="2.5" y="4.5" />
      <path d="m3 6 9 6 9-6" />
    </>
  ),
  menu: (
    <>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
    </>
  ),
  minus: <path d="M5 12h14" />,
  orders: (
    <>
      <path d="M6 3h12l2 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z" />
      <path d="M4 7h16" />
      <path d="M9 11h6" />
    </>
  ),
  payments: (
    <>
      <rect height="10" rx="2" width="18" x="3" y="7" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-3.6-3.6" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 7.5 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3 14.6a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 8.5l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 10 4.6V4a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1.3Z" />
    </>
  ),
  upload: (
    <>
      <path d="M12 19V7" />
      <path d="m7 11 5-5 5 5" />
      <path d="M5 21h14" />
    </>
  ),
  verified: (
    <>
      <path d="m12 3 2.2 2.1 3-.4.6 3 2.7 1.4-1.4 2.7.5 3-3 .5L14.4 18 12 16.7 9.6 18l-2.2-2.7-3-.5.5-3L3.5 9.1l2.7-1.4.6-3 3 .4Z" />
      <path d="m9.5 12 1.8 1.8 3.4-3.6" />
    </>
  ),
  warning: (
    <>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </>
  ),
};

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  /** Rendered size in px. Defaults to 24, matching the mockups' icon grid. */
  size?: number;
}

export default function Icon({ name, size = 24, className, ...rest }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      focusable="false"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      viewBox="0 0 24 24"
      width={size}
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}
