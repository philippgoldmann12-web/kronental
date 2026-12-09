import React from 'react';
import { CityKind, FactionId, TerrainKind } from '../types/game';
import { FACTION_TEMPLATES, TERRAIN_CONFIG } from '../game/unitConfig';

/* ------------------------------------------------------------------ */
/* Farb-Hilfen                                                          */
/* ------------------------------------------------------------------ */

/** Hellt (amount > 0) oder dunkelt (amount < 0) eine Hex-Farbe ab. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount))
  );
  return `#${channels.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const TERRAIN_KINDS: TerrainKind[] = ['ebene', 'wald', 'huegel', 'gebirge', 'wasser'];
export const CITY_GROUND_COLOR = '#C2B38C';

/**
 * Gemeinsame SVG-Definitionen (Verläufe & Texturen) für Spielfelder.
 * Muss in jedem <svg> stehen, das Spielfelder mit `terrainFill()` zeichnet.
 */
export const TerrainDefs: React.FC = () => (
  <defs>
    {TERRAIN_KINDS.map((kind) => {
      const c = TERRAIN_CONFIG[kind].topColor;
      return (
        <linearGradient key={kind} id={`tg-${kind}`} x1="0.1" y1="0" x2="0.45" y2="1">
          <stop offset="0" stopColor={shade(c, 0.16)} />
          <stop offset="0.55" stopColor={c} />
          <stop offset="1" stopColor={shade(c, -0.18)} />
        </linearGradient>
      );
    })}
    <linearGradient id="tg-city" x1="0.1" y1="0" x2="0.45" y2="1">
      <stop offset="0" stopColor={shade(CITY_GROUND_COLOR, 0.18)} />
      <stop offset="0.55" stopColor={CITY_GROUND_COLOR} />
      <stop offset="1" stopColor={shade(CITY_GROUND_COLOR, -0.16)} />
    </linearGradient>
    <radialGradient id="tile-vignette" cx="0.42" cy="0.38" r="0.7">
      <stop offset="0.55" stopColor="#1E1408" stopOpacity="0" />
      <stop offset="1" stopColor="#1E1408" stopOpacity="0.26" />
    </radialGradient>
    <radialGradient id="water-depth" cx="0.5" cy="0.5" r="0.55">
      <stop offset="0" stopColor="#123F55" stopOpacity="0.38" />
      <stop offset="1" stopColor="#123F55" stopOpacity="0" />
    </radialGradient>

    {/* Feine Oberflächen-Texturen */}
    <pattern id="tex-ebene" width="15" height="13" patternUnits="userSpaceOnUse">
      <path
        d="M2 11 q0.4 -2.5 -0.6 -4.4 M3.6 11 q0.2 -3 1.2 -4.8 M9.5 5 q0.3 -2.4 -0.5 -4 M11 5 q0.4 -2.2 1.4 -3.6"
        stroke="#4F6A28"
        strokeOpacity="0.32"
        strokeWidth="0.7"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="7" cy="9.5" r="0.55" fill="#F4F0C8" opacity="0.45" />
      <circle cx="13" cy="10" r="0.7" fill="#5E7A30" opacity="0.25" />
    </pattern>
    <pattern id="tex-wald" width="12" height="11" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="3" r="1.6" fill="#173A20" opacity="0.22" />
      <circle cx="9" cy="8" r="1.3" fill="#173A20" opacity="0.2" />
      <circle cx="8" cy="2.5" r="0.6" fill="#B8D7A0" opacity="0.28" />
      <circle cx="2.5" cy="8.5" r="0.5" fill="#B8D7A0" opacity="0.25" />
    </pattern>
    <pattern id="tex-huegel" width="16" height="11" patternUnits="userSpaceOnUse">
      <path
        d="M1.5 9 l1.2 -2.6 M3.5 9 l0.4 -2.8 M10 4 l1 -2.4 M12 4 l0.2 -2.6"
        stroke="#6E5528"
        strokeOpacity="0.3"
        strokeWidth="0.7"
        strokeLinecap="round"
      />
      <circle cx="7" cy="8" r="0.7" fill="#F3E6C2" opacity="0.4" />
      <circle cx="14" cy="9" r="0.6" fill="#6E5528" opacity="0.28" />
    </pattern>
    <pattern id="tex-gebirge" width="14" height="12" patternUnits="userSpaceOnUse">
      <path
        d="M1 3 l2.6 1.6 l2 -1 M8 9 l2.2 -1.4 l2.4 1.2"
        stroke="#2C343D"
        strokeOpacity="0.32"
        strokeWidth="0.7"
        fill="none"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="3" r="0.7" fill="#E7EDF2" opacity="0.4" />
      <circle cx="4" cy="9.5" r="0.6" fill="#E7EDF2" opacity="0.3" />
    </pattern>
    <pattern id="tex-wasser" width="22" height="11" patternUnits="userSpaceOnUse">
      <path d="M1 7 q3 -1.8 6 0" stroke="#E9F8FF" strokeOpacity="0.38" strokeWidth="0.75" fill="none" strokeLinecap="round" />
      <path d="M12 2.5 q3 -1.6 6 0" stroke="#1D5670" strokeOpacity="0.28" strokeWidth="0.75" fill="none" strokeLinecap="round" />
    </pattern>
    <pattern id="tex-city" width="9" height="7" patternUnits="userSpaceOnUse">
      <path
        d="M0 3.5 h9 M4.5 0 v3.5 M0 0 v0 M2 3.5 v3.5 M7 3.5 v3.5"
        stroke="#6F5F44"
        strokeOpacity="0.22"
        strokeWidth="0.6"
      />
    </pattern>
  </defs>
);

/** Füllung (Verlauf) für die Oberseite eines Feldes. */
export function terrainFill(terrain: TerrainKind, isCity: boolean): string {
  return isCity ? 'url(#tg-city)' : `url(#tg-${terrain})`;
}

/** Textur-Overlay für die Oberseite eines Feldes. */
export function terrainTexture(terrain: TerrainKind, isCity: boolean): string {
  return isCity ? 'url(#tex-city)' : `url(#tex-${terrain})`;
}

/* ------------------------------------------------------------------ */
/* Gelände-Bausteine                                                    */
/* ------------------------------------------------------------------ */

const GrassTuft: React.FC<{ x: number; y: number; s?: number; dark?: string; light?: string }> = ({
  x,
  y,
  s = 1,
  dark = '#55702C',
  light = '#8DAA50',
}) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`}>
    <path
      d="M -3 0 Q -3.4 -3.5 -5.2 -5.6 M -1.2 0 Q -1.4 -4.4 -2 -7.4 M 1.4 0 Q 1.8 -4.2 3.4 -6.6 M 3.2 0 Q 4.2 -2.6 5.8 -3.8"
      stroke={dark}
      strokeWidth="1.1"
      fill="none"
      strokeLinecap="round"
    />
    <path
      d="M 0.2 0 Q 0.4 -4 1 -6.2 M -2.2 0 Q -2.6 -2.6 -3.6 -4"
      stroke={light}
      strokeWidth="0.9"
      fill="none"
      strokeLinecap="round"
    />
  </g>
);

const Conifer: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => {
  const tiers = [
    { w: 8, bottom: 0, h: 9 },
    { w: 6.4, bottom: -5, h: 8.5 },
    { w: 4.6, bottom: -9.5, h: 8 },
  ];
  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`}>
      <ellipse cx="2" cy="3" rx="9" ry="2.6" fill="#10240F" opacity="0.32" />
      <rect x="-1.2" y="-1" width="2.4" height="4" fill="#4E3320" />
      <rect x="0" y="-1" width="1.2" height="4" fill="#3A2516" />
      {tiers.map((t, i) => {
        const top = t.bottom - t.h;
        return (
          <g key={i}>
            <polygon points={`0,${top} ${-t.w},${t.bottom} 0,${t.bottom + 0.6}`} fill="#3E7A45" />
            <polygon points={`0,${top} 0,${t.bottom + 0.6} ${t.w},${t.bottom}`} fill="#22502C" />
            <path
              d={`M ${-t.w} ${t.bottom} L 0 ${t.bottom + 0.6} L ${t.w} ${t.bottom}`}
              stroke="#173D20"
              strokeWidth="0.7"
              fill="none"
            />
          </g>
        );
      })}
      <path d="M -1 -17 L -3.2 -12.4" stroke="#7DB07A" strokeWidth="0.8" strokeLinecap="round" opacity="0.7" />
    </g>
  );
};

const Deciduous: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`}>
    <ellipse cx="2" cy="3" rx="9" ry="2.6" fill="#10240F" opacity="0.32" />
    <path d="M -1.3 3 L -0.8 -6 L 0.9 -6 L 1.4 3 Z" fill="#5A3B22" />
    <path d="M 0 -4 L 2.6 -7.4" stroke="#5A3B22" strokeWidth="1" strokeLinecap="round" />
    <circle cx="0.6" cy="-9" r="7.4" fill="#2C5A2B" />
    <circle cx="-2.4" cy="-10.6" r="5.4" fill="#447F3A" />
    <circle cx="3.2" cy="-8.2" r="4.8" fill="#386C32" />
    <circle cx="0.2" cy="-13.4" r="4" fill="#4E8D41" />
    <circle cx="-3.6" cy="-12.6" r="2.4" fill="#79AE5C" opacity="0.85" />
    <circle cx="-0.6" cy="-15" r="1.6" fill="#8FC26C" opacity="0.7" />
    <path d="M 6.4 -8 A 7.4 7.4 0 0 1 -2 -2.2" stroke="#1D3F1D" strokeWidth="1.4" fill="none" opacity="0.5" />
  </g>
);

/** Berggipfel mit beleuchteter (links) und schattiger (rechts) Flanke und Schneekappe. */
const Peak: React.FC<{ x: number; base: number; h: number; w: number; snow?: boolean }> = ({
  x,
  base,
  h,
  w,
  snow = true,
}) => {
  const py = base - h;
  const L = x - w * 0.55;
  const R = x + w * 0.45;
  const ridgeFoot = x + w * 0.1;
  const at = (f: number, side: 'l' | 'r' | 'm') => {
    const y = py + h * f;
    if (side === 'l') return `${x - w * 0.55 * f},${y}`;
    if (side === 'r') return `${x + w * 0.45 * f},${y}`;
    return `${x + w * 0.1 * f},${y}`;
  };
  return (
    <g>
      <polygon points={`${x},${py} ${L},${base} ${ridgeFoot},${base}`} fill="#8E9AA7" />
      <polygon points={`${x},${py} ${ridgeFoot},${base} ${R},${base}`} fill="#525D69" />
      {/* Felsrippen */}
      <path
        d={`M ${x - w * 0.18} ${py + h * 0.5} L ${x - w * 0.26} ${base - h * 0.12} M ${x + w * 0.22} ${py + h * 0.55} L ${x + w * 0.26} ${base - h * 0.1}`}
        stroke="#3A434D"
        strokeWidth="0.8"
        strokeLinecap="round"
        opacity="0.6"
      />
      <path
        d={`M ${x - w * 0.34} ${py + h * 0.72} L ${x - w * 0.4} ${base - 1}`}
        stroke="#B6C0CA"
        strokeWidth="0.7"
        strokeLinecap="round"
        opacity="0.6"
      />
      {snow && (
        <>
          <polygon
            points={`${x},${py} ${at(0.36, 'l')} ${x - w * 0.12},${py + h * 0.27} ${x - w * 0.05},${py + h * 0.38} ${at(0.3, 'm')}`}
            fill="#FBFDFF"
          />
          <polygon
            points={`${x},${py} ${at(0.3, 'm')} ${x + w * 0.1},${py + h * 0.36} ${at(0.28, 'r')}`}
            fill="#C9D4DF"
          />
        </>
      )}
      <polygon
        points={`${x},${py} ${L},${base} ${R},${base}`}
        fill="none"
        stroke="#2E363F"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
    </g>
  );
};

/** Sanfter Hügel mit Sonnen- und Schattenseite. */
const Mound: React.FC<{ x0: number; x1: number; top: number; base: number; color: string }> = ({
  x0,
  x1,
  top,
  base,
  color,
}) => {
  const cx = (x0 + x1) / 2;
  const peakX = (x0 + 2 * cx + x1) / 4;
  const peakY = (base + 2 * top + base) / 4;
  return (
    <g>
      <path d={`M ${x0} ${base} Q ${cx} ${top} ${x1} ${base} Z`} fill={color} />
      <path
        d={`M ${peakX} ${peakY} Q ${(cx + x1) / 2 + 1} ${(top + base) / 2} ${x1} ${base} L ${peakX + (x1 - peakX) * 0.25} ${base} Q ${peakX + 2} ${(peakY + base) / 2} ${peakX} ${peakY} Z`}
        fill="#3E2F14"
        opacity="0.42"
      />
      <path
        d={`M ${x0 + (peakX - x0) * 0.35} ${base - (base - peakY) * 0.55} Q ${peakX - 3} ${peakY - 0.5} ${peakX} ${peakY}`}
        stroke="#F2E2B8"
        strokeWidth="1.3"
        fill="none"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path d={`M ${x0} ${base} Q ${cx} ${top} ${x1} ${base}`} stroke="#5E4826" strokeWidth="1" fill="none" />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Gelände-Symbol                                                       */
/* ------------------------------------------------------------------ */

interface TerrainGlyphProps {
  terrain: TerrainKind;
  cx?: number;
  cy?: number;
  scale?: number;
  /** Bildvariante (0, 1, 2 …), damit nicht jedes Feld gleich aussieht. */
  variant?: number;
}

/** Stabile Bildvariante für ein Feld aus seinen Koordinaten. */
export function tileVariant(q: number, r: number): number {
  return Math.abs(q * 7 + r * 13 + q * r * 3) % 3;
}

type Flower = [number, number, 'mohn' | 'margerite'];
const MEADOW_LAYOUTS: { tufts: [number, number, number][]; flowers: Flower[]; bush: [number, number] | null }[] = [
  {
    tufts: [[-12, 9, 0.9], [10, -4, 0.8], [-4, -9, 0.65], [14, 11, 0.7]],
    flowers: [[-6, 5, 'mohn'], [5, 8, 'margerite'], [-15, -4, 'margerite'], [16, 2, 'mohn']],
    bush: [3, -1],
  },
  {
    tufts: [[-14, -2, 0.75], [6, 10, 0.9], [13, -8, 0.6], [-5, 12, 0.6]],
    flowers: [[-9, 6, 'margerite'], [11, 3, 'margerite'], [0, -6, 'mohn']],
    bush: [-9, -9],
  },
  {
    tufts: [[-10, 4, 0.85], [12, 6, 0.75], [2, -11, 0.7], [-16, 12, 0.55], [17, -3, 0.55]],
    flowers: [[-3, 9, 'mohn'], [7, -3, 'margerite'], [-12, -7, 'mohn'], [14, 12, 'margerite']],
    bush: null,
  },
];

type TreeSpec = ['c' | 'd', number, number, number];
const FOREST_LAYOUTS: TreeSpec[][] = [
  [['c', -9, -3, 0.78], ['d', 9, -2, 0.8], ['d', -14, 9, 0.85], ['c', 1, 8, 0.98], ['c', 14, 11, 0.75]],
  [['d', -8, -4, 0.82], ['c', 7, -5, 0.85], ['c', -15, 8, 0.8], ['d', 3, 9, 0.92], ['c', 15, 10, 0.72]],
  [['c', -3, -6, 0.8], ['c', 11, 0, 0.82], ['d', -12, 4, 0.9], ['c', -1, 10, 0.9], ['d', 13, 12, 0.7]],
];

type PeakSpec = [number, number, number, boolean];
const MOUNTAIN_LAYOUTS: PeakSpec[][] = [
  [[12, 21, 24, true], [-5, 33, 34, true], [-17, 14, 14, false]],
  [[-12, 24, 26, true], [6, 34, 32, true], [18, 13, 13, false]],
  [[-2, 30, 30, true], [14, 18, 20, false], [-15, 20, 22, true]],
];

type MoundSpec = [number, number, number, number, string];
const HILL_LAYOUTS: MoundSpec[][] = [
  [[-23, 3, -10, 10, '#A98C58'], [-6, 23, -16, 13, '#BE9F67'], [-16, 8, -6, 15, '#CBAD74']],
  [[-4, 22, -12, 10, '#A98C58'], [-23, 6, -17, 13, '#BE9F67'], [-2, 20, -4, 15, '#CBAD74']],
  [[-22, 0, -14, 11, '#B09259'], [2, 23, -11, 12, '#B09259'], [-12, 14, -8, 15, '#CBAD74']],
];

export const TerrainGlyph: React.FC<TerrainGlyphProps> = ({
  terrain,
  cx = 0,
  cy = 0,
  scale = 1,
  variant = 0,
}) => {
  const v = ((variant % 3) + 3) % 3;
  const meadow = MEADOW_LAYOUTS[v];
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`} pointerEvents="none">
      {terrain === 'ebene' && (
        <g>
          {meadow.tufts.map(([x, y, s], i) => (
            <GrassTuft key={i} x={x} y={y} s={s} />
          ))}
          {meadow.flowers.map(([x, y, type], i) =>
            type === 'mohn' ? (
              <g key={`f${i}`}>
                <circle cx={x} cy={y} r="1.3" fill="#C8392B" />
                <circle cx={x} cy={y} r="0.45" fill="#2A1A10" />
              </g>
            ) : (
              <g key={`f${i}`}>
                <circle cx={x} cy={y} r="1.1" fill="#FFFDF2" />
                <circle cx={x} cy={y} r="0.45" fill="#E8B52E" />
              </g>
            )
          )}
          {meadow.bush && (
            <g transform={`translate(${meadow.bush[0]}, ${meadow.bush[1]})`}>
              <ellipse cx="1" cy="2.4" rx="4.6" ry="1.4" fill="#2D3E14" opacity="0.3" />
              <circle cx="-1.2" cy="0" r="2.6" fill="#4C7032" />
              <circle cx="1.6" cy="-0.4" r="2.4" fill="#5C8340" />
              <circle cx="-0.4" cy="-1.6" r="1.3" fill="#86AE62" />
            </g>
          )}
        </g>
      )}

      {terrain === 'wald' && (
        <g>
          <ellipse cx="0" cy="11" rx="21" ry="5.5" fill="#173A1E" opacity="0.32" />
          {[...FOREST_LAYOUTS[v]]
            .sort((a, b) => a[2] - b[2])
            .map(([type, x, y, s], i) =>
              type === 'c' ? <Conifer key={i} x={x} y={y} s={s} /> : <Deciduous key={i} x={x} y={y} s={s} />
            )}
        </g>
      )}

      {terrain === 'huegel' && (
        <g>
          <ellipse cx="1" cy="14" rx="23" ry="4" fill="#4A3A1C" opacity="0.26" />
          {HILL_LAYOUTS[v].map(([x0, x1, top, base, color], i) => (
            <Mound key={i} x0={x0} x1={x1} top={top} base={base} color={color} />
          ))}
          <GrassTuft x={-15} y={11} s={0.55} dark="#6B6A2E" light="#A6A35A" />
          <GrassTuft x={15} y={13} s={0.6} dark="#6B6A2E" light="#A6A35A" />
          {/* Feldsteine */}
          <ellipse cx="3" cy="14.4" rx="2" ry="1.3" fill="#8C8577" />
          <ellipse cx="2.4" cy="13.9" rx="1" ry="0.6" fill="#C4BDAE" />
          <ellipse cx="-9" cy="15" rx="1.4" ry="0.9" fill="#8C8577" />
        </g>
      )}

      {terrain === 'gebirge' && (
        <g>
          <ellipse cx="0" cy="14" rx="23" ry="5" fill="#252D35" opacity="0.4" />
          {[...MOUNTAIN_LAYOUTS[v]]
            .sort((a, b) => a[1] - b[1])
            .reverse()
            .map(([x, h, w, snow], i) => (
              <Peak key={i} x={x} base={14} h={h} w={w} snow={snow} />
            ))}
          <ellipse cx="6" cy="13.4" rx="1.8" ry="1" fill="#6E7884" />
          <ellipse cx="-12" cy="13.8" rx="1.4" ry="0.8" fill="#6E7884" />
        </g>
      )}

      {terrain === 'wasser' && (
        <g transform={v === 1 ? 'translate(2 -2)' : v === 2 ? 'translate(-2 2)' : undefined}>
          <ellipse cx="0" cy="2" rx="22" ry="15" fill="url(#water-depth)" />
          <path d="M -15 -7 q 3.5 -2.2 7 0 q 3.5 2.2 7 0" stroke="#EAF8FF" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity="0.75" />
          <path d="M -2 1 q 3.5 -2.2 7 0 q 3.5 2.2 7 0" stroke="#EAF8FF" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity="0.7" />
          <path d="M -18 6 q 3 -1.8 6 0" stroke="#D3EFFC" strokeWidth="1.1" fill="none" strokeLinecap="round" opacity="0.6" />
          <path d="M -6 11 q 3.5 -2 7 0 q 3 2 6 0" stroke="#D3EFFC" strokeWidth="1.1" fill="none" strokeLinecap="round" opacity="0.55" />
          <path d="M -15 -5.6 q 3.5 -2.2 7 0" stroke="#1D5670" strokeWidth="0.9" fill="none" strokeLinecap="round" opacity="0.35" transform="translate(0 1.6)" />
          <path d="M 9 -9 l 0.8 -1.6 l 0.8 1.6 l -0.8 1.6 Z" fill="#FFFFFF" opacity="0.85" />
          <path d="M -9 3 l 0.6 -1.2 l 0.6 1.2 l -0.6 1.2 Z" fill="#FFFFFF" opacity="0.7" />
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Städte                                                               */
/* ------------------------------------------------------------------ */

const WALL_LIT = '#EAE0C8';
const WALL_SHADE = '#C3B292';
const OUTLINE = '#5A4A34';

/** Haus in leichter Schrägansicht: Giebelfront, Seitenwand, Dach. */
const House: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  roofH: number;
  roof: string;
  roofDark: string;
  depth?: number;
}> = ({ x, y, w, h, roofH, roof, roofDark, depth = 4 }) => {
  const d = depth;
  const dy = d * 0.6;
  const top = y - h;
  return (
    <g>
      {/* Seitenwand */}
      <polygon points={`${x + w},${y} ${x + w + d},${y - dy} ${x + w + d},${top - dy} ${x + w},${top}`} fill={WALL_SHADE} stroke={OUTLINE} strokeWidth="0.6" strokeLinejoin="round" />
      {/* Dachfläche */}
      <polygon
        points={`${x + w / 2},${top - roofH} ${x + w},${top} ${x + w + d},${top - dy} ${x + w / 2 + d},${top - roofH - dy}`}
        fill={roofDark}
        stroke={OUTLINE}
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      {/* Giebelfront */}
      <rect x={x} y={top} width={w} height={h} fill={WALL_LIT} stroke={OUTLINE} strokeWidth="0.6" />
      <polygon points={`${x - 0.6},${top} ${x + w / 2},${top - roofH} ${x + w + 0.6},${top}`} fill={roof} stroke={OUTLINE} strokeWidth="0.6" strokeLinejoin="round" />
      {/* Fenster */}
      <rect x={x + w * 0.3} y={top + h * 0.28} width={w * 0.4} height={h * 0.3} fill="#4A3826" />
      <rect x={x + w * 0.3} y={top + h * 0.28} width={w * 0.18} height={h * 0.3} fill="#F2C96B" opacity="0.55" />
    </g>
  );
};

/** Stadtmauer mit Zinnen. */
const Wall: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => {
  const merlons = Math.max(3, Math.floor(w / 4));
  const step = w / merlons;
  return (
    <g>
      <rect x={x} y={y - h} width={w} height={h} fill="#D9CDB2" stroke={OUTLINE} strokeWidth="0.7" />
      <rect x={x} y={y - h * 0.35} width={w} height={h * 0.35} fill="#BCAD8D" />
      {Array.from({ length: merlons }, (_, i) => (
        <rect key={i} x={x + i * step + step * 0.15} y={y - h - 2.2} width={step * 0.55} height="2.4" fill="#D9CDB2" stroke={OUTLINE} strokeWidth="0.6" />
      ))}
      {/* Mauerfugen */}
      <path
        d={`M ${x} ${y - h * 0.62} H ${x + w} M ${x + w * 0.25} ${y - h} V ${y - h * 0.62} M ${x + w * 0.7} ${y - h} V ${y - h * 0.62} M ${x + w * 0.45} ${y - h * 0.62} V ${y - h * 0.35}`}
        stroke="#8F7F62"
        strokeWidth="0.5"
        opacity="0.7"
      />
    </g>
  );
};

/** Runder Turm mit Kegeldach. */
const Tower: React.FC<{ x: number; y: number; w: number; h: number; roof: string; roofDark: string }> = ({
  x,
  y,
  w,
  h,
  roof,
  roofDark,
}) => {
  const top = y - h;
  return (
    <g>
      <rect x={x - w / 2} y={top} width={w} height={h} fill={WALL_LIT} stroke={OUTLINE} strokeWidth="0.7" />
      <rect x={x + w * 0.1} y={top} width={w * 0.4} height={h} fill={WALL_SHADE} />
      <rect x={x - w / 2} y={top} width={w} height={h} fill="none" stroke={OUTLINE} strokeWidth="0.7" />
      <polygon points={`${x - w / 2 - 1.2},${top} ${x},${top - w * 1.15} ${x + w / 2 + 1.2},${top}`} fill={roof} stroke={OUTLINE} strokeWidth="0.6" strokeLinejoin="round" />
      <polygon points={`${x},${top - w * 1.15} ${x + w / 2 + 1.2},${top} ${x + w * 0.12},${top}`} fill={roofDark} />
      <rect x={x - 0.8} y={top + h * 0.3} width="1.6" height="2.8" rx="0.8" fill="#3E2E1E" />
    </g>
  );
};

interface CityGlyphProps {
  kind: CityKind;
  owner: FactionId | null;
  cx?: number;
  cy?: number;
  scale?: number;
  hasUnitOnTop?: boolean;
  hp?: number;
  maxHp?: number;
}

export const CityGlyph: React.FC<CityGlyphProps> = ({
  kind,
  owner,
  cx = 0,
  cy = 0,
  scale = 1,
  hasUnitOnTop = false,
  hp,
  maxHp,
}) => {
  const faction = owner !== null ? FACTION_TEMPLATES[owner] : null;
  const roof = faction ? shade(faction.color, 0.05) : '#9A6A4C';
  const roofDark = faction ? shade(faction.darkColor, -0.05) : '#6B4632';
  const isCapital = kind === 'hauptstadt';

  return (
    <g
      transform={`translate(${cx}, ${cy}) scale(${scale})`}
      pointerEvents="none"
      opacity={hasUnitOnTop ? 0.58 : 1}
    >
      {/* Schatten */}
      <ellipse cx="2" cy="14" rx={isCapital ? 24 : 21} ry="6" fill="#2E2416" opacity="0.36" />

      {isCapital ? (
        <g>
          {/* Hintere Häuser */}
          <House x={-19} y={4} w={8} h={7} roofH={5} roof={roof} roofDark={roofDark} />
          <House x={10} y={3} w={8} h={7} roofH={5} roof={roof} roofDark={roofDark} />
          {/* Bergfried mit Fahne */}
          <line x1="0" y1="-14" x2="0" y2="-27" stroke="#3B2C1C" strokeWidth="0.9" />
          <path d="M 0 -27 Q 4 -28.4 8 -26.6 Q 5.6 -25 8.4 -23.2 Q 4.4 -24.4 0 -23 Z" fill={faction ? faction.color : '#8E806C'} stroke={faction ? faction.darkColor : '#5D5244'} strokeWidth="0.6" />
          <rect x="-6" y="-14" width="12" height="22" fill={WALL_LIT} stroke={OUTLINE} strokeWidth="0.8" />
          <rect x="1" y="-14" width="5" height="22" fill={WALL_SHADE} />
          <rect x="-6" y="-14" width="12" height="22" fill="none" stroke={OUTLINE} strokeWidth="0.8" />
          {[-6, -2.4, 1.2, 4.2].map((mx) => (
            <rect key={mx} x={mx} y="-16.6" width="1.8" height="2.8" fill={mx > 0 ? WALL_SHADE : WALL_LIT} stroke={OUTLINE} strokeWidth="0.5" />
          ))}
          <rect x="-3.6" y="-9" width="2.2" height="3.4" rx="1.1" fill="#3E2E1E" />
          <rect x="1.4" y="-9" width="2.2" height="3.4" rx="1.1" fill="#2E2216" />
          {/* Ecktürme */}
          <Tower x={-13} y={12} w={6} h={15} roof={roof} roofDark={roofDark} />
          <Tower x={13} y={12} w={6} h={15} roof={roof} roofDark={roofDark} />
          {/* Vordere Mauer mit Tor */}
          <Wall x={-10} y={13} w={20} h={7} />
          <path d="M -3 13 L -3 8.4 Q 0 5.4 3 8.4 L 3 13 Z" fill="#3A2918" stroke={OUTLINE} strokeWidth="0.6" />
          <path d="M -2 13 V 8.6 M 0 13 V 7.4 M 2 13 V 8.6" stroke="#6B5236" strokeWidth="0.5" />
        </g>
      ) : (
        <g>
          {/* Häuser */}
          <House x={-16} y={5} w={9} h={8} roofH={5.5} roof={roof} roofDark={roofDark} />
          <House x={6} y={4} w={8} h={7} roofH={5} roof={roof} roofDark={roofDark} />
          {/* Kirchturm */}
          <rect x="-4" y="-10" width="7" height="16" fill={WALL_LIT} stroke={OUTLINE} strokeWidth="0.7" />
          <rect x="0" y="-10" width="3" height="16" fill={WALL_SHADE} />
          <rect x="-4" y="-10" width="7" height="16" fill="none" stroke={OUTLINE} strokeWidth="0.7" />
          <polygon points="-5,-10 -0.5,-21 4,-10" fill={roof} stroke={OUTLINE} strokeWidth="0.6" strokeLinejoin="round" />
          <polygon points="-0.5,-21 4,-10 0.5,-10" fill={roofDark} />
          <line x1="-0.5" y1="-21" x2="-0.5" y2="-24" stroke="#3B2C1C" strokeWidth="0.7" />
          <line x1="-1.8" y1="-22.8" x2="0.8" y2="-22.8" stroke="#3B2C1C" strokeWidth="0.7" />
          <rect x="-2" y="-6.4" width="2.2" height="3.2" rx="1.1" fill="#3E2E1E" />
          {/* Mauer mit Tor */}
          <Wall x={-15} y={13} w={30} h={6} />
          <path d="M -2.8 13 L -2.8 9 Q 0 6.4 2.8 9 L 2.8 13 Z" fill="#3A2918" stroke={OUTLINE} strokeWidth="0.6" />
        </g>
      )}

      {/* Lebenspunkte der Stadt */}
      {!hasUnitOnTop && hp !== undefined && maxHp !== undefined && (
        <g transform="translate(0, -10)">
          <rect x="-16" y="-4" width="32" height="8" rx="4" fill="#1A140C" opacity="0.95" stroke="#F4D37B" strokeWidth="1.2" />
          <rect
            x="-15"
            y="-3"
            width={Math.max(4, 30 * (hp / maxHp))}
            height="6"
            rx="3"
            fill={hp / maxHp > 0.5 ? '#4CAF50' : hp / maxHp > 0.25 ? '#FF9800' : '#F44336'}
          />
          <text
            x="0"
            y="1"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="9"
            fontWeight="900"
            stroke="#000000"
            strokeWidth="1.2"
            paintOrder="stroke"
          >
            {hp}/{maxHp}
          </text>
        </g>
      )}

      {/* Bonus-Medaillon oben rechts, damit der Stadttyp sofort erkennbar ist */}
      {!hasUnitOnTop && (
        <g transform="translate(15, -14)">
          <circle r="8.2" fill="#2B231B" stroke="#F4D37B" strokeWidth="1.4" />
          {kind === 'hauptstadt' && <path d="M -4 2.5 L -3 -2.5 L 0 0 L 3 -2.5 L 4 2.5 Z" fill="#F7C948" />}
          {kind === 'handel' && (
            <g>
              <circle r="4.2" fill="#F7C948" stroke="#9E6E10" strokeWidth="0.9" />
              <text x="0" y="2.2" textAnchor="middle" fill="#634005" fontSize="6.5" fontWeight="900">
                G
              </text>
            </g>
          )}
          {kind === 'schmiede' && (
            <g stroke="#FF8A65" strokeWidth="1.6" strokeLinecap="round">
              <line x1="-3.5" y1="3.5" x2="3.5" y2="-3.5" />
              <line x1="-2.2" y1="0.8" x2="0.8" y2="3.8" />
            </g>
          )}
          {kind === 'festung' && (
            <path
              d="M 0 -4.2 L 3.8 -2.4 L 3.4 1.4 Q 0 4.5 0 4.5 Q 0 4.5 -3.4 1.4 L -3.8 -2.4 Z"
              fill="#90CAF9"
              stroke="#1E4B7A"
              strokeWidth="0.8"
            />
          )}
          {kind === 'kaserne' && (
            <polygon
              points="0,-4.6 1.3,-1.4 4.6,-1.4 2,0.8 3,4.2 0,2.2 -3,4.2 -2,0.8 -4.6,-1.4 -1.3,-1.4"
              fill="#D4A5FF"
            />
          )}
        </g>
      )}
    </g>
  );
};
