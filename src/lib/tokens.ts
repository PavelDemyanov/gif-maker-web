export const T = {
  bg: '#0a0a0a',
  surface: '#141414',
  surface2: '#1a1a1a',
  surface3: '#222222',
  border: '#262626',
  borderHi: '#333333',
  text: '#f4f4f4',
  textDim: '#a8a8a8',
  muted: '#6b6b6b',
  faint: '#3a3a3a',
  accent: '#a3e635',
  accentInk: '#0a0a0a',
  accentDim: '#65a30d',
  warn: '#fbbf24',
  danger: '#f87171',
  ok: '#a3e635',
  font: '-apple-system, BlinkMacSystemFont, "Inter", "SF Pro Text", system-ui, sans-serif',
  mono: '"JetBrains Mono", "SF Mono", ui-monospace, Menlo, monospace',
} as const;

export type Tokens = typeof T;
