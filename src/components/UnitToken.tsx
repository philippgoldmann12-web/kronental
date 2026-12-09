import React from 'react';
import { FactionId, Unit, UnitKind } from '../types/game';
import { FACTION_TEMPLATES } from '../game/unitConfig';

interface UnitSilhouetteProps {
  kind: UnitKind;
}

export const UnitSilhouette: React.FC<UnitSilhouetteProps> = ({ kind }) => {
  if (kind === 'krieger') {
    return (
      <g>
        {/* Sword held upright-right */}
        <line x1="6" y1="7" x2="6" y2="-9" stroke="#FFF8EB" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="2.5" y1="3" x2="9.5" y2="3" stroke="#F8D577" strokeWidth="2.1" strokeLinecap="round" />
        {/* Kite Shield on left */}
        <path
          d="M -9 -6 L -1 -6 L -1 1.5 Q -5 7 -5 7 Q -5 7 -9 1.5 Z"
          fill="#FFF7E5"
          stroke="#2B231B"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line x1="-5" y1="-5" x2="-5" y2="5.5" stroke="#D19A2D" strokeWidth="1.2" />
      </g>
    );
  }

  if (kind === 'schuetze') {
    return (
      <g>
        {/* Curved Longbow */}
        <path
          d="M -4 -9 Q 7 0 -4 9"
          fill="none"
          stroke="#FFE6B0"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Bowstring */}
        <line x1="-4" y1="-8.5" x2="-4" y2="8.5" stroke="#FFFDF7" strokeWidth="1" opacity="0.85" />
        {/* Drawn Arrow */}
        <line x1="-8" y1="0" x2="9" y2="0" stroke="#FFF8EB" strokeWidth="2" strokeLinecap="round" />
        <polygon points="10.5,0 6,-3 6,3" fill="#F8D577" />
        <line x1="-9" y1="-2" x2="-6.5" y2="0" stroke="#F8D577" strokeWidth="1.4" />
        <line x1="-9" y1="2" x2="-6.5" y2="0" stroke="#F8D577" strokeWidth="1.4" />
      </g>
    );
  }

  // Ritter (Knight Helm with Plume & Crest)
  if (kind === 'ritter') {
    return (
      <g>
        {/* Flowing royal plume */}
        <path
          d="M -2 -9 Q -9 -11 -10 -4 Q -6 -6 -2 -5 Z"
          fill="#F8D264"
          stroke="#7D520A"
          strokeWidth="0.9"
        />
        {/* Steel Greathelm */}
        <path
          d="M -6 -6 Q 0 -10 6 -6 L 7 4 Q 0 9 -7 4 Z"
          fill="#FFF7E8"
          stroke="#2B231B"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* T-Visor slit */}
        <line x1="-4.5" y1="-1" x2="4.5" y2="-1" stroke="#2B231B" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="0" y1="-1" x2="0" y2="5.5" stroke="#2B231B" strokeWidth="1.7" strokeLinecap="round" />
        {/* Gold crown band */}
        <line x1="-5.5" y1="-4.5" x2="5.5" y2="-4.5" stroke="#E0A526" strokeWidth="1.4" />
      </g>
    );
  }

  // Musketier (Musket with bayonet)
  if (kind === 'musketier') {
    return (
      <g>
        {/* Musket barrel angled up-right */}
        <line x1="-6" y1="2" x2="8" y2="-9" stroke="#FFF8EB" strokeWidth="2.6" strokeLinecap="round" />
        {/* Musket stock */}
        <line x1="-6" y1="2" x2="-2" y2="5" stroke="#8F5E2C" strokeWidth="3" strokeLinecap="round" />
        {/* Bayonet tip */}
        <line x1="8" y1="-9" x2="9.5" y2="-10" stroke="#D19A2D" strokeWidth="1.4" strokeLinecap="round" />
        {/* Powder pouch belt */}
        <path
          d="M -7 -6 Q 0 -9 7 -6"
          fill="none"
          stroke="#4B3F31"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>
    );
  }

  // Reiter (Light cavalry helmet with plume)
  if (kind === 'reiter') {
    return (
      <g>
        {/* Plume/Feather on helmet */}
        <path
          d="M -2 -10 Q -7 -12 -8 -5 Q -4 -7 -2 -6 Z"
          fill="#E8A33D"
          stroke="#7D520A"
          strokeWidth="0.8"
        />
        {/* Cavalry helmet */}
        <path
          d="M -6 -6 Q 0 -9 6 -6 L 7 2 Q 0 6 -7 2 Z"
          fill="#FFF7E8"
          stroke="#2B231B"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* Visor */}
        <line x1="-4.5" y1="-1" x2="4.5" y2="-1" stroke="#2B231B" strokeWidth="1.8" strokeLinecap="round" />
        {/* Sabre at side */}
        <line x1="-8" y1="-2" x2="-4" y2="6" stroke="#D19A2D" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }

  // Schwere Kavallerie (Heavy armored cavalry with lance and plate armor)
  if (kind === 'schwereKavallerie') {
    return (
      <g>
        {/* Horse body - large and armored */}
        <path
          d="M -10 -4 Q -12 0 -10 8 Q -6 10 -2 10 Q 4 10 6 8 Q 8 0 6 -4 Q 4 -8 0 -8 Q -4 -8 -6 -4 Z"
          fill="#8B4513"
          stroke="#5D2E0C"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Horse head */}
        <path
          d="M 6 -4 Q 8 -6 10 -4 Q 11 -2 10 0 Q 8 2 6 0 Z"
          fill="#8B4513"
          stroke="#5D2E0C"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Horse armor plates */}
        <path
          d="M -8 -2 Q -4 0 0 0 Q 4 0 6 -2 Q 4 -6 0 -6 Q -4 -6 -8 -2 Z"
          fill="none"
          stroke="#C0C0C0"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Rider with heavy plate armor */}
        <path
          d="M -5 -10 Q -2 -14 2 -10 Q 5 -14 8 -10 Q 5 -6 0 -6 Q -5 -6 -5 -10 Z"
          fill="#C0C0C0"
          stroke="#808080"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Rider helmet crest */}
        <path
          d="M 0 -14 Q -3 -18 0 -16 Q 3 -18 0 -14 Z"
          fill="#8B4513"
          stroke="#5D2E0C"
          strokeWidth="1"
        />
        {/* Heavy lance */}
        <line x1="-2" y1="-16" x2="-10" y2="2" stroke="#FFF8EB" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="2" y1="-16" x2="8" y2="2" stroke="#D19A2D" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    );
  }

  // Fallback (should not happen)
  return (
    <g>
      <circle r="8" fill="#FFF7E8" stroke="#2B231B" strokeWidth="1.2" />
    </g>
  );
};

interface UnitTokenProps {
  unit: Unit;
  cx: number;
  cy: number;
  scale?: number;
  isSelected: boolean;
  isActivePlayerUnit: boolean;
  isAttackTarget: boolean;
  isRecentlyHit?: boolean;
  isNewlySpawned?: boolean;
}

export const UnitToken: React.FC<UnitTokenProps> = ({
  unit,
  cx,
  cy,
  scale = 1,
  isSelected,
  isActivePlayerUnit,
  isAttackTarget,
  isRecentlyHit = false,
  isNewlySpawned = false,
}) => {
  const faction = unit.owner !== null ? FACTION_TEMPLATES[unit.owner] : null;
  const fillColor = faction ? faction.color : '#6E665C';
  const darkColor = faction ? faction.darkColor : '#453F38';
  const isDone = isActivePlayerUnit && unit.hasAttacked;
  const canStillAct = isActivePlayerUnit && !unit.hasAttacked;
  const hpRatio = Math.max(0, Math.min(1, unit.hp / unit.maxHp));
  const isHighVeteran = unit.level >= 3;

  const hpBarColor =
    hpRatio > 0.55 ? '#59C767' : hpRatio > 0.28 ? '#F2B830' : '#E54B3C';

  return (
    <g
      transform={`translate(${cx}, ${cy}) scale(${scale})`}
      pointerEvents="none"
    >
      <g
        className={
          isRecentlyHit
            ? 'animate-hit-shake'
            : isNewlySpawned
              ? 'animate-unit-spawn'
              : undefined
        }
        opacity={isDone ? 0.72 : 1}
      >
        {/* Selection / Target halo */}
        {isSelected && (
          <circle
            cx="0"
            cy="-2"
            r="22.5"
            fill="none"
            stroke="#FFF4B8"
            strokeWidth="3.2"
            className="animate-gold-pulse"
          />
        )}
        {isAttackTarget && (
          <circle
            cx="0"
            cy="-2"
            r="22"
            fill="rgba(220, 46, 36, 0.24)"
            stroke="#FF5247"
            strokeWidth="3"
            strokeDasharray="5 3"
            className="animate-attack-pulse"
          />
        )}

        {/* Veteran Golden Aura for Level 3-4 War Heroes */}
        {isHighVeteran && (
          <circle
            cx="0"
            cy="-2"
            r="19.5"
            fill="none"
            stroke={unit.level >= 4 ? '#FFD859' : '#E7B43C'}
            strokeWidth={unit.level >= 4 ? '2.6' : '1.8'}
          />
        )}

        {/* Token cast shadow */}
        <ellipse cx="0" cy="14" rx="16.5" ry="5.5" fill="#23190E" opacity="0.36" />

        {/* 3D Tabletop wooden/metal disc base */}
        <circle cx="0" cy="1.5" r="16.5" fill={darkColor} stroke="#1F1810" strokeWidth="1.2" />

        {/* Top token face */}
        <circle
          cx="0"
          cy="-2"
          r="16.5"
          fill={fillColor}
          stroke={isHighVeteran ? '#FFE07D' : '#FFF4DC'}
          strokeWidth={isHighVeteran ? '2.4' : '1.8'}
        />

        {/* Subtle inner bevel sheen */}
        <circle
          cx="0"
          cy="-2"
          r="13.5"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.24"
          strokeWidth="1"
        />

        {/* Unit Silhouette */}
        <g transform="translate(0, -2) scale(0.95)">
          <UnitSilhouette kind={unit.kind} />
        </g>

        {/* Level Star Badge (top-left of token) */}
        <g transform="translate(-13, -14)">
          <circle
            r="7.4"
            fill={unit.level >= 2 ? '#E8A825' : '#2B231B'}
            stroke="#FFF9E8"
            strokeWidth="1.4"
          />
          <text
            x="0"
            y="2.7"
            textAnchor="middle"
            fill={unit.level >= 2 ? '#2B1B04' : '#F4EBD7'}
            fontSize="8.8"
            fontWeight="900"
          >
            {unit.level}
          </text>
        </g>

        {/* Ready-to-act indicator dot (top-right) */}
        {canStillAct && (
          <circle
            cx="13"
            cy="-13.5"
            r="4.2"
            fill="#6BE078"
            stroke="#1D4B24"
            strokeWidth="1.3"
          />
        )}

        {/* Crisp HP Bar below token */}
        <g transform="translate(0, 16)">
          <rect
            x="-16"
            y="-3.5"
            width="32"
            height="7"
            rx="3.5"
            fill="#231B12"
            stroke="#FFF4DC"
            strokeWidth="1"
          />
          <rect
            x="-14.5"
            y="-2"
            width={Math.max(2, 29 * hpRatio)}
            height="4"
            rx="2"
            fill={hpBarColor}
          />
        </g>

        {/* Compact numeric HP badge on right of bar for instant math reading */}
        <g transform="translate(15.5, 9)">
          <rect x="-8" y="-5.5" width="16" height="11" rx="4" fill="#231B12" stroke="#E7D8BE" strokeWidth="0.9" />
          <text
            x="0"
            y="2.8"
            textAnchor="middle"
            fill="#FFF8EA"
            fontSize="7.8"
            fontWeight="800"
          >
            {unit.hp}
          </text>
        </g>
      </g>
    </g>
  );
};

interface MiniUnitBadgeProps {
  kind: UnitKind;
  owner: FactionId;
  size?: number;
}

export const MiniUnitBadge: React.FC<MiniUnitBadgeProps> = ({
  kind,
  owner,
  size = 40,
}) => {
  const faction = FACTION_TEMPLATES[owner];
  return (
    <svg
      width={size}
      height={size}
      viewBox="-22 -22 44 44"
      className="shrink-0"
      aria-hidden="true"
    >
      <circle cx="0" cy="2.5" r="18" fill={faction.darkColor} />
      <circle cx="0" cy="0" r="18" fill={faction.color} stroke="#FFF5DE" strokeWidth="2" />
      <g transform="scale(1.05)">
        <UnitSilhouette kind={kind} />
      </g>
    </svg>
  );
};
