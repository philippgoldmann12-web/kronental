import React from 'react';
import { CityKind, FactionId, TerrainKind } from '../types/game';
import { FACTION_TEMPLATES } from '../game/unitConfig';

interface TerrainGlyphProps {
  terrain: TerrainKind;
  cx?: number;
  cy?: number;
  scale?: number;
}

export const TerrainGlyph: React.FC<TerrainGlyphProps> = ({
  terrain,
  cx = 0,
  cy = 0,
  scale = 1,
}) => {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`} pointerEvents="none">
      {terrain === 'ebene' && (
        <g opacity="0.42">
          {/* Gentle meadow grass tufts */}
          <path d="M -14 8 Q -12 2 -10 8 M -11 8 Q -9 3 -7 8" stroke="#6E863E" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <path d="M 8 -6 Q 10 -12 12 -6 M 11 -6 Q 13 -11 15 -6" stroke="#6E863E" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <circle cx="13" cy="11" r="1.4" fill="#F6E595" />
          <circle cx="-13" cy="-9" r="1.2" fill="#F6E595" />
        </g>
      )}

      {terrain === 'wald' && (
        <g>
          <ellipse cx="0" cy="13" rx="20" ry="6" fill="#214528" opacity="0.38" />
          {/* Left pine */}
          <g transform="translate(-12, 3)">
            <rect x="-1.6" y="5" width="3.2" height="6" rx="1" fill="#5D3B22" />
            <polygon points="0,-12 -8.5,2 8.5,2" fill="#215532" />
            <polygon points="0,-15 -6.5,-4 6.5,-4" fill="#2D7243" />
          </g>
          {/* Right pine */}
          <g transform="translate(12, 4)">
            <rect x="-1.6" y="5" width="3.2" height="5.5" rx="1" fill="#5D3B22" />
            <polygon points="0,-10 -8,2 8,2" fill="#1F4E2E" />
            <polygon points="0,-13 -6,-3 6,-3" fill="#2E7444" />
          </g>
          {/* Center tall pine */}
          <g transform="translate(0, 1)">
            <rect x="-2" y="8" width="4" height="6.5" rx="1" fill="#633D22" />
            <polygon points="0,-8 -11,9 11,9" fill="#1E4E2E" />
            <polygon points="0,-14 -9,1 9,1" fill="#2B6D3F" />
            <polygon points="0,-19 -7,-7 7,-7" fill="#3D8D55" />
          </g>
        </g>
      )}

      {terrain === 'huegel' && (
        <g>
          {/* Rolling highland ridges */}
          <path
            d="M -22 12 Q -10 -7 3 12 Z"
            fill="#9F8454"
            stroke="#7A6238"
            strokeWidth="1.2"
          />
          <path
            d="M -7 14 Q 8 -10 23 14 Z"
            fill="#B79A65"
            stroke="#7A6238"
            strokeWidth="1.2"
          />
          {/* Sunlit ridge highlights */}
          <path
            d="M -4 4 Q 8 -7 16 6"
            fill="none"
            stroke="#E7D4A6"
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M -16 6 Q -10 -2 -4 5"
            fill="none"
            stroke="#E7D4A6"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.55"
          />
        </g>
      )}

      {terrain === 'gebirge' && (
        <g>
          <ellipse cx="0" cy="14" rx="22" ry="6" fill="#39434E" opacity="0.42" />
          {/* Secondary peak */}
          <polygon points="10,-12 -4,14 23,14" fill="#515D6B" stroke="#36404A" strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points="10,-12 10,14 23,14" fill="#6A7888" />
          <polygon points="10,-12 5.4,-3.5 8.5,-1.2 11,-3.5 14.5,-2.5" fill="#F4F7FA" />
          {/* Tall primary peak */}
          <polygon points="-4,-20 -22,14 14,14" fill="#46525F" stroke="#303942" strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="-4,-20 -3,14 14,14" fill="#6D7C8C" />
          <polygon points="-4,-20 -11.5,-6 -7,-8.5 -3.5,-5 0.5,-8.5 3.8,-5.5" fill="#FFFFFF" />
        </g>
      )}

      {terrain === 'wasser' && (
        <g>
          <ellipse cx="0" cy="2" rx="21" ry="14" fill="#36809E" opacity="0.48" />
          <path
            d="M -17 -6 Q -11 -10 -5 -6 T 7 -6 T 17 -6"
            stroke="#D9F4FF"
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
            opacity="0.88"
          />
          <path
            d="M -19 2 Q -12 -2 -5 2 T 7 2 T 19 2"
            stroke="#C2EBFC"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.82"
          />
          <path
            d="M -13 10 Q -6 6 1 10 T 13 10"
            stroke="#E7F9FF"
            strokeWidth="2.1"
            strokeLinecap="round"
            fill="none"
            opacity="0.75"
          />
        </g>
      )}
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
  const bannerColor = owner !== null ? FACTION_TEMPLATES[owner].color : '#8E806C';
  const bannerDark = owner !== null ? FACTION_TEMPLATES[owner].darkColor : '#5D5244';
  const isCapital = kind === 'hauptstadt';

  return (
    <g
      transform={`translate(${cx}, ${cy}) scale(${scale})`}
      pointerEvents="none"
      opacity={hasUnitOnTop ? 0.58 : 1}
    >
      {/* Stone base shadow */}
      <ellipse cx="0" cy="14" rx={isCapital ? 23 : 20} ry="6.5" fill="#3D3122" opacity="0.34" />

      {/* Outer castle walls / buildings */}
      {isCapital ? (
        <g>
          {/* Grand Capital Citadel */}
          <rect x="-17" y="-7" width="9" height="20" rx="1" fill="#F2E7D0" stroke="#6E5B42" strokeWidth="1.3" />
          <rect x="8" y="-7" width="9" height="20" rx="1" fill="#E6D6B7" stroke="#6E5B42" strokeWidth="1.3" />
          <rect x="-9" y="-13" width="18" height="26" rx="1" fill="#FAF2E0" stroke="#6E5B42" strokeWidth="1.4" />
          {/* Faction roof / battlements */}
          <polygon points="-19,-7 -12.5,-15 -6,-7" fill={bannerColor} stroke={bannerDark} strokeWidth="1.1" />
          <polygon points="6,-7 12.5,-15 19,-7" fill={bannerColor} stroke={bannerDark} strokeWidth="1.1" />
          <polygon points="-11,-13 0,-23 11,-13" fill={bannerColor} stroke={bannerDark} strokeWidth="1.2" />
          {/* Crown crest */}
          <path d="M -4.5 -3 L -3 -7.5 L 0 -4.8 L 3 -7.5 L 4.5 -3 Z" fill="#F4C144" stroke="#7A520B" strokeWidth="0.9" />
          {/* Arch gate */}
          <path d="M -4 13 L -4 5 Q 0 1 4 5 L 4 13 Z" fill="#5E4124" />
        </g>
      ) : (
        <g>
          {/* Specialized Town Keep */}
          <rect x="-14" y="-3" width="11" height="15" rx="1" fill="#EFE3CA" stroke="#6E5B42" strokeWidth="1.2" />
          <rect x="3" y="-3" width="11" height="15" rx="1" fill="#E5D5B6" stroke="#6E5B42" strokeWidth="1.2" />
          <rect x="-7" y="-9" width="14" height="21" rx="1" fill="#FAF2E0" stroke="#6E5B42" strokeWidth="1.3" />
          {/* Roofs tinted with faction color */}
          <polygon points="-16,-2 -8.5,-10 -1,-2" fill={bannerColor} stroke={bannerDark} strokeWidth="1.1" />
          <polygon points="1,-2 8.5,-10 16,-2" fill={bannerColor} stroke={bannerDark} strokeWidth="1.1" />
          <polygon points="-9,-9 0,-18 9,-9" fill={bannerColor} stroke={bannerDark} strokeWidth="1.2" />
          {/* Gate */}
          <path d="M -3.5 12 L -3.5 5 Q 0 2 3.5 5 L 3.5 12 Z" fill="#5E4124" />
        </g>
      )}

      {/* City HP bar - directly ON the city symbol (overlay) */}
      {!hasUnitOnTop && hp !== undefined && maxHp !== undefined && (
        <g transform="translate(0, -10)">
          {/* Background bar */}
          <rect x="-16" y="-4" width="32" height="8" rx="4" fill="#1A140C" opacity="0.95" stroke="#F4D37B" strokeWidth="1.2" />
          {/* HP fill */}
          <rect
            x="-15"
            y="-3"
            width={Math.max(4, 30 * (hp / maxHp))}
            height="6"
            rx="3"
            fill={hp / maxHp > 0.5 ? '#4CAF50' : hp / maxHp > 0.25 ? '#FF9800' : '#F44336'}
          />
          {/* HP text */}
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

      {/* Specialty Bonus Medallion on top-right of city so bonus type is instantly scannable */}
      {!hasUnitOnTop && (
        <g transform="translate(15, -14)">
          <circle
            r="8.2"
            fill="#2B231B"
            stroke="#F4D37B"
            strokeWidth="1.4"
          />
          {kind === 'hauptstadt' && (
            <path d="M -4 2.5 L -3 -2.5 L 0 0 L 3 -2.5 L 4 2.5 Z" fill="#F7C948" />
          )}
          {kind === 'handel' && (
            <g>
              <circle r="4.2" fill="#F7C948" stroke="#9E6E10" strokeWidth="0.9" />
              <text x="0" y="2.2" textAnchor="middle" fill="#634005" fontSize="6.5" fontWeight="900">
                G
              </text>
            </g>
          )}
          {kind === 'schmiede' && (
            /* Sword/Attack icon */
            <g stroke="#FF8A65" strokeWidth="1.6" strokeLinecap="round">
              <line x1="-3.5" y1="3.5" x2="3.5" y2="-3.5" />
              <line x1="-2.2" y1="0.8" x2="0.8" y2="3.8" />
            </g>
          )}
          {kind === 'festung' && (
            /* Shield/Defense icon */
            <path
              d="M 0 -4.2 L 3.8 -2.4 L 3.4 1.4 Q 0 4.5 0 4.5 Q 0 4.5 -3.4 1.4 L -3.8 -2.4 Z"
              fill="#90CAF9"
              stroke="#1E4B7A"
              strokeWidth="0.8"
            />
          )}
          {kind === 'kaserne' && (
            /* Star/XP Academy icon */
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
