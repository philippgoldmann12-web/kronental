import React from 'react';
import { Castle, Crown, Dices, Home, Scale, Star, Swords, Trophy } from 'lucide-react';
import {
  FactionState,
  MapTile,
  Unit,
} from '../types/game';
import { getEmpireBonuses } from '../game/combatEngine';
import { getLevelTier, UNIT_CONFIG } from '../game/unitConfig';

interface VictoryModalProps {
  open: boolean;
  winner: FactionState | null;
  round: number;
  tiles: Map<string, MapTile>;
  units: Unit[];
  leitfrageAnswer: 'verteidigung' | 'eroberung' | 'beides' | null;
  onPlayNewMap: () => void;
  onBackToMenu: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  open,
  winner,
  round,
  leitfrageAnswer,
  tiles,
  units,
  onPlayNewMap,
  onBackToMenu,
}) => {
  if (!open || !winner) return null;

  const bonuses = getEmpireBonuses(tiles, winner.id);
  const winnerUnits = units.filter((u) => u.owner === winner.id && u.hp > 0);
  const topHero = [...winnerUnits].sort((a, b) => b.level - a.level || b.xp - a.xp)[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231B12]/60 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Sieg im Kronental"
    >
      <div className="w-full max-w-md max-h-[calc(100svh-2rem)] overflow-y-auto rounded-3xl border border-[#D4C3A3] bg-[#FAF6EC] p-5 text-center shadow-2xl sm:p-6">
        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-lg"
          style={{
            background: `linear-gradient(135deg, ${winner.color}, ${winner.darkColor})`,
          }}
        >
          <Trophy className="h-8 w-8 text-[#FFE07A]" />
        </div>

        <p className="mt-3 text-xs font-bold tracking-wider text-[#8C6420] uppercase">
          Totaler Sieg nach Runde {round}
        </p>
        <h2 className="font-display mt-1 text-2xl font-extrabold text-[#2B231B]">
          {winner.name} triumphiert!
        </h2>
        <p className="mt-1 text-xs text-[#6B5D4A]">
          {winner.controller === 'ai'
            ? 'Die gegnerische Armee hat das Kronental unterworfen.'
            : 'Alle feindlichen Reiche wurden geschlagen — das Kronental gehört dir!'}
        </p>

        {/* Battle Summary */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 rounded-2xl border border-[#E2D5BC] bg-[#F3ECE0] p-4 text-left">
          <div className="rounded-xl bg-[#FAF6EC] p-2.5">
            <p className="flex items-center gap-1 text-[10.5px] font-bold text-[#7A6B56] uppercase">
              <Castle className="h-3.5 w-3.5 text-[#C4881F]" />
              Eroberte Städte
            </p>
            <p className="font-display mt-0.5 text-xl font-extrabold text-[#2B231B] tabular-nums">
              {bonuses.cityCount}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF6EC] p-2.5">
            <p className="flex items-center gap-1 text-[10.5px] font-bold text-[#7A6B56] uppercase">
              <Swords className="h-3.5 w-3.5 text-[#B83928]" />
              Überlebende Truppen
            </p>
            <p className="font-display mt-0.5 text-xl font-extrabold text-[#2B231B] tabular-nums">
              {winnerUnits.length}
            </p>
          </div>

          {topHero && (
            <div className="col-span-2 flex items-center justify-between rounded-xl border border-[#E5D4AD] bg-[#FCF4DF] px-3 py-2">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-[#C4881F]" />
                <div>
                  <p className="text-[10px] font-bold text-[#8A5F14] uppercase">
                    Bester Soldat der Schlacht
                  </p>
                  <p className="text-xs font-extrabold text-[#2B231B]">
                    {UNIT_CONFIG[topHero.kind].name} · {getLevelTier(topHero.level).title}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#2B231B] px-2.5 py-1 text-[11px] font-bold text-[#F9D672]">
                <Star className="h-3 w-3 fill-current" />
                Stufe {topHero.level} ({topHero.xp} EP)
              </span>
            </div>
          )}
        </div>

        {/* Leitfrage Answer */}
        {leitfrageAnswer && (
          <div className="mt-4 rounded-2xl border border-[#E5D9C2] bg-[#F3ECE0] p-3 text-left">
            <p className="flex items-center gap-1 text-[10.5px] font-bold text-[#7A6B56] uppercase mb-1">
              <Scale className="h-3.5 w-3.5 text-[#B87C14]" />
              Deine historische Einschätzung
            </p>
            <p className="text-[11px] leading-snug text-[#4B3F31]">
              <span className="font-bold">
                {leitfrageAnswer === 'verteidigung'
                  ? 'Verteidigung'
                  : leitfrageAnswer === 'eroberung'
                    ? 'Eroberung'
                    : 'Beides / Eine Mischung'}
              </span>
              {leitfrageAnswer === 'beides' && (
                <span className="text-[#4B3F31]">
                  — Historisch am präzisesten: Die Kriege begannen 1792 als
                  Verteidigung (Valmy), wurden aber schnell zu Eroberungs- und
                  Exportkriegen der Revolution.
                </span>
              )}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#D4C5AA] bg-[#F3ECE0] px-4 py-2.5 text-sm font-bold text-[#4B3F31] transition-colors hover:bg-[#EAE0CC]"
          >
            <Home className="h-4 w-4" />
            Setup
          </button>
          <button
            type="button"
            onClick={onPlayNewMap}
            className="inline-flex flex-[1.4] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#2E6B4B] px-4 py-2.5 text-sm font-bold text-[#FFFDF7] shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#24573C]"
          >
            <Dices className="h-4 w-4" />
            Neue Zufallskarte
          </button>
        </div>
      </div>
    </div>
  );
};
