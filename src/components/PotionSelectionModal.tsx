import React from 'react';
import { FlaskConical, ShieldAlert, Droplets, Heart, X, Sword } from 'lucide-react';

interface PotionSelectionModalProps {
  open: boolean;
  onClose: () => void;
  onSelectPotion: (potionType: 'normal' | 'gift' | 'verlangsamen' | 'heilung') => void;
}

const potionOptions = [
  {
    id: 'normal' as const,
    name: 'Normaler Angriff',
    description: 'Direkter Nahkampfangriff',
    icon: Sword,
    color: '#2B231B',
  },
  {
    id: 'gift' as const,
    name: 'Giftflasche',
    description: 'AoE Gift: 2 Schaden/Runde für 3 Runden',
    icon: Droplets,
    color: '#4A9E6B',
  },
  {
    id: 'verlangsamen' as const,
    name: 'Verlangsamung',
    description: 'Feind kann sich nicht bewegen (2 Runden)',
    icon: ShieldAlert,
    color: '#E8A89E',
  },
  {
    id: 'heilung' as const,
    name: 'Heilflasche',
    description: 'Voll heilt eigene Einheit in Reichweite',
    icon: Heart,
    color: '#2E6B4B',
  },
];

export const PotionSelectionModal: React.FC<PotionSelectionModalProps> = ({
  open,
  onClose,
  onSelectPotion,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-[#231B12]/65 p-4 backdrop-blur-[4px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Plaque Doctor - Spezialphiole wählen"
    >
      <div
        className="max-w-md w-full max-h-[calc(100svh-2rem)] overflow-y-auto rounded-3xl border border-[#D4C3A3] bg-[#FAF6EC] p-5 text-center shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#E5D9C2] pb-3 mb-4">
          <FlaskConical className="h-5 w-5 text-[#8A611B]" />
          <h3 className="font-display text-sm font-bold text-[#2B231B]">
            Spezialphiole wählen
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

        <p className="font-display text-lg font-bold leading-snug text-[#2B231B] mb-6">
          Wie soll der Plaque Doctor angreifen?
        </p>

        <div className="space-y-2">
          {potionOptions.map((potion) => (
            <button
              key={potion.id}
              type="button"
              onClick={() => {
                onSelectPotion(potion.id);
                onClose();
              }}
              className={[
                'w-full cursor-pointer flex items-center justify-between rounded-xl border px-3 py-3 text-left transition-all duration-150',
                'border-[#D4C5AA] bg-[#F5EFE2] text-[#4B3F31] hover:bg-[#EAE0CC] hover:border-[#B98E38]',
              ].join(' ')}
            >
              <div className="flex items-center gap-3">
                <div className={`flex items-center justify-center rounded-lg text-white`} style={{ backgroundColor: potion.color }}>
                  <potion.icon className="h-5 w-5" />
                </div>
                <div className="flex-1 text-left">
                  <p className="font-bold text-[#2B231B]">{potion.name}</p>
                  <p className="text-[10px] text-[#7A6B56]">{potion.description}</p>
                </div>
              </div>
              <div className="w-8 h-8 rounded-full border border-[#D4C5AA] flex items-center justify-center text-[10px] font-bold text-[#7A6B56]">
                {potion.id === 'normal' ? '1' : potion.id === 'gift' ? '2' : potion.id === 'verlangsamen' ? '3' : '4'}
              </div>
            </button>
          ))}
        </div>

        <p className="mt-4 text-[10.5px] text-[#7A6B56] italic">
          Tastatur: 1 = Normal · 2 = Gift · 3 = Verlangsamen · 4 = Heilung
        </p>
      </div>
    </div>
  );
};
