import React from 'react';
import { Sword, Sparkles, X } from 'lucide-react';
import { UnitKind } from '../types/game';

const abilityInfo: Record<UnitKind, { name: string; description: string; color: string; icon: React.ReactNode }> = {
  krieger: {
    name: 'Schwerer Hieb',
    description: 'Doppelschaden an einem Ziel',
    color: '#E54B3B',
    icon: <Sword className="h-5 w-5" />,
  },
  schuetze: {
    name: 'Pfeilhagel',
    description: 'Reichweite 6: Ziel 3x Schaden, angrenzende Felder voller Schaden',
    color: '#4CAF50',
    icon: <Sword className="h-5 w-5" />,
  },
  ritter: {
    name: 'Stürmender Angriff',
    description: 'Reichweite 2, Angriff ohne Gegenschlag, 2x Schaden',
    color: '#2E6B4B',
    icon: <Sword className="h-5 w-5" />,
  },
  musketier: {
    name: 'Salve',
    description: 'Reichweite 4: Alle Feinde im Bereich 3 nehmen 2x Schaden',
    color: '#9C27B0',
    icon: <Sword className="h-5 w-5" />,
  },
  reiter: {
    name: 'Flankenangriff',
    description: 'Reichweite 2, 3x Schaden bei 2+ freundlichen Nachbarn',
    color: '#FF9800',
    icon: <Sword className="h-5 w-5" />,
  },
  plaquedoctor: {
    name: 'Pestbringer',
    description: 'Alle Feinde in Reichweite 2 werden vergiftet (3 Runden, 4 Schaden/Runde)',
    color: '#795548',
    icon: <Sword className="h-5 w-5" />,
  },
  schwereKavallerie: {
    name: 'Panzerstoß',
    description: 'Linie von 4 Feldern, 3x Schaden, Verteidigung ignoriert',
    color: '#B71C1C',
    icon: <Sword className="h-5 w-5" />,
  },
  katapult: {
    name: 'Totaler Beschuss',
    description: 'Alle feindlichen Einheiten auf der Karte nehmen vollen Schaden',
    color: '#7B1FA2',
    icon: <Sword className="h-5 w-5" />,
  },
  rammbock: {
    name: 'Ramme',
    description: '20 Schaden auf Städte, 5 auf Truppen',
    color: '#795548',
    icon: <Sword className="h-5 w-5" />,
  },
  sansculotte: {
    name: 'Ça ira!',
    description: 'Mit dem Revolutionslied zum Angriff: Ziel nimmt 2x Schaden',
    color: '#C0392B',
    icon: <Sword className="h-5 w-5" />,
  },
  grenadier: {
    name: 'Granatwurf',
    description: 'Ziel 2x Schaden, angrenzende Feinde voller Schaden',
    color: '#5D4037',
    icon: <Sword className="h-5 w-5" />,
  },
  tirailleur: {
    name: 'Gezielter Schuss',
    description: 'Aus der Deckung: Ziel nimmt 3x Schaden',
    color: '#2E7D32',
    icon: <Sword className="h-5 w-5" />,
  },
  kanone: {
    name: 'Kartätschen',
    description: 'Ziel 2x Schaden, angrenzende Feinde voller Schaden',
    color: '#8D6E2F',
    icon: <Sword className="h-5 w-5" />,
  },
};

export const SpecialAbilityModal: React.FC<SpecialAbilityModalProps> = ({
  open,
  unitKind,
  onSelect,
  onClose,
}) => {
  if (!open) return null;

  const info = abilityInfo[unitKind];

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-[#231B12]/65 p-4 backdrop-blur-[4px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Spezialfähigkeit wählen"
    >
      <div
        className="max-w-md w-full max-h-[calc(100svh-2rem)] overflow-y-auto rounded-3xl border border-[#D4C3A3] bg-gradient-to-b from-[#FFFDF5] to-[#FAF0D7] p-5 text-center shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-[#E5D9C2] pb-3 mb-4">
          <Sparkles className="h-5 w-5 text-[#C4881F]" />
          <h3 className="font-display text-sm font-bold text-[#2B231B]">
            Spezialfähigkeit wählen
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer p-1 text-[#7A6B56] hover:text-[#2B231B]"
            aria-label="Abbrechen"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="font-display text-lg font-bold leading-snug text-[#2B231B] mb-2">
          Wie möchtest du angreifen?
        </p>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelect(false);
            }}
            className="w-full cursor-pointer flex items-center justify-between rounded-xl border px-3 py-3 text-left transition-all duration-150 border-[#D4C5AA] bg-[#F5EFE2] text-[#4B3F31] hover:bg-[#EAE0CC] hover:border-[#B98E38]"
          >
            <div className="flex items-center gap-2">
              <Sword className="h-4 w-4 text-[#7A6B56]" />
              <span className="font-bold text-[#2B231B]">Normaler Angriff</span>
            </div>
            <span className="text-[10px] text-[#7A6B56]">Standard-Schaden</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSelect(true);
            }}
            className="w-full cursor-pointer flex items-center justify-between rounded-xl border px-3 py-3 text-left transition-all duration-150 border-2 border-[#C4881F] bg-[#FFF8E8] text-[#C4881F] shadow-lg shadow-[#C4881F]/30"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#C4881F]" />
              <span className="font-bold text-[#2B231B]">{info.name}</span>
            </div>
            <span className="text-[10px] text-[#8A5A12] font-bold">{info.description}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
