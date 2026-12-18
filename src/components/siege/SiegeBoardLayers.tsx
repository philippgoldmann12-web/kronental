import React from 'react';
import { axialToPixel, hexPolygonPoints } from '../../game/hexMath';
import { CASTLE_Q, CASTLE_R, SIEGE_RADIUS, WaveEventId } from '../../game/siege/siegeConfig';
import { SIDE_NAMES } from '../../game/siege/siegeEngine';

/* Zeichnungen auf dem Spielfeld der Burgverteidigung (in Spielfeld-Koordinaten). */

const BLEU = '#1F4E9A';
const ROUGE = '#C0392B';

interface FortressProps {
  hexSize: number;
  hp: number;
  maxHp: number;
  walls: number; // Mauern-Stufe 0..5
  towers: number; // Wachturm-Stufe 0..5
  shakeKey: number;
  selected: boolean;
  hovered: boolean;
}

/** Sternförmige Festung (wie bei Vauban), wächst mit den Ausbauten. */
export const FortressGlyph: React.FC<FortressProps> = ({ hexSize, hp, maxHp, walls, towers, shakeKey, selected, hovered }) => {
  const { x, y } = axialToPixel(CASTLE_Q, CASTLE_R, hexSize);
  const s = hexSize / 32; // Zeichnung ist für Feldgröße 32 entworfen
  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  const outer = 33 + walls * 1.4;
  const inner = 22 + walls * 1.0;
  const star = Array.from({ length: 12 }, (_, i) => {
    const a = (Math.PI / 6) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * 0.78).toFixed(1)}`;
  }).join(' ');
  const towerCount = Math.min(6, 2 + towers);
  const towerAngles = [0, 3, 1, 4, 2, 5].slice(0, towerCount).map((k) => (Math.PI / 3) * k - Math.PI / 2);
  const stoneTop = walls >= 3 ? '#D5CBB6' : '#CBBFA6';

  return (
    <g transform={`translate(${x}, ${y})`} pointerEvents="none">
      {(selected || hovered) && (
        <polygon points={hexPolygonPoints(0, 0, hexSize - 2)} fill="none" stroke="#F6C84C" strokeWidth={3} className="animate-gold-pulse" />
      )}
      <g key={shakeKey} className={shakeKey ? 'siege-castle-shake' : undefined}>
        <g transform={`scale(${s})`}>
          {/* Schatten und Erdwall */}
          <ellipse cx="2" cy="12" rx={outer + 4} ry={(outer + 4) * 0.55} fill="#2E2416" opacity="0.28" />
          <polygon points={star} transform="translate(0, 6)" fill="#7A6A4E" stroke="#4A3D2A" strokeWidth="1.2" />
          {/* Sternmauer */}
          <polygon points={star} fill={stoneTop} stroke="#6E604A" strokeWidth={1.4 + walls * 0.25} />
          {walls >= 1 && <polygon points={star} transform="scale(0.86)" fill="none" stroke="#A89A80" strokeWidth="1" strokeDasharray="3 2" />}
          {walls >= 4 && <polygon points={star} transform="scale(1.08)" fill="none" stroke="#8C7E66" strokeWidth="1.2" />}
          {/* Innenhof */}
          <ellipse cx="0" cy="0" rx={inner - 4} ry={(inner - 4) * 0.72} fill="#B5A685" stroke="#8C7E66" strokeWidth="0.8" />

          {/* Ecktürme */}
          {towerAngles.map((a, i) => {
            const tx = Math.cos(a) * (outer - 5);
            const ty = Math.sin(a) * (outer - 5) * 0.78;
            return (
              <g key={i} transform={`translate(${tx.toFixed(1)}, ${ty.toFixed(1)})`}>
                <rect x="-4.6" y="-9" width="9.2" height="12" rx="1.2" fill="#E3D8C2" stroke="#5E513C" strokeWidth="0.9" />
                <path d="M -5.6 -9 L 0 -16 L 5.6 -9 Z" fill={BLEU} stroke="#16305E" strokeWidth="0.8" strokeLinejoin="round" />
                <rect x="-1.2" y="-6" width="2.4" height="3.2" rx="1" fill="#3B2C1C" />
              </g>
            );
          })}

          {/* Bergfried */}
          <g transform="translate(0, -4)">
            <rect x="-9" y="-16" width="18" height="22" fill="#EFE6D3" stroke="#5E513C" strokeWidth="1.1" />
            <path d="M -9 -16 v -4 h 3.6 v 2.4 h 3.6 v -2.4 h 3.6 v 2.4 h 3.6 v -2.4 h 3.6 v 4 Z" fill="#E3D8C2" stroke="#5E513C" strokeWidth="0.9" />
            <path d="M -3 6 v -7 q 3 -4 6 0 v 7 Z" fill="#3B2C1C" />
            <rect x="-6" y="-11" width="3" height="4" rx="1" fill="#3B2C1C" />
            <rect x="3" y="-11" width="3" height="4" rx="1" fill="#3B2C1C" />
            {/* Trikolore */}
            <line x1="0" y1="-20" x2="0" y2="-38" stroke="#3B2C1C" strokeWidth="1.2" />
            <g className="siege-flag">
              <rect x="0.6" y="-38" width="5" height="10" fill={BLEU} />
              <rect x="5.6" y="-38" width="5" height="10" fill="#FFFFFF" />
              <rect x="10.6" y="-38" width="5" height="10" fill={ROUGE} />
            </g>
          </g>

          {/* Rauch und Feuer bei Schäden */}
          {ratio < 0.5 && (
            <g>
              <circle cx="-14" cy="-6" r="5" fill="#5A5248" className="siege-smoke" />
              <circle cx="12" cy="-2" r="4" fill="#6A6258" className="siege-smoke" style={{ animationDelay: '0.9s' }} />
            </g>
          )}
          {ratio < 0.25 && (
            <g>
              <path d="M -16 -2 q -3 -6 0 -10 q 1 4 3 4 q 0 -3 2 -5 q 2 6 -1 11 Z" fill="#F08A24" />
              <path d="M 10 2 q -3 -5 0 -9 q 1 3 3 3 q 0 -2 2 -4 q 2 5 -1 10 Z" fill="#F5B93A" />
            </g>
          )}
        </g>

      </g>
    </g>
  );
};

/** Lebensbalken der Burg (wird über den Spielsteinen gezeichnet). */
export const CastleBar: React.FC<{ hexSize: number; hp: number; maxHp: number }> = ({ hexSize, hp, maxHp }) => {
  const { x, y } = axialToPixel(CASTLE_Q, CASTLE_R, hexSize);
  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  const hpColor = ratio > 0.55 ? '#59C767' : ratio > 0.28 ? '#F2B830' : '#E54B3C';
  return (
    <g transform={`translate(${x}, ${y})`} pointerEvents="none">
      {/* Lebensbalken der Burg */}
        <g transform={`translate(0, ${hexSize * 0.66})`}>
          <rect x={-hexSize * 0.8} y="-6" width={hexSize * 1.6} height="12" rx="6" fill="#231B12" stroke="#FFF4DC" strokeWidth="1.2" />
          <rect x={-hexSize * 0.8 + 2} y="-4" width={Math.max(3, (hexSize * 1.6 - 4) * ratio)} height="8" rx="4" fill={hpColor} />
          <text x="0" y="3.4" textAnchor="middle" fontSize="9" fontWeight="900" fill="#FFFFFF" stroke="#231B12" strokeWidth="2.4" paintOrder="stroke">
            {hp} / {maxHp}
          </text>
        </g>
    </g>
  );
};

/** Reichweite der Wachtürme (gestrichelte Felder). */
export const TowerRange: React.FC<{ hexSize: number; keys: { q: number; r: number }[] }> = ({ hexSize, keys }) => (
  <g pointerEvents="none">
    {keys.map((k) => {
      const { x, y } = axialToPixel(k.q, k.r, hexSize);
      return (
        <polygon
          key={`${k.q},${k.r}`}
          points={hexPolygonPoints(x, y, hexSize - 3)}
          fill="rgba(246, 200, 76, 0.12)"
          stroke="#E5A93A"
          strokeWidth="1.4"
          strokeDasharray="4 3"
        />
      );
    })}
  </g>
);

/** Warnung: Hier erscheinen gleich Gegner. */
export const SpawnWarnings: React.FC<{
  hexSize: number;
  groups: { side: number; count: number; tiles: { q: number; r: number }[] }[];
}> = ({ hexSize, groups }) => (
  <g pointerEvents="none">
    {groups.map((g, gi) => (
      <g key={gi}>
        {g.tiles.map((t) => {
          const { x, y } = axialToPixel(t.q, t.r, hexSize);
          return (
            <polygon
              key={`${t.q},${t.r}`}
              points={hexPolygonPoints(x, y, hexSize - 3)}
              fill="rgba(200, 40, 30, 0.16)"
              stroke="#D8432F"
              strokeWidth="2"
              strokeDasharray="5 3"
              className="siege-warn"
            />
          );
        })}
        {g.tiles[0] &&
          (() => {
            const first = axialToPixel(g.tiles[0].q, g.tiles[0].r, hexSize);
            // Beschriftung etwas zur Kartenmitte gerückt, damit sie nicht abgeschnitten wird
            const lx = first.x * 0.82;
            const ly = first.y * 0.82 - hexSize * 0.55;
            const label = `⚠ ${g.count} Feinde · ${SIDE_NAMES[g.side]}`;
            const w = label.length * 5.6 + 16;
            return (
              <g transform={`translate(${lx}, ${ly})`}>
                <g className="animate-gentle-bob">
                  <rect x={-w / 2} y="-10" width={w} height="19" rx="9.5" fill="#7F2316" stroke="#FFD7A8" strokeWidth="1.2" />
                  <text x="0" y="3.6" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FFF4E0">
                    {label}
                  </text>
                </g>
              </g>
            );
          })()}
      </g>
    ))}
  </g>
);

export interface ShotFx {
  id: number;
  from: { q: number; r: number };
  to: { q: number; r: number };
  style: 'tower' | 'bullet' | 'bomb' | 'arrow';
}

export interface BoomFx {
  id: number;
  q: number;
  r: number;
}

/** Fliegende Kugeln, Pfeile und Bomben. */
export const ShotsLayer: React.FC<{ hexSize: number; shots: ShotFx[]; booms: BoomFx[] }> = ({ hexSize, shots, booms }) => (
  <g pointerEvents="none">
    {shots.map((sh) => {
      const a = axialToPixel(sh.from.q, sh.from.r, hexSize);
      const b = axialToPixel(sh.to.q, sh.to.r, hexSize);
      const fromTower = sh.style === 'tower';
      const ax = a.x;
      const ay = a.y - (fromTower ? hexSize * 0.55 : 6);
      const dx = b.x - ax;
      const dy = b.y - 6 - ay;
      const dist = Math.hypot(dx, dy);
      const arc = sh.style === 'bomb' || sh.style === 'tower';
      const dur = arc ? 380 + dist * 0.9 : 180 + dist * 0.6;
      const style = {
        '--dx': `${dx}px`,
        '--dy': `${dy}px`,
        '--dur': `${dur}ms`,
        '--arc': `${-Math.min(60, 18 + dist * 0.25)}px`,
      } as React.CSSProperties;
      const ball =
        sh.style === 'tower' ? (
          <circle r="3.6" fill="#3B3B3B" stroke="#F6C84C" strokeWidth="1.4" />
        ) : sh.style === 'bomb' ? (
          <circle r="4" fill="#2B2B2B" stroke="#FFB347" strokeWidth="1.2" />
        ) : sh.style === 'arrow' ? (
          <line x1="-6" y1="0" x2="4" y2="0" stroke="#5A3D1E" strokeWidth="2" strokeLinecap="round" transform={`rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`} />
        ) : (
          <circle r="2.2" fill="#FFF4C2" stroke="#2B231B" strokeWidth="0.8" />
        );
      return (
        <g key={sh.id} transform={`translate(${ax}, ${ay})`}>
          <g className="siege-shot" style={style}>
            {arc ? (
              <g className="siege-shot-arc" style={style}>
                {ball}
              </g>
            ) : (
              ball
            )}
          </g>
        </g>
      );
    })}
    {booms.map((bm) => {
      const p = axialToPixel(bm.q, bm.r, hexSize);
      return (
        <g key={bm.id} transform={`translate(${p.x}, ${p.y - 4})`}>
          <g className="siege-boom">
            <circle r={hexSize * 0.8} fill="#F5A623" opacity="0.55" />
            <circle r={hexSize * 0.5} fill="#FFE07A" opacity="0.8" />
            <circle r={hexSize * 0.9} fill="none" stroke="#C0392B" strokeWidth="3" />
          </g>
        </g>
      );
    })}
  </g>
);

/** Markiert Felder, auf denen ein Pionier eine Schanze bauen kann. */
export const BuildTargets: React.FC<{ hexSize: number; keys: { q: number; r: number }[] }> = ({ hexSize, keys }) => (
  <g pointerEvents="none">
    {keys.map((k) => {
      const { x, y } = axialToPixel(k.q, k.r, hexSize);
      return (
        <g key={`${k.q},${k.r}`}>
          <polygon points={hexPolygonPoints(x, y, hexSize - 3.2)} fill="rgba(201, 147, 79, 0.35)" stroke="#8A5A2B" strokeWidth="2.2" className="animate-attack-pulse" />
          <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="900" fill="#4B2E14">
            +
          </text>
        </g>
      );
    })}
  </g>
);

/** Wetter und Tageszeit (Nacht, Nebel, Regen) plus ziehende Wolkenschatten. */
export const SiegeWeather: React.FC<{ hexSize: number; event: WaveEventId | null | undefined; active: boolean }> = ({ hexSize, event, active }) => {
  const W = hexSize * Math.sqrt(3) * (SIEGE_RADIUS + 1.6);
  const H = hexSize * 1.5 * (SIEGE_RADIUS + 1.6);
  const c = axialToPixel(CASTLE_Q, CASTLE_R, hexSize);
  // Umriss der Karte (großes Sechseck), damit Wetter nicht über den Rand ragt
  const k = (SIEGE_RADIUS + 0.55) / SIEGE_RADIUS;
  const outline = [
    [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1],
  ]
    .map(([dq, dr]) => {
      const p = axialToPixel(dq * SIEGE_RADIUS, dr * SIEGE_RADIUS, hexSize);
      return `${(p.x * k).toFixed(1)},${(p.y * k).toFixed(1)}`;
    })
    .join(' ');
  return (
    <g pointerEvents="none" clipPath="url(#siege-map-clip)">
      <defs>
        <clipPath id="siege-map-clip">
          <polygon points={outline} />
        </clipPath>
        <radialGradient id="siege-night" cx={c.x} cy={c.y} r={hexSize * 4.6} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0B1530" stopOpacity="0.08" />
          <stop offset="0.3" stopColor="#0B1530" stopOpacity="0.3" />
          <stop offset="1" stopColor="#0B1530" stopOpacity="0.62" />
        </radialGradient>
        <radialGradient id="siege-cloud">
          <stop offset="0" stopColor="#1E140A" stopOpacity="0.16" />
          <stop offset="1" stopColor="#1E140A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="siege-fog">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.75" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="siege-torch">
          <stop offset="0" stopColor="#FFB347" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFB347" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Wolkenschatten ziehen langsam über das Tal */}
      <g className="siege-cloud-drift">
        <ellipse cx={-W * 0.4} cy={-H * 0.3} rx={hexSize * 4} ry={hexSize * 2.2} fill="url(#siege-cloud)" />
        <ellipse cx={W * 0.2} cy={H * 0.35} rx={hexSize * 3.2} ry={hexSize * 1.8} fill="url(#siege-cloud)" />
      </g>

      {active && event === 'nacht' && (
        <>
          <rect x={-W} y={-H} width={W * 2} height={H * 2} fill="url(#siege-night)" />
          <circle cx={c.x} cy={c.y} r={hexSize * 2.2} fill="url(#siege-torch)" className="siege-torch" />
          {Array.from({ length: 14 }, (_, i) => (
            <circle key={i} cx={((i * 97) % 200) / 100 * W - W} cy={-H + ((i * 53) % 40) / 100 * H} r={i % 3 === 0 ? 1.6 : 1} fill="#FFF8D6" className="siege-twinkle" style={{ animationDelay: `${(i % 5) * 0.4}s` }} />
          ))}
        </>
      )}

      {active && event === 'nebel' && (
        <g>
          {[
            [-0.75, -0.5, 1.3],
            [0.7, -0.6, 1.1],
            [-0.85, 0.45, 1.2],
            [0.8, 0.5, 1.4],
            [0, -0.85, 1],
            [0, 0.85, 1.1],
          ].map(([fx, fy, sc], i) => (
            <g key={i} className="siege-fog-drift" style={{ animationDelay: `${i * -2.3}s` }}>
              <ellipse cx={fx * W} cy={fy * H} rx={hexSize * 4.2 * sc} ry={hexSize * 2.2 * sc} fill="url(#siege-fog)" />
            </g>
          ))}
        </g>
      )}

      {active && event === 'regen' && (
        <g>
          <rect x={-W} y={-H} width={W * 2} height={H * 2} fill="#2B3A4A" opacity="0.14" />
          {Array.from({ length: 70 }, (_, i) => {
            const x = (((i * 137) % 1000) / 1000) * W * 2 - W;
            const y = (((i * 311) % 1000) / 1000) * H * 2 - H;
            return (
              <line
                key={i}
                x1={x}
                y1={y}
                x2={x - 4}
                y2={y + 12}
                stroke="#D6E6F2"
                strokeWidth="1"
                opacity="0.55"
                className="siege-rain"
                style={{ animationDelay: `${((i * 71) % 100) / 100}s` }}
              />
            );
          })}
        </g>
      )}
    </g>
  );
};
