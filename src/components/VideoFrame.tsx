import React from 'react';

export type Frame = 'skater' | 'sunset' | 'cat' | 'waves' | 'code' | 'coffee' | 'dog' | 'glitch';

export function VideoFrame({
  frame = 'sunset',
  aspect,
  rounded = 12,
  style = {},
  overlay,
}: {
  frame?: Frame;
  aspect?: string;
  rounded?: number;
  style?: React.CSSProperties;
  overlay?: React.ReactNode;
}) {
  return (
    <div
      style={{
        width: '100%',
        aspectRatio: aspect,
        borderRadius: rounded,
        overflow: 'hidden',
        position: 'relative',
        background: '#000',
        ...style,
      }}
    >
      <Scene frame={frame} />
      {overlay}
    </div>
  );
}

function Scene({ frame }: { frame: Frame }) {
  switch (frame) {
    case 'sunset':
      return (
        <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', display: 'block' }}>
          <defs>
            <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#1e1b4b" />
              <stop offset="0.5" stopColor="#7c2d12" />
              <stop offset="1" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          <rect width="320" height="180" fill="url(#sky)" />
          <circle cx="160" cy="135" r="34" fill="#fef3c7" opacity="0.95" />
          <rect y="140" width="320" height="40" fill="#0a0a0a" opacity="0.55" />
          <path d="M0 145 L40 138 L80 142 L120 130 L160 138 L200 128 L240 140 L280 132 L320 138 V180 H0 Z" fill="#0a0a0a" />
        </svg>
      );
    case 'skater':
      return (
        <svg viewBox="0 0 320 320" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', display: 'block' }}>
          <defs>
            <linearGradient id="sk1" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#0f172a" />
              <stop offset="1" stopColor="#1e293b" />
            </linearGradient>
          </defs>
          <rect width="320" height="320" fill="url(#sk1)" />
          <rect y="220" width="320" height="100" fill="#334155" />
          <rect y="218" width="320" height="2" fill="#64748b" />
          <g transform="translate(140 150)">
            <circle cx="20" cy="0" r="10" fill="#0a0a0a" />
            <path d="M10 10 L25 40 L15 80 M25 40 L40 80 M5 30 L25 25 L45 35" stroke="#0a0a0a" strokeWidth="5" fill="none" strokeLinecap="round" />
            <ellipse cx="22" cy="92" rx="22" ry="3" fill="#0a0a0a" />
            <circle cx="5" cy="95" r="3" fill="#0a0a0a" />
            <circle cx="40" cy="95" r="3" fill="#0a0a0a" />
          </g>
          <path d="M40 170 L80 170 M30 185 L70 185 M50 200 L90 200" stroke="#fff" strokeOpacity="0.3" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'cat':
      return (
        <svg viewBox="0 0 320 320" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', display: 'block' }}>
          <rect width="320" height="320" fill="#451a03" />
          <rect y="240" width="320" height="80" fill="#78350f" />
          <g transform="translate(110 130)">
            <ellipse cx="50" cy="80" rx="55" ry="22" fill="#0a0a0a" />
            <circle cx="20" cy="50" r="30" fill="#0a0a0a" />
            <path d="M0 30 L10 5 L20 28 Z M40 28 L30 5 L20 28 Z" fill="#0a0a0a" />
            <circle cx="13" cy="45" r="3" fill="#fbbf24" />
            <circle cx="27" cy="45" r="3" fill="#fbbf24" />
          </g>
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', display: 'block' }}>
          <defs>
            <linearGradient id="oc" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#075985" />
              <stop offset="1" stopColor="#0c4a6e" />
            </linearGradient>
          </defs>
          <rect width="320" height="180" fill="url(#oc)" />
          <path d="M0 90 Q40 70 80 90 T160 90 T240 90 T320 90 V180 H0 Z" fill="#0369a1" opacity="0.7" />
          <path d="M0 110 Q40 95 80 110 T160 110 T240 110 T320 110 V180 H0 Z" fill="#0284c7" opacity="0.5" />
          <path d="M0 135 Q40 122 80 135 T160 135 T240 135 T320 135 V180 H0 Z" fill="#38bdf8" opacity="0.4" />
        </svg>
      );
    case 'code':
      return (
        <svg viewBox="0 0 320 320" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', display: 'block' }}>
          <rect width="320" height="320" fill="#0a0a0a" />
          {Array.from({ length: 10 }).map((_, i) => (
            <g key={i} transform={`translate(20 ${30 + i * 28})`}>
              <rect
                width={[60, 120, 80, 150, 70, 110, 90, 60, 130, 100][i]}
                height="6"
                rx="2"
                fill={['#a3e635', '#e8eaed', '#facc15', '#f87171', '#a3e635', '#e8eaed', '#a3e635', '#facc15', '#e8eaed', '#a3e635'][i]}
                opacity="0.85"
              />
              <rect
                x={[70, 130, 90, 160, 80, 120, 100, 70, 140, 110][i]}
                width={[40, 60, 100, 50, 60, 80, 50, 100, 70, 80][i]}
                height="6"
                rx="2"
                fill="#525252"
              />
            </g>
          ))}
        </svg>
      );
    case 'coffee':
      return (
        <svg viewBox="0 0 320 320" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', display: 'block' }}>
          <rect width="320" height="320" fill="#292524" />
          <ellipse cx="160" cy="230" rx="120" ry="20" fill="#1c1917" />
          <path d="M90 100 L100 230 H220 L230 100 Z" fill="#78350f" />
          <ellipse cx="160" cy="100" rx="70" ry="14" fill="#451a03" />
          <ellipse cx="160" cy="98" rx="60" ry="10" fill="#1c1917" />
          <path d="M150 70 Q145 60 152 50 Q160 40 155 30" stroke="#a8a29e" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M165 65 Q160 55 168 45 Q176 35 170 25" stroke="#a8a29e" strokeOpacity="0.4" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'dog':
      return (
        <svg viewBox="0 0 320 320" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', display: 'block' }}>
          <defs>
            <linearGradient id="gr" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#365314" />
              <stop offset="1" stopColor="#1a2e05" />
            </linearGradient>
          </defs>
          <rect width="320" height="320" fill="url(#gr)" />
          <ellipse cx="160" cy="240" rx="80" ry="14" fill="#0a0a0a" opacity="0.5" />
          <g transform="translate(105 100)">
            <ellipse cx="55" cy="100" rx="55" ry="32" fill="#92400e" />
            <ellipse cx="95" cy="60" rx="28" ry="25" fill="#92400e" />
            <path d="M70 45 L80 25 L95 50 Z M120 50 L115 25 L100 45 Z" fill="#78350f" />
            <circle cx="105" cy="60" r="3" fill="#0a0a0a" />
            <circle cx="88" cy="62" r="3" fill="#0a0a0a" />
            <ellipse cx="98" cy="75" rx="5" ry="3" fill="#0a0a0a" />
            <rect x="20" y="120" width="10" height="20" fill="#92400e" />
            <rect x="80" y="120" width="10" height="20" fill="#92400e" />
            <path d="M95 78 L100 90 L105 78 Z" fill="#f87171" />
          </g>
        </svg>
      );
    case 'glitch':
      return (
        <svg viewBox="0 0 320 320" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', display: 'block' }}>
          <rect width="320" height="320" fill="#0a0a0a" />
          {Array.from({ length: 12 }).map((_, i) => (
            <rect
              key={i}
              x={[20, 50, 10, 80, 30, 60, 90, 15, 40, 70, 25, 55][i]}
              y={i * 26}
              width={[200, 150, 250, 170, 220, 180, 140, 260, 190, 160, 230, 200][i]}
              height={[8, 4, 12, 6, 4, 10, 8, 5, 9, 6, 4, 7][i]}
              fill={['#a3e635', '#f87171', '#a3e635', '#22d3ee', '#f9a8d4', '#a3e635', '#fbbf24', '#a3e635', '#22d3ee', '#f87171', '#a3e635', '#fbbf24'][i]}
              opacity={[0.7, 0.5, 0.8, 0.6, 0.4, 0.7, 0.5, 0.6, 0.7, 0.5, 0.6, 0.7][i]}
            />
          ))}
          <rect width="320" height="320" fill="#0a0a0a" opacity="0.55" />
        </svg>
      );
  }
}
