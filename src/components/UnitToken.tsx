import React from 'react';
import { AnyUnitKind, FactionId, SiegeEnemyKind, SiegePlayerKind, Unit } from '../types/game';
import { FACTION_TEMPLATES } from '../game/unitConfig';
import { AffixBadge, BossCrown, SiegeSilhouette } from './SiegeSilhouettes';

interface UnitSilhouetteProps {
  kind: AnyUnitKind;
}

const SIEGE_KINDS = new Set<AnyUnitKind>([
  'nationalgarde', 'pionier', 'feldscher', 'husar', 'moerser', 'schanze',
  'fuesilier', 'jaeger', 'ulan', 'mineur', 'kuerassier', 'tambour', 'haubitze',
  'belagerungsturm', 'herzog', 'riesenmoerser', 'ballon', 'emigrant', 'wundarzt', 'trosswagen', 'suworow',
]);

export const UnitSilhouette: React.FC<UnitSilhouetteProps> = ({ kind }) => {
  if (SIEGE_KINDS.has(kind)) {
    return <SiegeSilhouette kind={kind as SiegePlayerKind | SiegeEnemyKind} />;
  }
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

  // Musketier (Zweispitz mit Kokarde, Muskete mit Bajonett)
  if (kind === 'musketier') {
    return (
      <g>
        {/* Muskete */}
        <line x1="-7" y1="9" x2="-1.4" y2="1.6" stroke="#8A5A2B" strokeWidth="3" strokeLinecap="round" />
        <line x1="-2.6" y1="3.2" x2="7.4" y2="-9.4" stroke="#DCE1E6" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="-2.6" y1="3.2" x2="5" y2="-6.4" stroke="#8A5A2B" strokeWidth="1.1" strokeLinecap="round" />
        <line x1="7.4" y1="-9.4" x2="10" y2="-12.6" stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" />
        {/* Zweispitz */}
        <path d="M -10.5 -1.4 Q -4.5 -11.4 1.6 -1.4 Q -4.5 -4 -10.5 -1.4 Z" fill="#2B231B" stroke="#14100B" strokeWidth="0.6" />
        <path d="M -9.4 -2 Q -4.5 -4.4 0.6 -2" stroke="#E0A526" strokeWidth="0.7" fill="none" />
        {/* Kokarde blau-weiß-rot */}
        <circle cx="-4.2" cy="-5.6" r="1.9" fill="#C0392B" />
        <circle cx="-4.2" cy="-5.6" r="1.25" fill="#FFFFFF" />
        <circle cx="-4.2" cy="-5.6" r="0.6" fill="#1F4E9A" />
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

  // Schwere Kavallerie (gepanzerter Pferdekopf mit Lanze)
  if (kind === 'schwereKavallerie') {
    return (
      <g>
        {/* Lanze mit Wimpel */}
        <line x1="-10" y1="8" x2="-3" y2="-12" stroke="#E7BD7E" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M -3.6 -10.4 L 1.2 -9.6 L -2.6 -7.6 Z" fill="#FFF4DE" stroke="#2B231B" strokeWidth="0.5" />
        <path d="M -3 -12 L -2.2 -14.4 L -3.8 -12.2 Z" fill="#DCE1E6" />
        {/* Pferdekopf */}
        <path
          d="M -5.4 10 L -4.6 2 Q -4 -5.4 1.4 -7.8 L 2.6 -11.2 L 4.2 -7.8 Q 8.6 -5 10.2 -0.8 Q 10.6 1.6 8.4 2.2 L 4.6 1.4 Q 2.8 5 2.6 10 Z"
          fill="#8B5A2B"
          stroke="#2E1B0E"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        {/* Mähne */}
        <path d="M 1.4 -7.8 Q -3.6 -5.4 -4.6 2 L -5.4 10 L -6.8 10 Q -6.4 -2.6 -0.6 -8.4 Z" fill="#2E1B0E" />
        {/* Rossstirn (Panzerplatte) */}
        <path d="M 2.6 -6.8 Q 7.6 -4.6 9.4 -1 L 6.4 0.4 Q 4.6 -3.2 1.6 -4.4 Z" fill="#DCE1E6" stroke="#2B231B" strokeWidth="0.6" strokeLinejoin="round" />
        <circle cx="5.6" cy="-2.8" r="0.6" fill="#8A9098" />
        {/* Halspanzer */}
        <path d="M -4.2 3 Q -1 1.6 3.6 3.6 L 3 6.8 Q -1 5 -4.6 6.4 Z" fill="#C8CDD3" stroke="#2B231B" strokeWidth="0.5" />
        <circle cx="2.2" cy="-4.8" r="0.75" fill="#14100B" />
      </g>
    );
  }

  // Plague Doctor (Schnabelmaske mit Hut)
  if (kind === 'plaquedoctor') {
    return (
      <g>
        {/* Umhang */}
        <path d="M -7.5 10 Q -7 3.6 -2.4 3 L 2.6 3 Q 7 3.8 7.6 10 Z" fill="#2B231B" />
        <path d="M 0 3 L 0 10" stroke="#5A4A38" strokeWidth="0.7" />
        {/* Kopf / Maske */}
        <circle cx="-1" cy="-1" r="4.6" fill="#FFF4DE" stroke="#2B231B" strokeWidth="1" />
        {/* Schnabel */}
        <path d="M 2.6 -2.6 Q 7 -1 10.5 4.2 Q 6 2.2 2.4 1.6 Z" fill="#F1E1BE" stroke="#2B231B" strokeWidth="0.9" strokeLinejoin="round" />
        <path d="M 3.4 -0.6 Q 6.6 0.6 9 3.2" stroke="#B89E70" strokeWidth="0.6" fill="none" />
        {/* Brillenglas */}
        <circle cx="0.4" cy="-1.8" r="1.7" fill="#3B2C1C" stroke="#E0A526" strokeWidth="0.7" />
        <circle cx="-0.1" cy="-2.3" r="0.5" fill="#FFFFFF" opacity="0.8" />
        {/* Hut */}
        <ellipse cx="-0.6" cy="-5.6" rx="8.4" ry="1.9" fill="#2B231B" />
        <path d="M -4.6 -5.8 L -3.8 -11.6 Q -0.6 -12.8 2.6 -11.6 L 3.4 -5.8 Z" fill="#2B231B" />
        <path d="M -4.3 -7.6 L 3.1 -7.6" stroke="#C98816" strokeWidth="1.1" />
      </g>
    );
  }

  // Katapult (Holzgestell, Wurfarm, Räder)
  if (kind === 'katapult') {
    return (
      <g>
        {/* Wurfarm mit Schale und Stein */}
        <line x1="5" y1="3" x2="-6.5" y2="-8.5" stroke="#E7BD7E" strokeWidth="2" strokeLinecap="round" />
        <line x1="5" y1="3" x2="-6.5" y2="-8.5" stroke="#8A5A2B" strokeWidth="0.6" strokeLinecap="round" />
        <path d="M -9.6 -9.4 Q -7 -6.2 -4 -9 Z" fill="#E7BD7E" stroke="#4B2E14" strokeWidth="0.8" />
        <circle cx="-7.2" cy="-10.4" r="2" fill="#C9CDD2" stroke="#2B231B" strokeWidth="0.7" />
        {/* A-Gestell */}
        <path d="M -3 4 L 0.5 -3.5 L 4 4" stroke="#D9A563" strokeWidth="1.8" fill="none" strokeLinejoin="round" />
        <line x1="-1.4" y1="0.6" x2="2.4" y2="0.6" stroke="#D9A563" strokeWidth="1.2" />
        {/* Grundbalken */}
        <rect x="-10" y="3.4" width="20" height="3" rx="0.8" fill="#C9934F" stroke="#4B2E14" strokeWidth="0.8" />
        {/* Räder */}
        {[-6, 6].map((wx) => (
          <g key={wx}>
            <circle cx={wx} cy="7.6" r="3" fill="#7A4E26" stroke="#2B1B0C" strokeWidth="0.8" />
            <path d={`M ${wx - 3} 7.6 H ${wx + 3} M ${wx} 4.6 V 10.6`} stroke="#C9934F" strokeWidth="0.6" />
            <circle cx={wx} cy="7.6" r="0.9" fill="#D5D9DE" />
          </g>
        ))}
      </g>
    );
  }

  // Rammbock (Schutzdach, Baumstamm mit Eisenkopf, Räder)
  if (kind === 'rammbock') {
    return (
      <g>
        {/* Schutzdach */}
        <polygon points="-9.5,-3 -0.5,-10.5 8.5,-3" fill="#C9934F" stroke="#4B2E14" strokeWidth="0.9" strokeLinejoin="round" />
        <path d="M -6 -5.9 L 5 -5.9 M -3 -8.4 L 2 -8.4" stroke="#8A5A2B" strokeWidth="0.6" />
        <line x1="-8" y1="-3" x2="-8" y2="4" stroke="#8A5A2B" strokeWidth="1.2" />
        <line x1="7" y1="-3" x2="7" y2="4" stroke="#8A5A2B" strokeWidth="1.2" />
        {/* Baumstamm */}
        <rect x="-11" y="-1.6" width="19" height="4.2" rx="2.1" fill="#A8743F" stroke="#4B2E14" strokeWidth="0.8" />
        <path d="M -7 -1.4 V 2.4 M -2 -1.4 V 2.4 M 3 -1.4 V 2.4" stroke="#6E4520" strokeWidth="0.6" />
        <ellipse cx="-10.4" cy="0.5" rx="1" ry="1.9" fill="#E2B57A" stroke="#4B2E14" strokeWidth="0.5" />
        {/* Eiserner Widderkopf */}
        <path d="M 7.6 -2.6 L 11.8 -0.6 L 11.8 1.6 L 7.6 3.6 Z" fill="#D5D9DE" stroke="#2B231B" strokeWidth="0.8" strokeLinejoin="round" />
        {/* Räder */}
        {[-5, 4].map((wx) => (
          <g key={wx}>
            <circle cx={wx} cy="6.6" r="2.7" fill="#7A4E26" stroke="#2B1B0C" strokeWidth="0.8" />
            <circle cx={wx} cy="6.6" r="0.8" fill="#D5D9DE" />
          </g>
        ))}
      </g>
    );
  }

  // Sansculotte (rote Jakobinermütze mit Kokarde, Pike)
  if (kind === 'sansculotte') {
    return (
      <g>
        {/* Pike */}
        <line x1="7.5" y1="10" x2="7.5" y2="-9" stroke="#E7BD7E" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M 7.5 -14 L 9.6 -9.2 L 7.5 -8.2 L 5.4 -9.2 Z" fill="#E6EAEE" stroke="#2B231B" strokeWidth="0.6" strokeLinejoin="round" />
        {/* Phrygische Mütze, Spitze nach vorn gekippt */}
        <path
          d="M -9.5 5 Q -10.5 -3 -6 -7.5 Q -1 -11.5 4 -8.5 Q 5.6 -7.4 5 -4.6 Q 2.6 -6.4 1.2 -4 L 2.6 5 Z"
          fill="#D0402E"
          stroke="#FFF4DE"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <path d="M -6.6 -5 Q -3.4 -8 0.4 -7.6" stroke="#8F2216" strokeWidth="0.8" fill="none" />
        <rect x="-10" y="3" width="13.4" height="3.2" rx="1" fill="#FFF4DE" stroke="#5E140C" strokeWidth="0.6" />
        {/* Kokarde blau-weiß-rot */}
        <circle cx="-5" cy="-0.6" r="2.2" fill="#1F4E9A" />
        <circle cx="-5" cy="-0.6" r="1.45" fill="#FFFFFF" />
        <circle cx="-5" cy="-0.6" r="0.7" fill="#C0392B" />
      </g>
    );
  }

  // Grenadier (Bärenfellmütze mit Messingschild, Granate)
  if (kind === 'grenadier') {
    return (
      <g>
        {/* Bärenfellmütze */}
        <path
          d="M -8.4 5 L -8.8 -3.6 Q -8.4 -11.6 -2.2 -12 Q 4 -11.6 4.4 -3.6 L 4 5 Z"
          fill="#2B231B"
          stroke="#FFF4DE"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
        <path d="M -6.4 -8.6 Q -3 -10.2 0.6 -9 M -7.2 -4.8 Q -2.6 -6.6 2.4 -5.2" stroke="#5A4A38" strokeWidth="0.7" fill="none" />
        {/* Roter Federbusch */}
        <path d="M 2.6 -10.4 Q 6.6 -13 6 -5.6 Q 4.4 -7.6 3.2 -7.4 Z" fill="#D0402E" stroke="#5E140C" strokeWidth="0.5" />
        {/* Messingschild */}
        <path d="M -6.6 0 L 2.2 0 L 2.2 3.4 Q -2.2 5.4 -6.6 3.4 Z" fill="#E0A526" stroke="#7D520A" strokeWidth="0.6" />
        <circle cx="-2.2" cy="1.8" r="0.9" fill="#FFF4DE" />
        {/* Granate mit brennender Lunte */}
        <circle cx="7.2" cy="5.6" r="3.6" fill="#3B3B3B" stroke="#FFF4DE" strokeWidth="0.7" />
        <circle cx="6.1" cy="4.5" r="0.9" fill="#7A7A7A" />
        <rect x="6.3" y="1.2" width="1.8" height="1.3" fill="#9A9A9A" />
        <path d="M 7.2 1.2 Q 8 -0.8 9.6 -1.4" stroke="#E7BD7E" strokeWidth="0.8" fill="none" />
        <circle cx="9.9" cy="-1.7" r="1.2" fill="#F8D264" />
        <circle cx="9.9" cy="-1.7" r="0.5" fill="#FFFFFF" />
      </g>
    );
  }

  // Tirailleur (Tschako mit grünem Pompon, Gewehr im Anschlag, Blatt als Deckung)
  if (kind === 'tirailleur') {
    return (
      <g>
        {/* Blätter (Deckung) */}
        <path d="M -11 -2 Q -13 -8.6 -7.6 -10.8 Q -6.6 -5.4 -11 -2 Z" fill="#6FAF78" stroke="#2E5635" strokeWidth="0.6" />
        <path d="M -11 -2 Q -9.6 -6 -8.4 -9.4" stroke="#2E5635" strokeWidth="0.5" fill="none" />
        {/* Tschako */}
        <path d="M -5 -0.6 L -6 -9.6 L 3.4 -9.6 L 2.4 -0.6 Z" fill="#2B231B" stroke="#FFF4DE" strokeWidth="0.7" strokeLinejoin="round" />
        <path d="M -5.6 -6.8 L 2.8 -6.8" stroke="#E0A526" strokeWidth="0.9" />
        <path d="M -6.8 -0.6 Q -1.4 1.8 4.6 -0.6 L 4.2 0.8 Q -1.4 3 -6.8 0.8 Z" fill="#14100B" />
        <circle cx="-1.3" cy="-11.4" r="2.3" fill="#3E9E5A" stroke="#1B5230" strokeWidth="0.6" />
        {/* Gewehr im Anschlag */}
        <line x1="-10" y1="7" x2="-2.6" y2="5.4" stroke="#8A5A2B" strokeWidth="3" strokeLinecap="round" />
        <line x1="-3.4" y1="5.6" x2="11" y2="2.6" stroke="#DCE1E6" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="11.6" cy="2.4" r="1" fill="#FFF4DE" opacity="0.8" />
      </g>
    );
  }

  // Feldkanone (Bronzerohr auf Lafette, Rad, Kugeln)
  if (kind === 'kanone') {
    return (
      <g>
        {/* Lafette */}
        <path d="M -11 8.4 L -2 2.4 L 2 4.4 L -8 10 Z" fill="#A8743F" stroke="#4B2E14" strokeWidth="0.8" strokeLinejoin="round" />
        {/* Bronzerohr */}
        <path d="M -6.4 0.4 L 9 -7 L 10.6 -3.8 L -4.4 4 Z" fill="#D4A24C" stroke="#5A3D12" strokeWidth="0.9" strokeLinejoin="round" />
        <path d="M -0.6 -2.2 L 1.2 1.2 M 5 -5 L 6.6 -1.8" stroke="#8C6420" strokeWidth="0.8" />
        <ellipse cx="9.8" cy="-5.4" rx="1.1" ry="1.9" transform="rotate(-26 9.8 -5.4)" fill="#2B231B" />
        <circle cx="-6.6" cy="2.6" r="1.7" fill="#D4A24C" stroke="#5A3D12" strokeWidth="0.7" />
        {/* Rad */}
        <circle cx="0" cy="5.4" r="4.8" fill="none" stroke="#7A4E26" strokeWidth="1.7" />
        <path d="M -4.6 5.4 H 4.6 M 0 0.6 V 10.2 M -3.3 2.1 L 3.3 8.7 M 3.3 2.1 L -3.3 8.7" stroke="#C9934F" strokeWidth="0.7" />
        <circle cx="0" cy="5.4" r="1.1" fill="#D5D9DE" />
        {/* Kanonenkugeln */}
        <circle cx="7.8" cy="8" r="1.7" fill="#3B3B3B" stroke="#FFF4DE" strokeWidth="0.4" />
        <circle cx="10.8" cy="8.6" r="1.7" fill="#3B3B3B" stroke="#FFF4DE" strokeWidth="0.4" />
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

/**
 * SVG-Definitionen für Spielsteine (Glanz, Metallrand, Schatten des Symbols).
 * Muss in jedem <svg> stehen, das UnitToken oder MiniUnitBadge zeichnet.
 */
export const UnitDefs: React.FC = () => (
  <defs>
    <radialGradient id="token-shine" cx="0.34" cy="0.28" r="0.85">
      <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.5" />
      <stop offset="0.35" stopColor="#FFFFFF" stopOpacity="0.08" />
      <stop offset="0.7" stopColor="#000000" stopOpacity="0.05" />
      <stop offset="1" stopColor="#000000" stopOpacity="0.38" />
    </radialGradient>
    <linearGradient id="token-rim-silver" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#FFFFFF" />
      <stop offset="0.35" stopColor="#B9B3A8" />
      <stop offset="0.6" stopColor="#F1ECE2" />
      <stop offset="1" stopColor="#6F6A62" />
    </linearGradient>
    <linearGradient id="token-rim-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#FFF4C8" />
      <stop offset="0.35" stopColor="#C49A3C" />
      <stop offset="0.6" stopColor="#F8DE8E" />
      <stop offset="1" stopColor="#7A5718" />
    </linearGradient>
    <filter id="emblem-shadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0.5" dy="0.9" stdDeviation="0.45" floodColor="#000000" floodOpacity="0.5" />
    </filter>
  </defs>
);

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
  /** Weiches Gleiten bei Bewegung (Burgverteidigung). */
  smoothMove?: boolean;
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
  smoothMove = false,
}) => {
  const isBoss = Boolean(unit.siege?.boss);
  const finalScale = isBoss ? scale * 1.22 : scale;
  const placement = smoothMove
    ? {
        style: {
          transform: `translate(${cx}px, ${cy}px) scale(${finalScale})`,
          transition: 'transform 320ms cubic-bezier(0.3, 0.7, 0.4, 1)',
        } as React.CSSProperties,
      }
    : { transform: `translate(${cx}, ${cy}) scale(${finalScale})` };

  // Schanze: kein Spielstein, sondern ein Holzwall mit Lebensbalken
  if (unit.kind === 'schanze') {
    const ratio = Math.max(0, Math.min(1, unit.hp / unit.maxHp));
    return (
      <g {...placement} pointerEvents="none">
        <g className={isRecentlyHit ? 'animate-hit-shake' : isNewlySpawned ? 'animate-unit-spawn' : undefined}>
          {isAttackTarget && (
            <circle cx="0" cy="-2" r="20" fill="rgba(220, 46, 36, 0.2)" stroke="#FF5247" strokeWidth="2.6" strokeDasharray="5 3" className="animate-attack-pulse" />
          )}
          <ellipse cx="1" cy="12" rx="18" ry="5" fill="#23190E" opacity="0.35" />
          <g transform="translate(0, -1) scale(1.45)">
            <SiegeSilhouette kind="schanze" />
          </g>
          <g transform="translate(0, 17)">
            <rect x="-14" y="-3" width="28" height="6" rx="3" fill="#231B12" stroke="#FFF4DC" strokeWidth="0.9" />
            <rect x="-12.6" y="-1.7" width={Math.max(2, 25.2 * ratio)} height="3.4" rx="1.7" fill="#C9934F" />
          </g>
        </g>
      </g>
    );
  }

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
    <g {...placement} pointerEvents="none">
      <g
        className={
          isRecentlyHit
            ? 'animate-hit-shake'
            : isNewlySpawned
              ? 'animate-unit-spawn'
              : unit.kind === 'ballon'
                ? 'animate-gentle-bob'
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

        {/* Schlagschatten */}
        <ellipse cx="1.5" cy="14" rx="17" ry="5.5" fill="#23190E" opacity="0.4" />

        {/* Scheibenkante (Dicke des Spielsteins) */}
        <circle cx="0" cy="1.6" r="16.5" fill={darkColor} stroke="#1F1810" strokeWidth="1.1" />
        <path d="M -16.5 -0.2 A 16.5 16.5 0 0 0 16.5 -0.2" fill="none" stroke="#000000" strokeOpacity="0.25" strokeWidth="1.2" />

        {/* Oberseite mit Glanz */}
        <circle cx="0" cy="-2" r="16.5" fill={fillColor} />
        <circle cx="0" cy="-2" r="16.5" fill="url(#token-shine)" />

        {/* Metallrand: Silber, für Veteranen Gold */}
        <circle
          cx="0"
          cy="-2"
          r="15.6"
          fill="none"
          stroke={isHighVeteran ? 'url(#token-rim-gold)' : 'url(#token-rim-silver)'}
          strokeWidth={isHighVeteran ? '2.8' : '2.2'}
        />

        {/* Eingravierter Innenring */}
        <circle cx="0" cy="-2" r="13" fill="none" stroke="#000000" strokeOpacity="0.22" strokeWidth="0.9" />
        <circle cx="0.3" cy="-1.6" r="13" fill="none" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="0.7" />

        {/* Einheiten-Symbol */}
        <g transform="translate(0, -2) scale(0.95)" filter="url(#emblem-shadow)">
          <UnitSilhouette kind={unit.kind} />
        </g>

        {/* Burgverteidigung: Boss-Krone und Elite-Abzeichen */}
        {isBoss && <BossCrown />}
        {unit.siege?.affix && <AffixBadge affix={unit.siege.affix} />}

        {/* Level Star Badge (top-left of token) – nicht bei Gegnern der Burgverteidigung */}
        {!(unit.siege && unit.owner === 1) && (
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
        )}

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
  kind: AnyUnitKind;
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
      <UnitDefs />
      <circle cx="0" cy="2.5" r="18" fill={faction.darkColor} />
      <circle cx="0" cy="0" r="18" fill={faction.color} />
      <circle cx="0" cy="0" r="18" fill="url(#token-shine)" />
      <circle cx="0" cy="0" r="17" fill="none" stroke="url(#token-rim-silver)" strokeWidth="2.2" />
      <g transform="scale(1.05)" filter="url(#emblem-shadow)">
        <UnitSilhouette kind={kind} />
      </g>
    </svg>
  );
};
