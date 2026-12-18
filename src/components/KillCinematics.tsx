import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Unit } from '../types/game';
import { axialToPixel } from '../game/hexMath';
import { FACTION_TEMPLATES, UNIT_CONFIG } from '../game/unitConfig';
import { soundEngine } from '../utils/sound';
import { UnitToken } from './UnitToken';

/* =====================================================================
 * Kino-Effekte, wenn eine Einheit fällt:
 *  - Hieb-Blitz, Spielstein zerbricht in zwei Hälften
 *  - Funken, Splitter, Rauch, Druckwelle, Brandfleck
 *  - Kamera-Ruck (bei Bossen: Zoom, Breitbild-Balken, Fanfare)
 *  - Kombo-Schriftzüge bei mehreren Abschüssen hintereinander
 * ===================================================================== */

export type KillTier = 'epic' | 'big' | 'small';
export interface KillStyle {
  tier: KillTier;
  title?: string;
  subtitle?: string;
}
export type KillStyleFn = (dead: Unit, remaining: Unit[]) => KillStyle | null;

interface Particle {
  px: number;
  peak: number;
  py: number;
  spin: number;
  d: number;
  delay: number;
  kind: 'spark' | 'chunk' | 'confetti' | 'ember';
  color: string;
  size: number;
}

interface DeathFx {
  id: number;
  unit: Unit;
  x: number;
  y: number;
  style: KillStyle;
  text: string;
  combo: number;
  angle: number;
  particles: Particle[];
  delay: number;
}

interface EpicFx {
  id: number;
  title: string;
  subtitle?: string;
}

const KILL_WORDS = ['BESIEGT!', 'K.O.!', 'VERNICHTET!', 'ZERSCHLAGEN!', 'GESCHLAGEN!', 'VOLLTREFFER!'];
const FRENCH_WORDS = ['VIVE LA RÉPUBLIQUE!', 'POUR LA PATRIE!', 'ÇA IRA!', 'AUX ARMES!', 'VICTOIRE!'];
const COMBO_WORDS = ['', '', 'DOPPELSCHLAG!', 'DREIFACHSCHLAG!', 'VIERFACHSCHLAG!', 'UNAUFHALTSAM!', 'LEGENDÄR!'];

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function makeParticles(tier: KillTier, tokenColor: string): Particle[] {
  const list: Particle[] = [];
  if (tier === 'small') {
    for (let i = 0; i < 7; i++) {
      list.push({ px: rnd(-22, 22), peak: rnd(-14, -6), py: rnd(4, 12), spin: rnd(-180, 180), d: rnd(600, 900), delay: 0, kind: 'chunk', color: '#A89A80', size: rnd(1.6, 2.8) });
    }
    return list;
  }
  const sparks = tier === 'epic' ? 22 : 14;
  for (let i = 0; i < sparks; i++) {
    const a = rnd(0, Math.PI * 2);
    const v = rnd(40, tier === 'epic' ? 110 : 85);
    list.push({
      px: Math.cos(a) * v,
      peak: Math.sin(a) * v * 0.6 - rnd(16, 34),
      py: Math.sin(a) * v * 0.4 + rnd(8, 26),
      spin: rnd(-540, 540),
      d: rnd(520, 900),
      delay: rnd(0, 60),
      kind: i % 3 === 0 ? 'ember' : 'spark',
      color: ['#FFF4B8', '#FFD25A', '#FF9A3C', '#FFFFFF'][i % 4],
      size: rnd(1.4, 2.6),
    });
  }
  for (let i = 0; i < (tier === 'epic' ? 12 : 8); i++) {
    const a = rnd(Math.PI * 1.05, Math.PI * 1.95);
    const v = rnd(18, 44);
    list.push({
      px: Math.cos(a) * v,
      peak: Math.sin(a) * v - rnd(4, 14),
      py: rnd(14, 30),
      spin: rnd(-720, 720),
      d: rnd(700, 1050),
      delay: rnd(40, 110),
      kind: 'chunk',
      color: i % 2 ? tokenColor : '#3B2C1C',
      size: rnd(2.2, 3.8),
    });
  }
  if (tier === 'epic') {
    const tri = ['#1F4E9A', '#FFFFFF', '#C0392B'];
    for (let i = 0; i < 36; i++) {
      list.push({
        px: rnd(-120, 120),
        peak: rnd(-150, -70),
        py: rnd(20, 70),
        spin: rnd(-900, 900),
        d: rnd(1500, 2200),
        delay: rnd(80, 300),
        kind: 'confetti',
        color: tri[i % 3],
        size: rnd(2.6, 4),
      });
    }
  }
  return list;
}

/**
 * Zeigt ein Fenster (z. B. Stufenaufstieg) erst nach kurzer Pause,
 * damit der Kino-Effekt des Abschusses nicht verdeckt wird.
 */
export function useDelayedById<T extends { id: string }>(value: T | null, delay = 1150): T | null {
  const [shownId, setShownId] = useState<string | null>(null);
  const id = value?.id ?? null;
  useEffect(() => {
    if (!id) {
      setShownId(null);
      return;
    }
    const t = window.setTimeout(() => setShownId(id), delay);
    return () => window.clearTimeout(t);
  }, [id, delay]);
  return value && shownId === value.id ? value : null;
}

export function useKillCinematics(params: {
  units: Unit[];
  hexSize: number;
  svgRef: React.RefObject<SVGSVGElement | null>;
  killStyle: KillStyleFn;
}) {
  const { units, hexSize, svgRef, killStyle } = params;
  const [deaths, setDeaths] = useState<DeathFx[]>([]);
  const [epic, setEpic] = useState<EpicFx | null>(null);
  const prevAlive = useRef<Map<string, Unit>>(new Map());
  const combo = useRef({ count: 0, last: 0 });
  const idRef = useRef(1);
  const styleRef = useRef(killStyle);
  styleRef.current = killStyle;

  const remove = useCallback((id: number) => setDeaths((prev) => prev.filter((d) => d.id !== id)), []);

  useLayoutEffect(() => {
    const prev = prevAlive.current;
    const nowById = new Map(units.map((u) => [u.id, u]));
    const nextAlive = new Map<string, Unit>();
    for (const u of units) if (u.hp > 0) nextAlive.set(u.id, u);
    prevAlive.current = nextAlive;
    // Neue Partie: keine alte Einheit mehr vorhanden -> keine Effekte
    if (!prev.size || ![...prev.keys()].some((id) => nowById.has(id))) return;

    const dead: Unit[] = [];
    for (const [id, old] of prev) {
      const cur = nowById.get(id);
      if (!cur || cur.hp <= 0) dead.push(old);
    }
    if (!dead.length || dead.length > 12) return;

    const remaining = units.filter((u) => u.hp > 0);
    const fresh: DeathFx[] = [];
    let strongest: KillTier | null = null;
    let strongestUnit: Unit | null = null;
    let epicStyle: KillStyle | null = null;
    const now = performance.now();
    dead.forEach((u, i) => {
      const style = styleRef.current(u, remaining);
      if (!style) return;
      let c = 1;
      if (style.tier !== 'small') {
        combo.current.count = now - combo.current.last < 2600 ? combo.current.count + 1 : 1;
        combo.current.last = now;
        c = combo.current.count;
      }
      const { x, y } = axialToPixel(u.q, u.r, hexSize);
      const color = u.owner !== null ? FACTION_TEMPLATES[u.owner].color : '#6E665C';
      const text =
        style.tier === 'small'
          ? 'GEFALLEN'
          : style.tier === 'epic'
            ? style.title ?? 'BESIEGT!'
            : c >= 2
              ? COMBO_WORDS[Math.min(c, COMBO_WORDS.length - 1)]
              : Math.random() < 0.3
                ? FRENCH_WORDS[Math.floor(Math.random() * FRENCH_WORDS.length)]
                : KILL_WORDS[Math.floor(Math.random() * KILL_WORDS.length)];
      fresh.push({
        id: idRef.current++,
        unit: { ...u, hp: 0 },
        x,
        y,
        style,
        text,
        combo: c,
        angle: rnd(-35, 35) - 20,
        particles: makeParticles(style.tier, color),
        delay: i * 110,
      });
      const rank = { small: 0, big: 1, epic: 2 } as const;
      if (!strongest || rank[style.tier] > rank[strongest]) {
        strongest = style.tier;
        strongestUnit = u;
      }
      if (style.tier === 'epic') epicStyle = style;
    });
    if (!fresh.length) return;
    setDeaths((prevList) => [...prevList, ...fresh]);
    for (const f of fresh) window.setTimeout(() => remove(f.id), f.style.tier === 'epic' ? 3600 : 3500);

    // Ton
    const finalTier = strongest as KillTier | null;
    if (finalTier === 'epic') soundEngine.playEpicKill();
    else if (finalTier === 'big') soundEngine.playKill(combo.current.count);
    else if (finalTier === 'small') soundEngine.playFallen();

    // Kamera auf den (wichtigsten) Abschuss richten
    const svg = svgRef.current;
    const target = strongestUnit as Unit | null;
    if (svg && target && finalTier) {
      const { x, y } = axialToPixel(target.q, target.r, hexSize);
      const ctm = svg.getScreenCTM();
      const box = svg.getBoundingClientRect();
      let origin = '50% 50%';
      if (ctm) {
        const pt = svg.createSVGPoint();
        pt.x = x;
        pt.y = y;
        const sp = pt.matrixTransform(ctm);
        origin = `${(sp.x - box.left).toFixed(0)}px ${(sp.y - box.top).toFixed(0)}px`;
      }
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!reduce && typeof svg.animate === 'function') {
        svg.style.transformOrigin = origin;
        const frames: Keyframe[] =
          finalTier === 'epic'
            ? [
                { transform: 'scale(1)' },
                { transform: 'scale(1.2) translate(-5px, 4px)', offset: 0.09 },
                { transform: 'scale(1.19) translate(5px, -4px)', offset: 0.13 },
                { transform: 'scale(1.195) translate(-2px, 1px)', offset: 0.17 },
                { transform: 'scale(1.15)', offset: 0.72 },
                { transform: 'scale(1)' },
              ]
            : finalTier === 'big'
              ? [
                  { transform: 'scale(1)' },
                  { transform: 'scale(1.05) translate(-4px, 2px)', offset: 0.1 },
                  { transform: 'scale(1.04) translate(4px, -3px)', offset: 0.22 },
                  { transform: 'scale(1.035) translate(-2px, 1px)', offset: 0.34 },
                  { transform: 'scale(1)' },
                ]
              : [
                  { transform: 'translate(0, 0)' },
                  { transform: 'translate(-2px, 1px)', offset: 0.25 },
                  { transform: 'translate(2px, -1px)', offset: 0.6 },
                  { transform: 'translate(0, 0)' },
                ];
        svg.animate(frames, { duration: finalTier === 'epic' ? 2300 : finalTier === 'big' ? 480 : 260, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' });
      }
    }
    const es = epicStyle as KillStyle | null;
    if (es) {
      const id = idRef.current++;
      setEpic({ id, title: es.title ?? 'BESIEGT!', subtitle: es.subtitle });
      window.setTimeout(() => setEpic((e) => (e?.id === id ? null : e)), 2600);
    }
  }, [units, hexSize, svgRef, remove]);

  const svgLayer = (
    <g pointerEvents="none">
      {deaths.map((d) => (
        <DeathEffect key={d.id} fx={d} hexSize={hexSize} />
      ))}
    </g>
  );

  const htmlOverlay = epic ? (
    <div key={epic.id} className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-3xl">
      <div className="kc-flash-screen absolute inset-0 bg-white" />
      <div
        className="kc-vignette absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 35%, rgba(20,10,4,0.72) 100%)' }}
      />
      <div className="kc-bar-top absolute inset-x-0 top-0 h-[12%] bg-[#0E0905]" />
      <div className="kc-bar-bottom absolute inset-x-0 bottom-0 h-[12%] bg-[#0E0905]" />
      <div className="absolute inset-x-0 top-[16%] flex flex-col items-center text-center">
        <p
          className="kc-epic-title font-fell text-4xl font-bold text-transparent sm:text-6xl"
          style={{
            backgroundImage: 'linear-gradient(180deg, #FFF6C8 0%, #F6C84C 45%, #B8761A 100%)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            filter: 'drop-shadow(0 3px 0 #2B1B04) drop-shadow(0 0 18px rgba(246,200,76,0.7))',
          }}
        >
          {epic.title}
        </p>
        {epic.subtitle && (
          <p className="kc-epic-title mt-1 rounded-full bg-[#0E0905]/70 px-4 py-1 text-xs font-extrabold tracking-[0.2em] text-[#FFE9B0] uppercase sm:text-sm">
            {epic.subtitle}
          </p>
        )}
      </div>
    </div>
  ) : null;

  return { svgLayer, htmlOverlay };
}

/** Ein einzelner Abschuss. Alle Koordinaten relativ zur Einheit. */
const DeathEffect: React.FC<{ fx: DeathFx; hexSize: number }> = ({ fx, hexSize }) => {
  const scale = hexSize <= 28 ? 0.85 : hexSize <= 38 ? 0.85 : 1.12;
  const tier = fx.style.tier;
  const clipA = `kc-a-${fx.id}`;
  const clipB = `kc-b-${fx.id}`;
  const delayStyle = { animationDelay: `${fx.delay}ms` } as React.CSSProperties;
  const isBig = tier !== 'small';
  const textColor = tier === 'big' ? `url(#kc-gold-${fx.id})` : '#D9D2C4';
  const textSize = tier === 'small' ? 10 : fx.combo >= 3 ? 21 : fx.combo === 2 ? 19 : 17;
  const unitName = UNIT_CONFIG[fx.unit.kind].name;
  return (
    <g transform={`translate(${fx.x}, ${fx.y - 2})`}>
      {/* Brandfleck bleibt kurz liegen */}
      {isBig && <ellipse className="kc-scorch" cx="0" cy="8" rx={hexSize * 0.55} ry={hexSize * 0.28} fill="#1E140A" style={delayStyle} />}

      {isBig && (
        <defs>
          <clipPath id={clipA}>
            <rect x="-60" y="-60" width="60" height="120" transform={`rotate(${fx.angle + 90})`} />
          </clipPath>
          <clipPath id={clipB}>
            <rect x="0" y="-60" width="60" height="120" transform={`rotate(${fx.angle + 90})`} />
          </clipPath>
        </defs>
      )}

      {/* Strahlenkranz bei großen Momenten */}
      {tier === 'epic' && (
        <g className="kc-rays">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M -5 0 L 5 0 L 0 -95 Z" fill="#FFE07A" opacity="0.55" transform={`rotate(${i * 30})`} />
          ))}
        </g>
      )}

      {/* Druckwellen */}
      {isBig && (
        <>
          <g className="kc-ring" style={delayStyle}>
            <circle r={hexSize * 1.15} fill="none" stroke="#FFF4D6" strokeWidth="5" />
          </g>
          <g className="kc-ring-2">
            <circle r={hexSize * 1.75} fill="none" stroke={tier === 'epic' ? '#F6C84C' : '#FF9A3C'} strokeWidth="3" />
          </g>
          {/* Aufschlag-Stern (wie im Comic) */}
          <g className="kc-impact" style={delayStyle}>
            <polygon
              points={Array.from({ length: 20 }, (_, i) => {
                const r = i % 2 === 0 ? hexSize * 1.05 : hexSize * 0.42;
                const a = (Math.PI / 10) * i + fx.angle / 57;
                return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
              }).join(' ')}
              fill="#FFF1B0"
              stroke="#FF8A3C"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
        </>
      )}

      {/* Zerbrechender Spielstein */}
      {isBig ? (
        <>
          <g className="kc-half-a" style={delayStyle} clipPath={`url(#${clipA})`}>
            <UnitToken unit={fx.unit} cx={0} cy={0} scale={scale} isSelected={false} isActivePlayerUnit={false} isAttackTarget={false} />
          </g>
          <g className="kc-half-b" style={delayStyle} clipPath={`url(#${clipB})`}>
            <UnitToken unit={fx.unit} cx={0} cy={0} scale={scale} isSelected={false} isActivePlayerUnit={false} isAttackTarget={false} />
          </g>
        </>
      ) : (
        <g className="kc-sink">
          <UnitToken unit={fx.unit} cx={0} cy={0} scale={scale} isSelected={false} isActivePlayerUnit={false} isAttackTarget={false} />
        </g>
      )}

      {/* Rauch */}
      {[-10, 2, 12].map((sx, i) => (
        <g key={i} className="kc-smoke" style={{ ['--sx' as string]: `${sx}px`, animationDelay: `${fx.delay + 60 + i * 90}ms` } as React.CSSProperties}>
          <circle r={isBig ? 7 : 5} fill={isBig ? '#4A4038' : '#8C8276'} opacity="0.6" />
        </g>
      ))}

      {/* Funken, Splitter, Konfetti */}
      {fx.particles.map((p, i) => {
        const vars = {
          ['--px' as string]: `${p.px}px`,
          ['--peak' as string]: `${p.peak}px`,
          ['--py' as string]: `${p.py}px`,
          ['--spin' as string]: `${p.spin}deg`,
          ['--d' as string]: `${p.d}ms`,
          ['--delay' as string]: `${p.delay + fx.delay}ms`,
        } as React.CSSProperties;
        return (
          <g key={i} className="kc-px" style={vars}>
            <g className="kc-py" style={vars}>
              <g className="kc-spin" style={vars}>
                {p.kind === 'spark' ? (
                  <line x1={-p.size * 2} y1="0" x2={p.size * 2} y2="0" stroke={p.color} strokeWidth={p.size * 0.8} strokeLinecap="round" />
                ) : p.kind === 'ember' ? (
                  <circle r={p.size} fill={p.color} />
                ) : p.kind === 'confetti' ? (
                  <rect x={-p.size} y={-p.size * 0.6} width={p.size * 2} height={p.size * 1.2} fill={p.color} stroke="#2B231B" strokeWidth="0.3" />
                ) : (
                  <polygon points={`${-p.size},${-p.size * 0.6} ${p.size},${-p.size} ${p.size * 0.7},${p.size} ${-p.size * 0.8},${p.size * 0.7}`} fill={p.color} />
                )}
              </g>
            </g>
          </g>
        );
      })}

      {/* Hieb-Streifen und Blitz */}
      {isBig && (
        <>
          <g className="kc-slash" style={{ ['--ang' as string]: `${fx.angle}deg`, ...delayStyle } as React.CSSProperties}>
            <polygon points="-34,0 0,-2.6 34,0 0,2.6" fill="#FFFFFF" />
            <polygon points="-40,0 0,-1 40,0 0,1" fill="#FFF0A8" />
          </g>
          <g className="kc-flash" style={delayStyle}>
            <circle r={hexSize * 0.95} fill="#FFFFFF" />
          </g>
        </>
      )}

      {/* Schriftzug (bei großen Momenten übernimmt die Leinwand-Schrift) */}
      {tier !== 'epic' && (
      <g transform={`translate(0, ${-hexSize * (tier === 'small' ? 0.7 : 1.45)})`}>
        <defs>
          <linearGradient id={`kc-gold-${fx.id}`} x1="0" y1="-1" x2="0" y2="0.4" gradientUnits="objectBoundingBox">
            <stop offset="0" stopColor="#FFFBE0" />
            <stop offset="0.5" stopColor={fx.combo >= 2 ? '#FFB347' : '#F6C84C'} />
            <stop offset="1" stopColor={fx.combo >= 2 ? '#E0531F' : '#C07A12'} />
          </linearGradient>
        </defs>
        <g className="kc-text" style={delayStyle}>
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fontSize={textSize}
            fontWeight="900"
            fontFamily="Fraunces, Georgia, serif"
            fill={textColor}
            stroke="#1E140A"
            strokeWidth={tier === 'small' ? 2.6 : 4}
            paintOrder="stroke"
            letterSpacing="0.5"
          >
            {fx.text}
          </text>
          {isBig && (
            <text x="0" y={textSize * 0.85} textAnchor="middle" fontSize="9" fontWeight="800" fill="#FFF8E8" stroke="#1E140A" strokeWidth="2.6" paintOrder="stroke">
              {unitName}
            </text>
          )}
        </g>
      </g>
      )}

      {/* Kombo-Zähler */}
      {fx.combo >= 2 && tier !== 'small' && (
        <g transform={`translate(${hexSize * 0.95}, ${-hexSize * 1.35})`}>
          <g className="kc-combo">
            <circle r="13" fill="#B0262E" stroke="#FFE07A" strokeWidth="2.2" />
            <text x="0" y="4.5" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF">
              ×{fx.combo}
            </text>
          </g>
        </g>
      )}
    </g>
  );
};
