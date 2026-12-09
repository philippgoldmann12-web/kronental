import React from 'react';
import { ArrowRight, Coins, Shield } from 'lucide-react';
import { FactionState } from '../types/game';

interface TurnHandoffOverlayProps {
  faction: FactionState | null;
  round: number;
  incomeJustReceived: number;
  onConfirm: () => void;
}

export const TurnHandoffOverlay: React.FC<TurnHandoffOverlayProps> = ({
  faction,
  round,
  incomeJustReceived,
  onConfirm,
}) => {
  if (!faction) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#231B12]/55 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Zug von ${faction.name}`}
    >
      <div className="w-full max-w-sm max-h-[calc(100svh-2rem)] overflow-y-auto rounded-3xl border border-[#D4C3A3] bg-[#FAF6EC] p-5 text-center shadow-2xl sm:p-6">
        <div
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-md"
          style={{
            background: `linear-gradient(135deg, ${faction.color}, ${faction.darkColor})`,
          }}
        >
          <Shield className="h-7 w-7" />
        </div>

        <p className="mt-3 text-xs font-bold tracking-wider text-[#8A611B] uppercase">
          Runde {round} · Spielerwechsel
        </p>
        <h2 className="font-display mt-1 text-2xl font-extrabold text-[#2B231B]">
          {faction.name} ist dran!
        </h2>
        <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#EFE3C8] px-3 py-1 text-xs font-bold text-[#7A5212] tabular-nums">
          <Coins className="h-3.5 w-3.5 text-[#C58A20]" />
          {faction.gold} Gold (+{incomeJustReceived} Einkommen)
        </p>

        <button
          type="button"
          onClick={onConfirm}
          className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold text-white shadow-md transition-all hover:-translate-y-0.5"
          style={{ backgroundColor: faction.color }}
        >
          Zug beginnen
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
