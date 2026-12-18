import React from 'react';
import type { SiegeAffix, SiegeEnemyKind, SiegePlayerKind } from '../types/game';

/**
 * Symbole für die Truppen der Burgverteidigung (eigene Spezialtruppen und
 * Gegner der Koalition). Gleicher Stil wie die übrigen Spielsteine:
 * helle Konturen (#FFF4DE) auf der farbigen Scheibe, Koordinaten etwa ±12.
 */
export const SiegeSilhouette: React.FC<{ kind: SiegePlayerKind | SiegeEnemyKind }> = ({ kind }) => {
  switch (kind) {
    // ---------------- Eigene Truppen ----------------
    case 'nationalgarde':
      return (
        <g>
          {/* Muskete mit Bajonett, senkrecht */}
          <line x1="7.6" y1="11" x2="7.6" y2="-6" stroke="#8A5A2B" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="7.6" y1="-6" x2="7.6" y2="-13" stroke="#E6EAEE" strokeWidth="1.1" strokeLinecap="round" />
          {/* Zweispitz quer */}
          <path
            d="M -11 0 Q -9.5 -8.8 -2.2 -9.6 Q 4.8 -8.8 6.4 0 Q -2.2 -3.4 -11 0 Z"
            fill="#2B231B"
            stroke="#FFF4DE"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <path d="M -9.8 -1.6 Q -2.2 -5 5.2 -1.6" stroke="#E0A526" strokeWidth="0.8" fill="none" />
          {/* Kokarde */}
          <circle cx="-2.2" cy="-5.8" r="2.4" fill="#1F4E9A" />
          <circle cx="-2.2" cy="-5.8" r="1.6" fill="#FFFFFF" />
          <circle cx="-2.2" cy="-5.8" r="0.8" fill="#C0392B" />
          {/* Kragen mit Epauletten */}
          <path d="M -9 7.5 Q -2.2 3 4.6 7.5 L 4.6 10 L -9 10 Z" fill="#FFF4DE" stroke="#2B231B" strokeWidth="0.6" />
          <rect x="-10.2" y="5.6" width="3.6" height="2" rx="0.8" fill="#E0A526" />
          <rect x="2.2" y="5.6" width="3.6" height="2" rx="0.8" fill="#E0A526" />
        </g>
      );
    case 'pionier':
      return (
        <g>
          {/* Schaufel */}
          <line x1="-8" y1="9" x2="5" y2="-6" stroke="#C9934F" strokeWidth="2" strokeLinecap="round" />
          <path d="M 3.6 -4.6 L 8.8 -10.4 Q 11 -11 11.2 -8.6 L 6 -3 Z" fill="#DCE1E6" stroke="#2B231B" strokeWidth="0.8" strokeLinejoin="round" />
          {/* Axt */}
          <line x1="8" y1="9" x2="-5" y2="-6" stroke="#A8743F" strokeWidth="2" strokeLinecap="round" />
          <path d="M -4.6 -5.2 Q -10.6 -6.6 -10.4 -11.4 Q -6 -10.8 -2.8 -7.8 Z" fill="#E6EAEE" stroke="#2B231B" strokeWidth="0.8" strokeLinejoin="round" />
          {/* Holzpfahl */}
          <path d="M -2 10.5 L -2 3 L 0 0.6 L 2 3 L 2 10.5 Z" fill="#E7BD7E" stroke="#4B2E14" strokeWidth="0.7" />
        </g>
      );
    case 'feldscher':
      return (
        <g>
          {/* Arzttasche */}
          <path d="M -9 -2 L 9 -2 L 10 9 L -10 9 Z" fill="#8A5A2B" stroke="#FFF4DE" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M -4 -2 Q -4 -7 0 -7 Q 4 -7 4 -2" fill="none" stroke="#FFF4DE" strokeWidth="1.5" />
          {/* Heilzeichen */}
          <rect x="-1.6" y="0.2" width="3.2" height="7.2" rx="0.6" fill="#7EE08F" stroke="#1D4B24" strokeWidth="0.5" />
          <rect x="-3.6" y="2.2" width="7.2" height="3.2" rx="0.6" fill="#7EE08F" stroke="#1D4B24" strokeWidth="0.5" />
          {/* Verbandsrolle */}
          <circle cx="8.6" cy="-7.4" r="3" fill="#FFF8EB" stroke="#2B231B" strokeWidth="0.6" />
          <circle cx="8.6" cy="-7.4" r="1" fill="#D7CDBB" />
        </g>
      );
    case 'husar':
      return (
        <g>
          {/* Gebogener Säbel */}
          <path d="M -9 10 Q 2 6 9.6 -10.6" stroke="#E6EAEE" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <line x1="-10.6" y1="8" x2="-6.6" y2="11.6" stroke="#E0A526" strokeWidth="1.8" strokeLinecap="round" />
          {/* Pelzmütze (Kolpak) mit Federbusch */}
          <path d="M -7.6 2 L -8 -6.4 Q -2.4 -10.6 3.2 -6.4 L 2.8 2 Z" fill="#3A2A1C" stroke="#FFF4DE" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M -6.8 -3.6 L 2.2 -3.6 M -6.8 -0.6 L 2.2 -0.6" stroke="#E0A526" strokeWidth="0.7" />
          <path d="M 1.4 -7.6 Q 4.4 -13 6.2 -8 Q 4 -8.6 2.6 -6.2 Z" fill="#FFF4DE" stroke="#5A4A38" strokeWidth="0.5" />
          {/* Herabhängender Mützenbeutel */}
          <path d="M -8 -5.4 Q -12 -3.4 -10.6 1.4 L -8 -0.6 Z" fill="#C0392B" stroke="#5E140C" strokeWidth="0.5" />
        </g>
      );
    case 'moerser':
      return (
        <g>
          {/* Holzblock */}
          <path d="M -10 9.6 L -8 4 L 8 4 L 10 9.6 Z" fill="#A8743F" stroke="#4B2E14" strokeWidth="0.8" strokeLinejoin="round" />
          {/* Kurzes dickes Rohr, steil nach oben */}
          <path d="M -6.6 5 L -3.8 -5.4 L 4.4 -3.4 L 3.2 6 Z" fill="#8E949B" stroke="#2B231B" strokeWidth="0.9" strokeLinejoin="round" />
          <ellipse cx="0.3" cy="-4.4" rx="4.3" ry="1.6" transform="rotate(14 0.3 -4.4)" fill="#2B231B" stroke="#DCE1E6" strokeWidth="0.6" />
          {/* Fliegende Bombe mit Lunte */}
          <circle cx="7.4" cy="-9.4" r="3" fill="#2B2B2B" stroke="#FFF4DE" strokeWidth="0.7" />
          <path d="M 8.8 -11.8 Q 10 -13.6 11.6 -13" stroke="#E7BD7E" strokeWidth="0.8" fill="none" />
          <circle cx="11.8" cy="-13.1" r="1.1" fill="#F8D264" />
        </g>
      );
    case 'ballon':
      return (
        <g>
          {/* Ballonhülle in Trikolore */}
          <ellipse cx="0" cy="-4" rx="9" ry="9.6" fill="#FFF4DE" stroke="#2B231B" strokeWidth="0.9" />
          <path d="M -3 -13.4 Q -6.4 -4 -3 5.2 L 3 5.2 Q 6.4 -4 3 -13.4 Z" fill="#FFFFFF" />
          <path d="M -9 -4 Q -9 -12 -3 -13.4 Q -6.4 -4 -3 5.2 Q -8 2 -9 -4 Z" fill="#1F4E9A" />
          <path d="M 9 -4 Q 9 -12 3 -13.4 Q 6.4 -4 3 5.2 Q 8 2 9 -4 Z" fill="#C0392B" />
          <ellipse cx="0" cy="-4" rx="9" ry="9.6" fill="none" stroke="#2B231B" strokeWidth="0.9" />
          {/* Seile und Korb */}
          <path d="M -3 5 L -2.6 8.6 M 3 5 L 2.6 8.6" stroke="#E7BD7E" strokeWidth="0.8" />
          <rect x="-3.4" y="8.4" width="6.8" height="3.6" rx="0.8" fill="#A8743F" stroke="#4B2E14" strokeWidth="0.7" />
          <circle cx="5.6" cy="-9" r="1.4" fill="#FFFFFF" opacity="0.7" />
        </g>
      );
    case 'schanze':
      return (
        <g>
          <path d="M -12 7 Q 0 1 12 7 L 12 10 L -12 10 Z" fill="#7A5A33" />
          {[-9, -4.5, 0, 4.5, 9].map((x, i) => (
            <path
              key={i}
              d={`M ${x - 1.9} 8 L ${x - 1.9} ${-5 + (i % 2) * 2} L ${x} ${-9 + (i % 2) * 2} L ${x + 1.9} ${-5 + (i % 2) * 2} L ${x + 1.9} 8 Z`}
              fill="#D8A866"
              stroke="#4B2E14"
              strokeWidth="0.8"
              strokeLinejoin="round"
            />
          ))}
          <line x1="-11.5" y1="0" x2="11.5" y2="0" stroke="#4B2E14" strokeWidth="1.4" />
        </g>
      );

    // ---------------- Gegner der Koalition ----------------
    case 'fuesilier':
      return (
        <g>
          {/* Muskete schräg */}
          <line x1="-9" y1="10" x2="8" y2="-9" stroke="#8A5A2B" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="8" y1="-9" x2="11" y2="-12.4" stroke="#E6EAEE" strokeWidth="1" strokeLinecap="round" />
          {/* Spitze Grenadier-/Füsiliermütze mit Messingschild */}
          <path d="M -7.6 6 L -6.4 -4 L -1.4 -12 L 3.6 -4 L 4.8 6 Z" fill="#E0A526" stroke="#FFF4DE" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M -5 2.4 L -1.4 -8 L 2.2 2.4 Z" fill="#B97F12" />
          <circle cx="-1.4" cy="-1.6" r="1.6" fill="#2B231B" />
          <rect x="-8" y="5" width="13.2" height="2.6" rx="0.8" fill="#2B231B" stroke="#FFF4DE" strokeWidth="0.5" />
          <circle cx="-1.4" cy="-12.4" r="1.4" fill="#FFF4DE" />
        </g>
      );
    case 'jaeger':
      return (
        <g>
          {/* Büchse waagerecht im Anschlag */}
          <line x1="-11" y1="6.4" x2="-3" y2="5" stroke="#8A5A2B" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="-3.6" y1="5.2" x2="11.4" y2="3" stroke="#DCE1E6" strokeWidth="1.3" strokeLinecap="round" />
          {/* Grüner Hut mit Feder */}
          <path d="M -9 -1 Q -8 -5 -5 -5.6 L -4 -10 Q 0 -12 3.8 -10 L 4.6 -5.6 Q 8 -5 9 -1 Q 0 -3.6 -9 -1 Z" fill="#2F6B3C" stroke="#FFF4DE" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M -4.4 -6.6 L 4.2 -6.6" stroke="#1B3D22" strokeWidth="1" />
          <path d="M 3.6 -8 Q 9 -12.6 10.4 -7.4 Q 7.4 -8.4 4.6 -6.8 Z" fill="#E7DCC4" stroke="#5A4A38" strokeWidth="0.5" />
        </g>
      );
    case 'ulan':
      return (
        <g>
          {/* Lanze mit Wimpel */}
          <line x1="-10" y1="11" x2="8" y2="-12" stroke="#E7BD7E" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M 8 -12 L 9.8 -14.6 L 9.2 -11 Z" fill="#E6EAEE" />
          <path d="M 6.6 -10.4 L 11.6 -9.4 L 8.6 -8 L 11 -6.4 L 5.2 -8.4 Z" fill="#FFF4DE" stroke="#7F2316" strokeWidth="0.5" />
          {/* Tschapka mit eckigem Deckel */}
          <path d="M -7 6 L -6 -1 L -3 -4 L 1 -4 L 4 -1 L 5 6 Z" fill="#2B231B" stroke="#FFF4DE" strokeWidth="0.8" strokeLinejoin="round" />
          <path d="M -8 -4.6 L -1 -8.6 L 6 -4.6 L -1 -1.4 Z" fill="#E0A526" stroke="#7D520A" strokeWidth="0.7" strokeLinejoin="round" />
          <rect x="-7.6" y="5" width="13.4" height="2.2" rx="0.8" fill="#E0A526" />
        </g>
      );
    case 'mineur':
      return (
        <g>
          {/* Pulverfass */}
          <path d="M -8 -6 Q -9.6 1.6 -8 9 L 8 9 Q 9.6 1.6 8 -6 Z" fill="#9C6A36" stroke="#FFF4DE" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M -9 -2 Q 0 -0.8 9 -2 M -9 5 Q 0 6.2 9 5" stroke="#3B2C1C" strokeWidth="1.3" fill="none" />
          <ellipse cx="0" cy="-6" rx="8" ry="2.2" fill="#B98A50" stroke="#3B2C1C" strokeWidth="0.8" />
          <text x="0" y="3.2" textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#2B231B">
            PULVER
          </text>
          {/* Brennende Lunte mit Funken */}
          <path d="M 1.6 -7 Q 3.6 -11 7.4 -10.6" stroke="#E7BD7E" strokeWidth="1" fill="none" />
          <circle cx="8.4" cy="-10.8" r="2" fill="#FFB347" />
          <circle cx="8.4" cy="-10.8" r="1" fill="#FFF7C2" />
          <path d="M 8.4 -14.4 L 8.4 -13.2 M 11.6 -10.8 L 10.6 -10.8 M 10.8 -13.4 L 10 -12.6" stroke="#FFD95A" strokeWidth="0.8" strokeLinecap="round" />
        </g>
      );
    case 'kuerassier':
      return (
        <g>
          {/* Brustpanzer */}
          <path d="M -8.6 -1.6 Q -9.2 7.4 0 10.6 Q 9.2 7.4 8.6 -1.6 Q 0 -4 -8.6 -1.6 Z" fill="#DCE1E6" stroke="#2B231B" strokeWidth="1" strokeLinejoin="round" />
          <path d="M 0 -3.2 L 0 10" stroke="#8E949B" strokeWidth="0.8" />
          <circle cx="-4.4" cy="2" r="0.8" fill="#8E949B" />
          <circle cx="4.4" cy="2" r="0.8" fill="#8E949B" />
          {/* Helm mit Rosshaarkamm */}
          <path d="M -5 -3.6 Q -5.4 -10 0 -10.4 Q 5.4 -10 5 -3.6 Z" fill="#E0A526" stroke="#FFF4DE" strokeWidth="0.8" strokeLinejoin="round" />
          <path d="M -1 -10.6 Q 4 -14.6 9.6 -10.2 Q 7.4 -6.6 9.4 -3.6 Q 5 -6 2 -9 Z" fill="#2B231B" stroke="#FFF4DE" strokeWidth="0.6" />
        </g>
      );
    case 'tambour':
      return (
        <g>
          {/* Trommel */}
          <ellipse cx="0" cy="-2.6" rx="9.4" ry="3" fill="#FFF4DE" stroke="#2B231B" strokeWidth="0.8" />
          <path d="M -9.4 -2.6 L -9.4 7 Q 0 11 9.4 7 L 9.4 -2.6 Q 0 0.6 -9.4 -2.6 Z" fill="#C0392B" stroke="#2B231B" strokeWidth="0.8" strokeLinejoin="round" />
          <path d="M -9.4 0 L -5 7.6 L -1.6 0.6 L 2 8.6 L 5.4 0.4 L 9.4 6.6" stroke="#F8D264" strokeWidth="0.9" fill="none" />
          {/* Trommelstöcke */}
          <line x1="-8.6" y1="-12" x2="-2.4" y2="-3.6" stroke="#E7BD7E" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="8.6" y1="-12" x2="2.4" y2="-3.6" stroke="#E7BD7E" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="-8.8" cy="-12.2" r="1.4" fill="#FFF4DE" />
          <circle cx="8.8" cy="-12.2" r="1.4" fill="#FFF4DE" />
        </g>
      );
    case 'haubitze':
      return (
        <g>
          {/* Lafette */}
          <path d="M -11 9 L -3 3 L 1 5 L -8 10.6 Z" fill="#6E5A44" stroke="#2B1D12" strokeWidth="0.8" strokeLinejoin="round" />
          {/* Kurzes, dickes, steiles Rohr */}
          <path d="M -5.6 3.4 L 3.4 -8.6 L 8 -5.2 L -0.6 6.4 Z" fill="#8E949B" stroke="#2B231B" strokeWidth="0.9" strokeLinejoin="round" />
          <ellipse cx="5.7" cy="-6.9" rx="2.9" ry="1.5" transform="rotate(37 5.7 -6.9)" fill="#2B231B" />
          {/* Rad */}
          <circle cx="0" cy="5.6" r="4.8" fill="none" stroke="#3B2C1C" strokeWidth="1.8" />
          <path d="M -4.6 5.6 H 4.6 M 0 0.8 V 10.4" stroke="#8E7355" strokeWidth="0.7" />
          <circle cx="0" cy="5.6" r="1.1" fill="#D5D9DE" />
          {/* Granate */}
          <circle cx="9" cy="7.6" r="2.4" fill="#2B2B2B" stroke="#FFF4DE" strokeWidth="0.5" />
        </g>
      );
    case 'belagerungsturm':
      return (
        <g>
          {/* Holzturm mit Planken */}
          <path d="M -8 9 L -6.4 -10 L 6.4 -10 L 8 9 Z" fill="#B98A50" stroke="#FFF4DE" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M -7.6 4 L 7.6 4 M -7.1 -1 L 7.1 -1 M -6.7 -5.6 L 6.7 -5.6" stroke="#5A3D1E" strokeWidth="0.9" />
          {/* Zinnen */}
          <path d="M -7.4 -10 L -7.4 -13 L -4.4 -13 L -4.4 -11 L -1.5 -11 L -1.5 -13 L 1.5 -13 L 1.5 -11 L 4.4 -11 L 4.4 -13 L 7.4 -13 L 7.4 -10 Z" fill="#8A5A2B" stroke="#FFF4DE" strokeWidth="0.6" />
          {/* Fallbrücke */}
          <path d="M -3 -8 L 3 -8 L 3 -2.4 L -3 -2.4 Z" fill="#3B2C1C" />
          {/* Räder */}
          <circle cx="-5.4" cy="9.6" r="2.6" fill="#3B2C1C" stroke="#E7BD7E" strokeWidth="0.8" />
          <circle cx="5.4" cy="9.6" r="2.6" fill="#3B2C1C" stroke="#E7BD7E" strokeWidth="0.8" />
        </g>
      );
    case 'herzog':
      return (
        <g>
          {/* Marschallstab */}
          <line x1="-10.4" y1="10" x2="-3" y2="2" stroke="#1F3A7A" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="-10.4" cy="10" r="1.4" fill="#E0A526" />
          <circle cx="-3" cy="2" r="1.4" fill="#E0A526" />
          {/* Großer Zweispitz mit weißem Federbusch */}
          <path d="M -9 -0.6 Q -6.6 -9.6 1 -10 Q 8.6 -9.6 10.6 -0.6 Q 1 -4.4 -9 -0.6 Z" fill="#2B231B" stroke="#E0A526" strokeWidth="1" strokeLinejoin="round" />
          <path d="M -3 -9.6 Q 1 -15.4 5.6 -9.6 Q 1 -11.4 -3 -9.6 Z" fill="#FFFFFF" stroke="#8E949B" strokeWidth="0.5" />
          {/* Herzogskrone als Abzeichen */}
          <path d="M -2.4 -2.6 L -2.4 -6.4 L -0.8 -4.6 L 0.8 -7.2 L 2.4 -4.6 L 4 -6.4 L 4 -2.6 Z" fill="#F8D264" stroke="#7D520A" strokeWidth="0.5" />
          {/* Orden auf der Brust */}
          <path d="M 4 3 L 5.6 6.4 L 9.2 6.6 L 6.4 8.8 L 7.4 12 L 4 10.2 L 0.6 12 L 1.6 8.8 L -1.2 6.6 L 2.4 6.4 Z" fill="#F8D264" stroke="#7D520A" strokeWidth="0.5" />
        </g>
      );
    case 'emigrant':
      return (
        <g>
          {/* Säbel */}
          <path d="M -10 10 Q -2 4 9 -11" stroke="#E6EAEE" strokeWidth="1.7" fill="none" strokeLinecap="round" />
          <line x1="-11" y1="7.6" x2="-7.6" y2="11.6" stroke="#E0A526" strokeWidth="1.8" strokeLinecap="round" />
          {/* Dreispitz mit weißer Kokarde der Royalisten */}
          <path d="M -10 1 Q -9 -7 -2 -9 Q 5 -7 6 1 Q -2 -3 -10 1 Z" fill="#2B231B" stroke="#FFF4DE" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M -9 0 Q -2 -3.6 5 0" stroke="#E0A526" strokeWidth="0.8" fill="none" />
          <circle cx="-2" cy="-4.6" r="2.6" fill="#FFFFFF" stroke="#8E949B" strokeWidth="0.5" />
          {/* Lilie (Zeichen der Bourbonen) */}
          <path d="M 4 4 q -1.6 -3 0 -5.4 q 1.6 2.4 0 5.4 Z M 4 4 q -3 0 -3.6 -2.6 q 2.4 -0.4 3.6 2.6 Z M 4 4 q 3 0 3.6 -2.6 q -2.4 -0.4 -3.6 2.6 Z" fill="#F8D264" stroke="#7D520A" strokeWidth="0.5" />
          <rect x="1.8" y="4" width="4.4" height="1.2" rx="0.4" fill="#F8D264" />
        </g>
      );
    case 'wundarzt':
      return (
        <g>
          {/* Säge und Tasche des Wundarztes */}
          <path d="M -9 -2 L 9 -2 L 10 9 L -10 9 Z" fill="#5A3D1E" stroke="#FFF4DE" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M -4 -2 Q -4 -7 0 -7 Q 4 -7 4 -2" fill="none" stroke="#FFF4DE" strokeWidth="1.5" />
          <rect x="-1.6" y="0.2" width="3.2" height="7.2" rx="0.6" fill="#FFF4DE" />
          <rect x="-3.6" y="2.2" width="7.2" height="3.2" rx="0.6" fill="#FFF4DE" />
          <path d="M 6 -12 L 12 -6 L 10.6 -4.6 L 4.6 -10.6 Z" fill="#DCE1E6" stroke="#2B231B" strokeWidth="0.6" />
          <path d="M 5.4 -9.8 l 0.8 -0.8 M 6.8 -8.4 l 0.8 -0.8 M 8.2 -7 l 0.8 -0.8 M 9.6 -5.6 l 0.8 -0.8" stroke="#2B231B" strokeWidth="0.5" />
        </g>
      );
    case 'trosswagen':
      return (
        <g>
          {/* Planwagen mit Goldtruhe */}
          <path d="M -11 3 L -11 -3 Q -11 -11 0 -11 Q 11 -11 11 -3 L 11 3 Z" fill="#F1E2C6" stroke="#5A3D1E" strokeWidth="0.9" />
          <path d="M -6 -10 L -6 3 M 0 -11 L 0 3 M 6 -10 L 6 3" stroke="#C9A97A" strokeWidth="0.8" />
          <rect x="-12" y="2" width="24" height="4" rx="1" fill="#8A5A2B" stroke="#4B2E14" strokeWidth="0.7" />
          <circle cx="-7" cy="8" r="3.4" fill="#3B2C1C" stroke="#E7BD7E" strokeWidth="0.9" />
          <circle cx="7" cy="8" r="3.4" fill="#3B2C1C" stroke="#E7BD7E" strokeWidth="0.9" />
          {/* Münzen */}
          <circle cx="-3" cy="-4" r="2.6" fill="#F6C84C" stroke="#7D520A" strokeWidth="0.6" />
          <circle cx="2" cy="-5.4" r="2.6" fill="#F6C84C" stroke="#7D520A" strokeWidth="0.6" />
          <circle cx="0" cy="-1.4" r="2.6" fill="#F8D264" stroke="#7D520A" strokeWidth="0.6" />
        </g>
      );
    case 'suworow':
      return (
        <g>
          {/* Degen erhoben */}
          <line x1="-10" y1="10" x2="8" y2="-12" stroke="#E6EAEE" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M -9.4 6.4 L -5.6 10.4" stroke="#E0A526" strokeWidth="2" strokeLinecap="round" />
          {/* Russischer Helm mit grünem Federbusch */}
          <path d="M -8.6 4 Q -9.4 -7 0 -8.4 Q 9.4 -7 8.6 4 Z" fill="#2F6B3C" stroke="#E0A526" strokeWidth="1" strokeLinejoin="round" />
          <path d="M -8.6 4 L 8.6 4 L 7.6 6.4 L -7.6 6.4 Z" fill="#E0A526" />
          <path d="M -4 -8 Q 0 -16 4 -8 Q 0 -10.4 -4 -8 Z" fill="#7EE08F" stroke="#1B5230" strokeWidth="0.5" />
          {/* Doppeladler-Abzeichen */}
          <path d="M -3.4 -2 Q 0 -5 3.4 -2 L 2 1.6 L 0 0.4 L -2 1.6 Z" fill="#F8D264" stroke="#7D520A" strokeWidth="0.5" />
        </g>
      );
    case 'riesenmoerser':
      return (
        <g>
          {/* Schwerer Steinsockel */}
          <path d="M -11 10 L -9.6 3.6 L 9.6 3.6 L 11 10 Z" fill="#6E6A64" stroke="#2B231B" strokeWidth="0.8" strokeLinejoin="round" />
          {/* Riesiges Rohr */}
          <path d="M -8.6 5 L -5.6 -7.4 L 6.4 -5 L 5.2 6 Z" fill="#5A5F66" stroke="#DCE1E6" strokeWidth="1" strokeLinejoin="round" />
          <path d="M -7.4 0 L 5.8 1.2 M -6.6 -3.6 L 6.1 -2" stroke="#E0A526" strokeWidth="1.1" />
          <ellipse cx="0.4" cy="-6.2" rx="6.1" ry="2" transform="rotate(12 0.4 -6.2)" fill="#14100B" stroke="#DCE1E6" strokeWidth="0.6" />
          {/* Riesenbombe */}
          <circle cx="8.6" cy="-11" r="3.4" fill="#2B2B2B" stroke="#FFF4DE" strokeWidth="0.7" />
          <circle cx="11.6" cy="-13.6" r="1.2" fill="#FFB347" />
        </g>
      );
  }
};

/** Farbe und Symbol für Elite-Eigenschaften. */
export const AFFIX_STYLE: Record<SiegeAffix, { label: string; color: string; hint: string }> = {
  gepanzert: { label: 'Gepanzert', color: '#6B7785', hint: '+3 Verteidigung' },
  rasend: { label: 'Rasend', color: '#C0392B', hint: '+3 Angriff' },
  flink: { label: 'Flink', color: '#D9A21B', hint: '+1 Bewegung' },
  zaeh: { label: 'Zäh', color: '#7A4FA0', hint: '+50 % Lebenspunkte' },
  regeneration: { label: 'Regeneration', color: '#2E8B57', hint: 'heilt 3 LP pro Runde' },
};

/** Kleines Abzeichen für Elite-Gegner (unten links am Spielstein). */
export const AffixBadge: React.FC<{ affix: SiegeAffix }> = ({ affix }) => {
  const st = AFFIX_STYLE[affix];
  return (
    <g transform="translate(-14.5, 8.5)">
      <path d="M 0 -6.4 L 5.6 -3.2 L 5.6 3.2 L 0 6.4 L -5.6 3.2 L -5.6 -3.2 Z" fill={st.color} stroke="#FFF4DE" strokeWidth="1.1" />
      {affix === 'gepanzert' && (
        <path d="M -2.6 -3 L 2.6 -3 L 2.6 0.4 Q 0 3.6 0 3.6 Q 0 3.6 -2.6 0.4 Z" fill="#FFF4DE" />
      )}
      {affix === 'rasend' && (
        <path d="M 0 -3.8 Q 3 -0.6 1.6 2.6 Q 0.8 3.8 0 3.8 Q -2.8 3 -2.2 0 Q -1.4 1 -0.6 0.8 Q -1.4 -1.8 0 -3.8 Z" fill="#FFE07A" />
      )}
      {affix === 'flink' && (
        <path d="M -3 -2.6 L 0 0 L -3 2.6 M 0.4 -2.6 L 3.4 0 L 0.4 2.6" stroke="#FFF4DE" strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {affix === 'zaeh' && (
        <path d="M 0 3.4 L -3 0.2 Q -4 -2.6 -1.6 -3 Q -0.4 -3 0 -1.6 Q 0.4 -3 1.6 -3 Q 4 -2.6 3 0.2 Z" fill="#FFF4DE" />
      )}
      {affix === 'regeneration' && (
        <path d="M -0.9 -3.4 H 0.9 V -0.9 H 3.4 V 0.9 H 0.9 V 3.4 H -0.9 V 0.9 H -3.4 V -0.9 H -0.9 Z" fill="#FFF4DE" />
      )}
    </g>
  );
};

/** Goldene Krone über Bossen. */
export const BossCrown: React.FC = () => (
  <g transform="translate(0, -21)">
    <path
      d="M -9 3 L -10 -5 L -5 -1 L 0 -7.5 L 5 -1 L 10 -5 L 9 3 Z"
      fill="#F6C84C"
      stroke="#6B4708"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <circle cx="0" cy="-0.6" r="1.5" fill="#C0392B" />
    <circle cx="-5.6" cy="0.6" r="1" fill="#1F4E9A" />
    <circle cx="5.6" cy="0.6" r="1" fill="#1F4E9A" />
  </g>
);
