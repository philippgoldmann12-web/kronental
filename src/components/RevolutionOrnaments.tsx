import React from 'react';

/** Farben der Trikolore (historisch etwas gedeckter als heute). */
export const BLEU = '#1F3A7A';
export const BLANC = '#FBF7EC';
export const ROUGE = '#B0262E';
export const OR = '#B8892E';

/** Revolutions-Kokarde (blau-weiß-rot, gefältelt) mit Bändern. */
export const Cockade: React.FC<{ size?: number; className?: string }> = ({ size = 72, className }) => {
  const pleats = Array.from({ length: 36 }, (_, i) => (i * 360) / 36);
  return (
    <svg
      width={size}
      height={size * 1.25}
      viewBox="-40 -40 80 100"
      className={className}
      aria-hidden="true"
    >
      {/* Bänder */}
      <path d="M -6 18 L -16 56 L -10 51 L -4 57 L 2 20 Z" fill={BLEU} stroke="#142650" strokeWidth="0.8" />
      <path d="M 6 18 L 16 56 L 10 51 L 4 57 L -2 20 Z" fill={ROUGE} stroke="#6E1219" strokeWidth="0.8" />
      {/* Schatten */}
      <circle cx="1.5" cy="2.5" r="34" fill="#2A1E10" opacity="0.18" />
      {/* Äußerer roter Ring */}
      <circle r="34" fill={ROUGE} />
      {pleats.map((a) => (
        <line
          key={`r${a}`}
          x1="0"
          y1="-23"
          x2="0"
          y2="-34"
          stroke="#7E151C"
          strokeWidth="0.9"
          opacity="0.55"
          transform={`rotate(${a})`}
        />
      ))}
      {/* Weißer Ring */}
      <circle r="23" fill={BLANC} />
      {pleats.map((a) => (
        <line
          key={`w${a + 5}`}
          x1="0"
          y1="-13"
          x2="0"
          y2="-23"
          stroke="#C9BFA8"
          strokeWidth="0.8"
          opacity="0.8"
          transform={`rotate(${a + 5})`}
        />
      ))}
      {/* Blaue Mitte */}
      <circle r="13" fill={BLEU} />
      <circle r="13" fill="none" stroke="#142650" strokeWidth="1" />
      {/* Goldener Knopf */}
      <circle r="5" fill={OR} stroke="#7A5718" strokeWidth="0.9" />
      <circle cx="-1.4" cy="-1.6" r="1.6" fill="#F6DC94" />
      {/* Glanz */}
      <path d="M -26 -14 A 30 30 0 0 1 -6 -30" stroke="#FFFFFF" strokeWidth="2" fill="none" opacity="0.35" strokeLinecap="round" />
    </svg>
  );
};

/** Goldener Lorbeerzweig (für Titel-Rahmung). `flip` spiegelt ihn für die rechte Seite. */
export const Laurel: React.FC<{ flip?: boolean; className?: string }> = ({ flip = false, className }) => {
  // Stiel: Bogen von unten rechts (a = 90°) nach oben links (a = 170°)
  const point = (t: number) => {
    const a = Math.PI * (0.5 + 0.45 * t);
    return { x: 40 + 34 * Math.cos(a), y: 10 + 34 * Math.sin(a), a };
  };
  const pairs = [0.1, 0.27, 0.44, 0.61, 0.78];
  const leaf = (t: number, side: number, key: string, size = 1) => {
    const p = point(t);
    // Blatt zeigt entlang des Stiels zur Spitze hin, leicht nach außen bzw. innen gedreht
    const deg = (p.a * 180) / Math.PI + 180 + side * 32;
    return (
      <g key={key} transform={`translate(${p.x} ${p.y}) rotate(${deg}) scale(${size})`}>
        <path d="M 0 0 Q 3.4 -5.5 0 -12 Q -3.4 -5.5 0 0 Z" fill={OR} stroke="#7A5718" strokeWidth="0.5" />
        <path d="M 0 -1 L 0 -10.5" stroke="#7A5718" strokeWidth="0.45" />
      </g>
    );
  };
  return (
    <svg
      viewBox="0 0 48 52"
      className={className}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      <path d="M 40 44 A 34 34 0 0 1 7.5 17" stroke={OR} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {pairs.map((t, i) => [leaf(t, 1, `o${i}`, 1 - i * 0.05), leaf(t + 0.04, -1, `i${i}`, 0.9 - i * 0.05)])}
      {leaf(0.93, 0, 'tip', 0.75)}
      {/* Beeren */}
      <circle cx="30" cy="40.5" r="1.4" fill="#8A611B" />
      <circle cx="17" cy="33" r="1.4" fill="#8A611B" />
    </svg>
  );
};

/** Schmuck-Trennlinie mit kleinem Trikolore-Rhombus in der Mitte. */
export const TricolorDivider: React.FC<{ className?: string }> = ({ className }) => (
  <div className={['flex w-full items-center gap-3', className ?? ''].join(' ')} aria-hidden="true">
    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#B8892E]/70 to-[#B8892E]" />
    <svg width="46" height="12" viewBox="0 0 46 12">
      <circle cx="3" cy="6" r="1.4" fill={OR} />
      <path d="M 9 6 L 15 1 L 21 6 L 15 11 Z" fill={BLEU} />
      <path d="M 17 6 L 23 1 L 29 6 L 23 11 Z" fill={BLANC} stroke="#C9BFA8" strokeWidth="0.6" />
      <path d="M 25 6 L 31 1 L 37 6 L 31 11 Z" fill={ROUGE} />
      <circle cx="43" cy="6" r="1.4" fill={OR} />
    </svg>
    <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#B8892E]/70 to-[#B8892E]" />
  </div>
);

/** Rote Jakobinermütze (Bonnet phrygien) mit Kokarde. */
export const PhrygianCap: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 40 32" className={className} aria-hidden="true">
    <path
      d="M 6 28 Q 4 16 12 9 Q 20 2 30 5 Q 36 7 35 13 Q 33 10 28 11 Q 31 18 32 28 Z"
      fill={ROUGE}
      stroke="#6E1219"
      strokeWidth="1"
      strokeLinejoin="round"
    />
    <path d="M 12 12 Q 18 7 26 8" stroke="#D8545B" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.7" />
    <path d="M 5 26 Q 19 30 33 26 L 33 30 Q 19 33.5 5 30 Z" fill="#8E1C24" />
    <circle cx="11" cy="22" r="4" fill={BLEU} />
    <circle cx="11" cy="22" r="2.6" fill={BLANC} />
    <circle cx="11" cy="22" r="1.3" fill={ROUGE} />
  </svg>
);

/** Ecke eines Zierrahmens (Gold), wird per CSS in die vier Ecken gedreht. */
export const FrameCorner: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg viewBox="0 0 30 30" className={className} style={style} aria-hidden="true">
    <path d="M 2 28 L 2 8 Q 2 2 8 2 L 28 2" stroke={OR} strokeWidth="1.4" fill="none" />
    <path d="M 6 28 L 6 10 Q 6 6 10 6 L 28 6" stroke={OR} strokeWidth="0.7" fill="none" opacity="0.7" />
    <circle cx="8" cy="8" r="2" fill={OR} />
    <path d="M 12 12 q 4 -1 6 2 q -4 1 -6 -2 Z M 12 12 q -1 4 2 6 q 1 -4 -2 -6 Z" fill={OR} opacity="0.8" />
  </svg>
);
