import React from 'react';

type IconProps = { s?: number; style?: React.CSSProperties; color?: string };

const make = (path: React.ReactNode) => ({ s = 20, style, color }: IconProps) => (
  <svg
    width={s}
    height={s}
    viewBox="0 0 20 20"
    fill="none"
    style={{ flexShrink: 0, color, ...style }}
    aria-hidden
  >
    {path}
  </svg>
);

const stroke = { stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const I = {
  upload: make(
    <>
      <path d="M10 14V4M10 4l-4 4M10 4l4 4" {...stroke} />
      <path d="M3 13v3a1 1 0 001 1h12a1 1 0 001-1v-3" {...stroke} />
    </>,
  ),
  play: make(<path d="M6 4l10 6-10 6V4z" fill="currentColor" />),
  pause: make(
    <>
      <rect x="5" y="4" width="3.5" height="12" rx="1" fill="currentColor" />
      <rect x="11.5" y="4" width="3.5" height="12" rx="1" fill="currentColor" />
    </>,
  ),
  reverse: make(
    <>
      <path d="M16 5H7a4 4 0 000 8h2" {...stroke} />
      <path d="M9 2L6 5l3 3" {...stroke} />
      <path d="M13 16l3-3-3-3" {...stroke} />
    </>,
  ),
  crop: make(<path d="M5 1v14h14M1 5h14v14" {...stroke} />),
  scissors: make(
    <>
      <circle cx="5" cy="5" r="2.5" {...stroke} />
      <circle cx="5" cy="15" r="2.5" {...stroke} />
      <path d="M7 6.5l10 9M7 13.5l10-9" {...stroke} />
    </>,
  ),
  resolution: make(
    <>
      <rect x="2.5" y="4.5" width="15" height="11" rx="1.5" {...stroke} />
      <path d="M6 12V8M6 8h4M14 8v4M14 12h-4" {...stroke} />
    </>,
  ),
  fps: make(
    <>
      <circle cx="10" cy="10" r="7.5" {...stroke} />
      <path d="M10 5.5V10l3 2" {...stroke} />
    </>,
  ),
  palette: make(
    <>
      <path d="M10 2.5a7.5 7.5 0 100 15c1 0 1.5-.7 1.5-1.5 0-.4-.2-.7-.4-1-.2-.3-.4-.6-.4-1 0-.8.7-1.5 1.5-1.5h1.7A4.6 4.6 0 0017.5 8 7.5 7.5 0 0010 2.5z" {...stroke} />
      <circle cx="6.5" cy="9" r="1" fill="currentColor" />
      <circle cx="9.5" cy="6" r="1" fill="currentColor" />
      <circle cx="13.5" cy="7.5" r="1" fill="currentColor" />
    </>,
  ),
  settings: make(
    <>
      <circle cx="10" cy="10" r="2.5" {...stroke} />
      <path d="M10 1.5v3M10 15.5v3M3.5 10h-2M18.5 10h-2M5.5 5.5L4 4M16 16l-1.5-1.5M5.5 14.5L4 16M16 4l-1.5 1.5" {...stroke} />
    </>,
  ),
  close: make(<path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" />),
  chevron: make(<path d="M7 4l6 6-6 6" {...stroke} />),
  chevronDown: make(<path d="M5 7l5 6 5-6" {...stroke} />),
  share: make(
    <>
      <path d="M10 13V3M10 3L6.5 6.5M10 3l3.5 3.5" {...stroke} />
      <path d="M3 12v4a1 1 0 001 1h12a1 1 0 001-1v-4" {...stroke} />
    </>,
  ),
  download: make(
    <>
      <path d="M10 3v10M10 13l-4-4M10 13l4-4" {...stroke} />
      <path d="M3 15v1a1 1 0 001 1h12a1 1 0 001-1v-1" {...stroke} />
    </>,
  ),
  trash: make(
    <path d="M3.5 5.5h13M8 5.5V4a1 1 0 011-1h2a1 1 0 011 1v1.5M5.5 5.5l.5 11a1 1 0 001 1h6a1 1 0 001-1l.5-11" {...stroke} />,
  ),
  plus: make(<path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />),
  check: make(<path d="M4 10.5l4 4 8-9" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />),
  more: make(
    <>
      <circle cx="4" cy="10" r="1.5" fill="currentColor" />
      <circle cx="10" cy="10" r="1.5" fill="currentColor" />
      <circle cx="16" cy="10" r="1.5" fill="currentColor" />
    </>,
  ),
  film: make(
    <>
      <rect x="2.5" y="3.5" width="15" height="13" rx="1.5" {...stroke} />
      <path d="M2.5 6.5h15M2.5 13.5h15M6 3.5v13M14 3.5v13" stroke="currentColor" strokeWidth={1.6} />
    </>,
  ),
  sparkle: make(<path d="M10 2l1.8 5.2L17 9l-5.2 1.8L10 16l-1.8-5.2L3 9l5.2-1.8L10 2z" fill="currentColor" />),
  rocket: make(
    <>
      <path d="M14 2c-3 0-7 3-8 7l-2 1 4 4 1-2c4-1 7-5 7-8 0-1-1-2-2-2z" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" />
      <circle cx="12.5" cy="7.5" r="1.5" fill="currentColor" />
      <path d="M4 14l-2 4 4-2" {...stroke} />
    </>,
  ),
  search: make(
    <>
      <circle cx="9" cy="9" r="5.5" {...stroke} />
      <path d="M13 13l4 4" {...stroke} />
    </>,
  ),
  grid: make(
    <>
      <rect x="3" y="3" width="6" height="6" rx="1" {...stroke} />
      <rect x="11" y="3" width="6" height="6" rx="1" {...stroke} />
      <rect x="3" y="11" width="6" height="6" rx="1" {...stroke} />
      <rect x="11" y="11" width="6" height="6" rx="1" {...stroke} />
    </>,
  ),
  folder: make(<path d="M2.5 5a1 1 0 011-1h4l2 2h7a1 1 0 011 1v8a1 1 0 01-1 1H3.5a1 1 0 01-1-1V5z" {...stroke} />),
  copy: make(
    <>
      <rect x="3" y="3" width="11" height="11" rx="1.5" {...stroke} />
      <path d="M6 17h9a1 1 0 001-1V7" {...stroke} />
    </>,
  ),
  drag: make(
    <>
      <circle cx="7" cy="5" r="1.2" fill="currentColor" />
      <circle cx="13" cy="5" r="1.2" fill="currentColor" />
      <circle cx="7" cy="10" r="1.2" fill="currentColor" />
      <circle cx="13" cy="10" r="1.2" fill="currentColor" />
      <circle cx="7" cy="15" r="1.2" fill="currentColor" />
      <circle cx="13" cy="15" r="1.2" fill="currentColor" />
    </>,
  ),
  list: make(<path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />),
  arrowDown: make(
    <path d="M3 10l5 5 5-5M8 15V1" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />,
  ),
  refresh: make(
    <path
      d="M3 6h7a3 3 0 110 6H6m0 0l2-2m-2 2l2 2"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
  ),
  warning: make(
    <>
      <path d="M10 2L1 18h18L10 2z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M10 8v4M10 15v.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </>,
  ),
};

export type IconName = keyof typeof I;
