import React, { useEffect } from 'react';

interface CelebrationConfettiProps {
  activeKey: number;
  onComplete?: () => void;
}

interface ParticleSpec {
  id: number;
  leftPct: number;
  delayMs: number;
  durationMs: number;
  driftPx: number;
  spinDeg: number;
  sizePx: number;
  kind: 'fern' | 'paw';
  color: string;
}

const COLORS = ['#0F766E', '#15803D', '#B45309', '#115E59', '#D97706'];

const PARTICLES: ParticleSpec[] = Array.from({ length: 32 }, (_, i) => ({
  id: i,
  leftPct: ((i * 31 + 7) % 94) + 3,
  delayMs: (i % 8) * 95,
  durationMs: 2200 + (i % 5) * 260,
  driftPx: ((i % 2 === 0 ? 1 : -1) * (18 + (i % 6) * 14)),
  spinDeg: (i % 2 === 0 ? 1 : -1) * (200 + (i % 5) * 65),
  sizePx: 20 + (i % 3) * 6,
  kind: i % 2 === 0 ? 'fern' : 'paw',
  color: COLORS[i % COLORS.length],
}));

const FernSvg: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
    <path
      d="M5 24C8 15 14 9 23 4"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path d="M9 18C6.5 16.5 5 14 5.5 12" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M10 17C12 18.5 14.5 18 16 17" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M13 13C10.5 11.5 9.5 9.2 10 7.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M14 12.5C16.2 13.8 18.5 13.5 20 12" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M17.5 8.5C15.5 7.2 14.8 5.2 15.5 3.8" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const PawSvg: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
    <ellipse cx="7.5" cy="9.5" rx="2.4" ry="3.2" transform="rotate(-14 7.5 9.5)" fill={color} />
    <ellipse cx="12.2" cy="6.8" rx="2.3" ry="3.1" transform="rotate(-4 12.2 6.8)" fill={color} />
    <ellipse cx="17.2" cy="7.2" rx="2.3" ry="3.1" transform="rotate(8 17.2 7.2)" fill={color} />
    <ellipse cx="21.4" cy="10.4" rx="2.2" ry="3" transform="rotate(20 21.4 10.4)" fill={color} />
    <path
      d="M8.2 17.5C8.2 14.6 10.8 12.5 14.2 12.5C17.6 12.5 20.2 14.6 20.2 17.5C20.2 20.2 17.8 22 14.2 22C10.6 22 8.2 20.2 8.2 17.5Z"
      fill={color}
    />
  </svg>
);

export const CelebrationConfetti: React.FC<CelebrationConfettiProps> = ({
  activeKey,
  onComplete,
}) => {
  useEffect(() => {
    if (!activeKey) return;
    const timer = setTimeout(() => {
      onComplete?.();
    }, 3400);
    return () => clearTimeout(timer);
  }, [activeKey, onComplete]);

  if (!activeKey) return null;

  return (
    <div
      key={activeKey}
      aria-hidden="true"
      className="fixed inset-0 z-[70] pointer-events-none overflow-hidden no-print"
    >
      {PARTICLES.map((p) => (
        <div
          key={p.id}
          className="confetti-particle absolute top-0"
          style={
            {
              left: `${p.leftPct}%`,
              animationDelay: `${p.delayMs}ms`,
              animationDuration: `${p.durationMs}ms`,
              '--drift-x': `${p.driftPx}px`,
              '--spin-deg': `${p.spinDeg}deg`,
            } as React.CSSProperties
          }
        >
          {p.kind === 'fern' ? (
            <FernSvg size={p.sizePx} color={p.color} />
          ) : (
            <PawSvg size={p.sizePx} color={p.color} />
          )}
        </div>
      ))}
    </div>
  );
};
