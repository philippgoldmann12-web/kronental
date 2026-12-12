import React from 'react';
import {
  ArrowRight,
  Coins,
  Crosshair,
  Footprints,
  Heart,
  Shield,
  Sparkles,
  Star,
  Swords,
} from 'lucide-react';
import {
  FactionState,
  MapTile,
  ScreenMode,
  Unit,
  UnitKind,
} from '../types/game';
import {
  CITY_CONFIG,
  getLevelTier,
  getNextLevelTier,
  UNIT_CONFIG,
  UNIT_ORDER,
} from '../game/unitConfig';
import { getEffectiveUnitStats } from '../game/combatEngine';
import { MiniUnitBadge } from './UnitToken';

interface ActionBarProps {
  mode: ScreenMode;
  activeFaction: FactionState;
  tiles: Map<string, MapTile>;
  selectedUnit: Unit | null;
  selectedCityTile: MapTile | null;
  isSelectedCityOccupied: boolean;
  readyUnitsCount: number;
  disabled: boolean;
  onRecruit: (kind: UnitKind) => void;
  onRestUnit: () => void;
  onCycleReadyUnit: () => void;
  onEndTurn: () => void;
  /** Tutorial-Schritt „Zug beenden“: Knopf zeigen und hervorheben. */
  tutorialEndTurn?: boolean;
  /** Optional tutorial highlighting */
  tutorialRequiredRecruit?: UnitKind;
  tutorialSpotlightRecruit?: boolean;
}

export const ActionBar: React.FC<ActionBarProps> = ({
  mode,
  activeFaction,
  tiles,
  selectedUnit,
  selectedCityTile,
  isSelectedCityOccupied,
  readyUnitsCount,
  disabled,
  onRecruit,
  onRestUnit,
  onCycleReadyUnit,
  onEndTurn,
  tutorialEndTurn = false,
  tutorialRequiredRecruit,
  tutorialSpotlightRecruit = false,
}) => {
  const showCityRecruit =
    selectedCityTile?.city &&
    selectedCityTile.city.owner === activeFaction.id &&
    !isSelectedCityOccupied;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#D4C5AA] bg-[#FAF6EC]/96 px-3 py-2.5 shadow-[0_10px_26px_rgba(68,52,30,0.12)] backdrop-blur-sm sm:px-4">
      {/* LEFT / MAIN CONTEXT AREA */}
      <div className="min-w-0 flex-[1_1_18rem]">
        {showCityRecruit && selectedCityTile?.city ? (
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="mr-1 min-w-[130px]">
              <p className="text-[10.5px] font-bold tracking-wide text-[#8A611B] uppercase">
                Truppen ausheben · {selectedCityTile.city.name}
              </p>
              <p className="text-xs font-semibold text-[#5E503D]">
                {CITY_CONFIG[selectedCityTile.city.kind].shortBonus}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {UNIT_ORDER.map((kind) => {
                const cfg = UNIT_CONFIG[kind];
                const canAfford = activeFaction.gold >= cfg.cost;
                const tutorialLock =
                  tutorialRequiredRecruit !== undefined &&
                  tutorialRequiredRecruit !== kind;
                const isTutorialTarget =
                  tutorialSpotlightRecruit && tutorialRequiredRecruit === kind;
                const btnDisabled = disabled || !canAfford || tutorialLock;

                return (
                  <button
                    key={kind}
                    type="button"
                    disabled={btnDisabled}
                    onClick={() => !btnDisabled && onRecruit(kind)}
                    className={[
                      'relative flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-all duration-150',
                      isTutorialTarget
                        ? 'cursor-pointer border-[#D9961E] bg-[#FFF5D4] shadow-[0_0_0_3px_rgba(229,173,59,0.38)]'
                        : btnDisabled
                          ? 'cursor-not-allowed border-[#E2D8C6] bg-[#EFE9DC]/65 opacity-55'
                          : 'cursor-pointer border-[#D5C6AA] bg-[#F4EDE0] hover:-translate-y-0.5 hover:border-[#B98E38] hover:bg-[#FFFBF0] hover:shadow-sm',
                    ].join(' ')}
                  >
                    {isTutorialTarget && (
                      <span className="animate-gentle-bob absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#2B231B] px-2 py-0.5 text-[10px] font-bold text-[#FFE393] shadow">
                        Rekrutieren!
                      </span>
                    )}
                    <MiniUnitBadge kind={kind} owner={activeFaction.id} size={34} />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-xs font-bold text-[#2B231B]">
                          {cfg.name}
                        </span>
                        <span
                          className={[
                            'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums',
                            canAfford
                              ? 'bg-[#F2E0B0] text-[#7A510A]'
                              : 'bg-red-100 text-red-800',
                          ].join(' ')}
                        >
                          <Coins className="h-2.5 w-2.5" />
                          {cfg.cost}
                        </span>
                      </div>
                      <p className="text-[10.5px] font-medium text-[#6B5D4A]">
                        ATK {cfg.baseAtk} · DEF {cfg.baseDef} · {cfg.range > 1 ? `Fern ${cfg.range}` : `Bew ${cfg.move}`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : selectedUnit ? (
          (() => {
            const cfg = UNIT_CONFIG[selectedUnit.kind];
            const stats = getEffectiveUnitStats(selectedUnit, tiles);
            const currTier = getLevelTier(selectedUnit.level);
            const nextTier = getNextLevelTier(selectedUnit.level);
            const prevReq = currTier.xpRequired;
            const nextReq = nextTier ? nextTier.xpRequired : currTier.xpRequired;
            const xpPct = nextTier
              ? Math.min(100, Math.round(((selectedUnit.xp - prevReq) / (nextReq - prevReq)) * 100))
              : 100;
            const isOwnUnit = selectedUnit.owner === activeFaction.id;
            const canRest =
              mode !== 'tutorial' &&
              isOwnUnit &&
              !disabled &&
              !selectedUnit.hasMoved &&
              !selectedUnit.hasAttacked &&
              selectedUnit.hp < selectedUnit.maxHp;

            return (
              <div className="flex flex-wrap items-center gap-3">
                <MiniUnitBadge
                  kind={selectedUnit.kind}
                  owner={selectedUnit.owner ?? 0}
                  size={40}
                />

                <div className="min-w-[165px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-sm font-bold text-[#2B231B]">
                      {cfg.name}
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F6E2AC] px-2 py-0.5 text-[10.5px] font-extrabold text-[#7A4F08]">
                      <Star className="h-2.5 w-2.5 fill-[#C98816] text-[#C98816]" />
                      Stufe {selectedUnit.level} · {stats.levelTitle}
                    </span>
                  </div>

                  {/* Soldier XP Leveling Progress Bar */}
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#DFD3BC]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#C88818] to-[#F0BD43] transition-all duration-300"
                        style={{ width: `${xpPct}%` }}
                      />
                    </div>
                    <span className="text-[10.5px] font-bold text-[#6E5C42] tabular-nums">
                      {nextTier
                        ? `${selectedUnit.xp}/${nextTier.xpRequired} EP → St. ${nextTier.level}`
                        : `MAX (${selectedUnit.xp} EP)`}
                    </span>
                  </div>
                </div>

                {/* Live Combat Stats Chips */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#EFE6D4] px-2 py-1 text-[#2E6B4B] tabular-nums">
                    <Heart className="h-3 w-3" />
                    {selectedUnit.hp}/{selectedUnit.maxHp}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#EFE6D4] px-2 py-1 text-[#9E3221] tabular-nums">
                    <Swords className="h-3 w-3" />
                    ATK {stats.atk}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#EFE6D4] px-2 py-1 text-[#2458A8] tabular-nums">
                    <Shield className="h-3 w-3" />
                    DEF {stats.def}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#EFE6D4] px-2 py-1 text-[#5E503D] tabular-nums">
                    {stats.range > 1 ? (
                      <>
                        <Crosshair className="h-3 w-3" />
                        Fern {stats.range}
                      </>
                    ) : (
                      <>
                        <Footprints className="h-3 w-3" />
                        Bew {stats.move}
                      </>
                    )}
                  </span>
                </div>

                {/* Optional Field Rest/Heal Action */}
                {canRest && (
                  <button
                    type="button"
                    onClick={onRestUnit}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-700/30 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-100"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
                    Rasten (+2 LP)
                  </button>
                )}
              </div>
            );
          })()
        ) : (
          <div className="flex items-center gap-2.5 text-xs text-[#5E503D]">
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: activeFaction.color }}
            />
            <div>
              <p className="font-bold text-[#2B231B]">
                {activeFaction.controller === 'ai'
                  ? `${activeFaction.name} (KI) führt seinen Zug aus…`
                  : readyUnitsCount > 0
                    ? `${readyUnitsCount} ${readyUnitsCount === 1 ? 'Truppe ist' : 'Truppen sind'} einsatzbereit.`
                    : 'Alle Truppen haben gehandelt — rekrutiere in freien Städten oder beende den Zug.'}
              </p>
              <p className="text-[11px] text-[#756550]">
                Klicke eine eigene Truppe zum Bewegen & Angreifen — oder eine freie eigene Stadt zum Rekrutieren.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT: TURN CONTROLS */}
      {(mode === 'battle' || tutorialEndTurn) && (
        <div className="relative ml-auto flex items-center gap-2">
          {tutorialEndTurn && (
            <span className="animate-gentle-bob absolute -top-7 right-0 whitespace-nowrap rounded-full bg-[#2B231B] px-2 py-0.5 text-[10px] font-bold text-[#FFE393] shadow">
              Hier klicken!
            </span>
          )}
          {mode === 'battle' && readyUnitsCount > 0 && !disabled && (
            <button
              type="button"
              onClick={onCycleReadyUnit}
              className="cursor-pointer rounded-xl border border-[#D4C5AA] bg-[#F3ECE0] px-3 py-2 text-xs font-bold text-[#4B3F31] transition-colors hover:bg-[#EAE0CC]"
              title="Zur nächsten bereiten Einheit springen (Leertaste)"
            >
              Nächste Truppe ({readyUnitsCount})
            </button>
          )}

          <button
            type="button"
            disabled={disabled}
            onClick={onEndTurn}
            className={[
              'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold shadow-sm transition-all sm:text-sm',
              disabled
                ? 'cursor-not-allowed bg-[#D8CBB3] text-[#7E6F5A]'
                : 'cursor-pointer bg-[#2B231B] text-[#FFF8E8] hover:-translate-y-0.5 hover:bg-[#3E3226]',
              tutorialEndTurn ? 'shadow-[0_0_0_4px_rgba(229,173,59,0.55)]' : '',
            ].join(' ')}
          >
            Zug beenden
            <ArrowRight className="h-4 w-4 text-[#F6C84C]" />
          </button>
        </div>
      )}
    </div>
  );
};
