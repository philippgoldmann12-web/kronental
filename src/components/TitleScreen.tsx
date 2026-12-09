import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Bot,
  Dices,
  GraduationCap,
  Lock,
  Play,
  Swords,
  User,
  Users,
} from 'lucide-react';
import {
  AIDifficulty,
  ControllerType,
  FactionId,
  PlayerSlotConfig,
} from '../types/game';
import { axialToPixel, hexPolygonPoints } from '../game/hexMath';
import { FACTION_TEMPLATES, TERRAIN_CONFIG } from '../game/unitConfig';
import { generateRandomBattlefield } from '../game/mapGenerator';
import { ShareQRCode } from './QRCode';
import { QuizReferenceModal } from './QuizReferenceModal';
import { CityGlyph, TerrainDefs, TerrainGlyph, terrainFill, tileVariant } from './TerrainGlyph';

interface TitleScreenProps {
  playerSlots: PlayerSlotConfig[];
  mapSeed: number;
  mapSize: number;
  tutorialCompleted: boolean;
  onChangePlayerCount: (count: 2 | 3 | 4) => void;
  onToggleSlotController: (id: FactionId) => void;
  onChangeAIDifficulty: (id: FactionId, difficulty: AIDifficulty) => void;
  onChangeMapSize: (size: number) => void;
  onRerollMapSeed: () => void;
  onStartBattle: () => void;
  onStartTutorial: () => void;
  onOpenRules: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerSlots,
  mapSeed,
  mapSize,
  tutorialCompleted,
  onChangePlayerCount,
  onToggleSlotController,
  onChangeAIDifficulty,
  onChangeMapSize,
  onRerollMapSeed,
  onStartBattle,
  onStartTutorial,
  onOpenRules,
}) => {
  const preview = useMemo(
    () => generateRandomBattlefield(playerSlots, mapSeed, mapSize),
    [playerSlots, mapSeed, mapSize]
  );

  const hexSize = 20;
  const sortedTiles = useMemo(() => {
    return Array.from(preview.tiles.values()).sort((a, b) => {
      return axialToPixel(a.q, a.r, hexSize).y - axialToPixel(b.q, b.r, hexSize).y;
    });
  }, [preview.tiles]);

  const [solutionsOpen, setSolutionsOpen] = useState(false);
  const humanCount = playerSlots.filter((p) => p.controller === 'human').length;

  return (
    <div className="tabletop-bg flex min-h-screen w-full items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl rounded-[28px] border border-[#D4C5AA] bg-[#FAF6EC]/94 p-5 shadow-[0_24px_60px_rgba(68,52,30,0.16)] backdrop-blur-sm sm:p-8">
        <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-[1.08fr_1fr]">
          <div className="flex min-w-0 flex-col items-center text-center lg:items-start lg:text-left">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#DFC99B] bg-[#F7EBCF] px-3 py-1 text-[10px] font-bold tracking-wide text-[#7E5513] uppercase sm:text-[11px]">
              <Swords className="h-3.5 w-3.5 text-[#B83928]" />
              Rundenbasiertes Kriegs- & Eroberungsspiel
            </span>

            <h1 className="font-display mt-3 text-4xl font-extrabold tracking-tight text-[#2B231B] sm:text-5xl">
              Kronental
            </h1>

            <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#5C4E3D]">
              F&uuml;hre Krieger, Bogenschützen und Ritter &uuml;ber eine{' '}
              <strong>zufällig generierte Weltkarte</strong>. Erobere Städte f&uuml;r
              mächtige Armee-Boni, levele deine Soldaten zu Kriegshelden auf und
              kämpfe mit bis zu <strong>4 Spielern</strong> um die Herrschaft!
            </p>

            <div className="board-mat mt-4 flex w-full flex-col items-center rounded-2xl border border-[#DDD0B6] p-3">
              <div className="flex w-full items-center justify-between px-1 pb-1">
                <span className="text-[11px] font-bold text-[#6A5A45]">
                  Zufallskarte #{mapSeed % 10000} · {Array.from(preview.tiles.values()).filter((t) => t.city).length} Städte
                </span>
                <button
                  type="button"
                  onClick={onRerollMapSeed}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D4C4A6] bg-[#FAF6EC] px-2.5 py-1 text-[11px] font-bold text-[#4B3F31] shadow-2xs transition-colors hover:bg-[#EFE4CC]"
                >
                  <Dices className="h-3.5 w-3.5 text-[#B87C14]" />
                  Neue Karte würfeln
                </button>
              </div>

              <svg
                viewBox="-185 -160 370 326"
                className="h-52 w-full max-w-[330px] drop-shadow-[0_8px_16px_rgba(68,52,30,0.14)] sm:h-56"
                aria-label="Vorschau der zufällig generierten Karte"
              >
                <TerrainDefs />
                {sortedTiles.map((tile) => {
                  const { x, y } = axialToPixel(tile.q, tile.r, hexSize);
                  const tCfg = TERRAIN_CONFIG[tile.terrain];
                  const ownerFaction =
                    tile.city && tile.city.owner !== null
                      ? FACTION_TEMPLATES[tile.city.owner]
                      : null;

                  return (
                    <g key={`${tile.q},${tile.r}`}>
                      <polygon
                        points={hexPolygonPoints(x, y + 3, hexSize - 1)}
                        fill={tCfg.sideColor}
                        stroke={tCfg.borderColor}
                        strokeWidth="0.7"
                      />
                      <polygon
                        points={hexPolygonPoints(x, y, hexSize - 1)}
                        fill={terrainFill(tile.terrain, Boolean(tile.city))}
                        stroke={ownerFaction ? ownerFaction.color : tCfg.borderColor}
                        strokeWidth={ownerFaction ? '1.8' : '0.7'}
                      />
                      {!tile.city ? (
                        <TerrainGlyph terrain={tile.terrain} cx={x} cy={y} scale={0.42} variant={tileVariant(tile.q, tile.r)} />
                      ) : (
                        <CityGlyph
                          kind={tile.city.kind}
                          owner={tile.city.owner}
                          cx={x}
                          cy={y - 1}
                          scale={0.46}
                          hp={tile.city.hp}
                          maxHp={tile.city.maxHp}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
              <button
                type="button"
                onClick={onOpenRules}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8CBB3] bg-[#F4EDE0] px-3 py-1.5 text-xs font-semibold text-[#5C4E3D] transition-colors hover:bg-[#EAE0CC] hover:text-[#2B231B]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Kriegsregeln & Truppen-Übersicht
              </button>
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            <button
              type="button"
              onClick={onStartTutorial}
              className="group flex w-full cursor-pointer items-start gap-3.5 rounded-2xl border-2 border-[#D49724] bg-gradient-to-br from-[#FFFBF0] via-[#FFF6DC] to-[#FAEBBE] p-4 text-left shadow-[0_10px_24px_rgba(196,139,40,0.18)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(196,139,40,0.26)]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D49724] text-white shadow-sm transition-transform group-hover:scale-105">
                <GraduationCap className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold text-[#2B231B]">
                    Interaktives Kampf-Tutorial
                  </span>
                  <span className="rounded-full bg-[#2B231B] px-2 py-0.5 text-[10px] font-bold text-[#F9D672]">
                    {tutorialCompleted ? 'Abgeschlossen ✓' : '6 Schritte · Empfohlen'}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#5E4A22]">
                  Lerne Bewegung, Städte-Eroberung, Kampf-Vorschau, Soldaten-Aufleveln
                  & Fernkampf direkt auf dem Schlachtfeld!
                </p>
              </div>
            </button>

            <div className="rounded-2xl border border-[#D4C5AA] bg-[#F5EFE2] p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#8A611B]" />
                  <h2 className="font-display text-base font-bold text-[#2B231B]">
                    Schlacht konfigurieren
                  </h2>
                </div>

                <div className="inline-flex rounded-xl border border-[#D4C5AA] bg-[#EAE0CC] p-0.5">
                  {([2, 3, 4] as const).map((cnt) => {
                    const active = playerSlots.length === cnt;
                    return (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => onChangePlayerCount(cnt)}
                        className={[
                          'cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition-all',
                          active
                            ? 'bg-[#2B231B] text-[#FFF8E8] shadow-xs'
                            : 'text-[#5E503D] hover:text-[#2B231B]',
                        ].join(' ')}
                      >
                        {cnt} Spieler
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2 inline-flex max-w-full flex-wrap rounded-xl border border-[#D4C5AA] bg-[#EAE0CC] p-0.5">
                {([3, 4, 5, 6, 7] as const).map((sz) => {
                  const active = mapSize === sz;
                  const label = sz === 3 ? 'Klein' : sz === 4 ? 'Mittel' : sz === 5 ? 'Groß' : sz === 6 ? 'Riesig' : 'Episch';
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onChangeMapSize(sz)}
                      className={[
                        'cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition-all',
                        active
                          ? 'bg-[#2B231B] text-[#FFF8E8] shadow-xs'
                          : 'text-[#5E503D] hover:text-[#2B231B]',
                      ].join(' ')}
                    >
                      {label} ({sz})
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 space-y-2">
                {playerSlots.map((slot, index) => {
                  const tpl = FACTION_TEMPLATES[slot.id];
                  const isHuman: boolean = slot.controller === 'human';
                  const toggleLabel: ControllerType = isHuman ? 'human' : 'ai';

                  return (
                    <div
                      key={slot.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2D6BE] bg-[#FAF6EC] px-3 py-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-extrabold text-white shadow-xs"
                          style={{ backgroundColor: tpl.color }}
                        >
                          {index + 1}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-[#2B231B]">{tpl.name}</p>
                          <p className="text-[10.5px] font-medium text-[#7A6B56]">
                            Fraktion {tpl.shortName}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleSlotController(slot.id)}
                          className={[
                            'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors',
                            toggleLabel === 'human'
                              ? 'border-[#98B8E6] bg-[#EBF2FC] text-[#1B417A] hover:bg-[#DCE9FA]'
                              : 'border-[#D8CBB3] bg-[#EFE6D4] text-[#5E503D] hover:bg-[#E4D7BE]',
                          ].join(' ')}
                          title="Klicken zum Wechseln zwischen Mensch (Hotseat) und KI"
                        >
                          {toggleLabel === 'human' ? (
                            <>
                              <User className="h-3.5 w-3.5" />
                              Mensch
                            </>
                          ) : (
                            <>
                              <Bot className="h-3.5 w-3.5" />
                              KI-Gegner
                            </>
                          )}
                        </button>

                        {toggleLabel === 'ai' && (
                          <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#D4C5AA] bg-[#FAF6EC] p-0.5 text-xs">
                            <span className="font-bold text-[#6A5A45] uppercase">KI-Stufe:</span>
                            {(['leicht', 'normal', 'schwer'] as const).map((diff) => {
                              const active = slot.aiDifficulty === diff;
                              const label =
                                diff === 'leicht'
                                  ? 'Leicht'
                                  : diff === 'normal'
                                    ? 'Normal'
                                    : 'Schwer';
                              return (
                                <button
                                  key={diff}
                                  type="button"
                                  onClick={() => onChangeAIDifficulty(slot.id, diff)}
                                  className={[
                                    'cursor-pointer rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors',
                                    active
                                      ? 'bg-[#2B231B] text-[#FFF8E8] shadow-xs'
                                      : 'text-[#5E503D] hover:text-[#2B231B]',
                                  ].join(' ')}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-2.5 text-[11px] text-[#6E5F4B]">
                {humanCount >= 2
                  ? `Hotseat-Modus aktiv (${humanCount} menschliche Spieler kämpfen abwechselnd gegeneinander!).`
                  : humanCount === 1
                    ? `Du kämpfst gegen ${playerSlots.length - 1} KI-Reiche um alle Städte auf der Karte.`
                    : 'Reine KI-Schlacht (Zuschauermodus) — tippe auf einen Spieler, um selbst mitzukämpfen!'}
              </p>

              <button
                type="button"
                onClick={onStartBattle}
                className="mt-3.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2E6B4B] px-5 py-3 text-sm font-extrabold text-[#FFFDF7] shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#24573C]"
              >
                <Play className="h-4 w-4 fill-current" />
                Schlacht starten ({playerSlots.length} Reiche)
              </button>
              <button
                type="button"
                onClick={() => setSolutionsOpen(true)}
                className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D4C5AA] bg-[#F4EDE0] px-5 py-2.5 text-sm font-bold text-[#4B3F31] transition-colors hover:bg-[#EAE0CC]"
              >
                <Lock className="h-4 w-4 text-[#8A611B]" />
                Alle Fragen & Lösungen (Lehrkraft)
              </button>
              <div className="mt-4 flex flex-col items-center gap-2">
                <p className="text-xs font-bold text-[#7A6B56] uppercase">QR-Code zum Teilen</p>
                <ShareQRCode size={200} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <QuizReferenceModal open={solutionsOpen} onClose={() => setSolutionsOpen(false)} />
    </div>
  );
};
