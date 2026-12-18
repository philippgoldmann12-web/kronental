import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Bot,
  Castle,
  Dices,
  GraduationCap,
  Lock,
  Play,
  User,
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
import { AI_DIFFICULTIES, AI_PROFILES } from '../game/aiEngine';
import {
  BLANC,
  BLEU,
  Cockade,
  FrameCorner,
  Laurel,
  PhrygianCap,
  ROUGE,
  TricolorDivider,
} from './RevolutionOrnaments';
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
  onStartSiege: () => void;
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
  onStartSiege,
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
    <div className="revolution-bg flex min-h-screen w-full items-center justify-center px-5 py-4 sm:p-8">
      <div className="parchment-card relative w-full max-w-5xl overflow-hidden rounded-[28px] px-5 pt-8 pb-6 sm:px-9 sm:pt-10 sm:pb-9">
        {/* Trikolore-Band oben */}
        <div className="absolute inset-x-0 top-0 flex h-2" aria-hidden="true">
          <span className="flex-1" style={{ backgroundColor: BLEU }} />
          <span className="flex-1" style={{ backgroundColor: BLANC }} />
          <span className="flex-1" style={{ backgroundColor: ROUGE }} />
        </div>
        {/* Goldene Rahmenecken */}
        <FrameCorner className="pointer-events-none absolute top-4 left-3 h-8 w-8 sm:h-10 sm:w-10" />
        <FrameCorner className="pointer-events-none absolute top-4 right-3 h-8 w-8 sm:h-10 sm:w-10" style={{ transform: 'scaleX(-1)' }} />
        <FrameCorner className="pointer-events-none absolute bottom-3 left-3 h-8 w-8 sm:h-10 sm:w-10" style={{ transform: 'scaleY(-1)' }} />
        <FrameCorner className="pointer-events-none absolute right-3 bottom-3 h-8 w-8 sm:h-10 sm:w-10" style={{ transform: 'scale(-1, -1)' }} />

        {/* Titel */}
        <header className="flex flex-col items-center text-center">
          <Cockade size={56} className="drop-shadow-[0_4px_6px_rgba(60,40,20,0.25)]" />
          <p className="font-fell-sc mt-1 text-[13px] tracking-[0.2em] sm:text-[15px]" style={{ color: BLEU }}>
            Liberté · Égalité · Fraternité
          </p>
          <div className="mt-1 flex items-center justify-center gap-1 sm:gap-3">
            <Laurel className="h-12 w-11 shrink-0 sm:h-16 sm:w-14" />
            <h1 className="font-fell text-[3.2rem] leading-none text-[#2B1D12] sm:text-7xl">Kronental</h1>
            <Laurel flip className="h-12 w-11 shrink-0 sm:h-16 sm:w-14" />
          </div>
          <p className="font-fell mt-2 text-base text-[#7A2A22] italic sm:text-xl">
            Ein Strategiespiel zur Französischen Revolution
          </p>
          <TricolorDivider className="mt-3 max-w-md" />
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5C4E3D]">
            F&uuml;hre Krieger, Bogenschützen und Musketiere &uuml;ber eine{' '}
            <strong>zufällig generierte Karte</strong>. Erobere Städte f&uuml;r
            mächtige Boni, beantworte Fragen zur Revolution, bef&ouml;rdere deine Soldaten
            und kämpfe mit bis zu <strong>4 Spielern</strong> um die Herrschaft!
          </p>
        </header>

        <div className="mt-6 grid grid-cols-1 items-start gap-7 lg:grid-cols-[1.08fr_1fr] lg:grid-rows-[auto_1fr]">
          <div className="flex min-w-0 flex-col items-center text-center lg:items-stretch lg:text-left">
            <div className="map-frame flex w-full flex-col items-center rounded-2xl p-3.5">
              <div className="flex w-full items-center justify-between px-1 pb-1">
                <span className="font-fell text-sm text-[#5A4632]">
                  Carte du Champ de Bataille · Nr. {mapSeed % 10000} · {Array.from(preview.tiles.values()).filter((t) => t.city).length} Städte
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

          <div className="min-w-0 space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <button
              type="button"
              onClick={onStartTutorial}
              className="group flex w-full cursor-pointer items-start gap-3.5 rounded-2xl border-2 border-[#1F3A7A]/60 bg-gradient-to-br from-[#FDFBF5] via-[#F3F1EA] to-[#E3E8F3] p-4 text-left shadow-[0_10px_24px_rgba(31,58,122,0.14)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1F3A7A] hover:shadow-[0_14px_28px_rgba(31,58,122,0.22)]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1F3A7A] text-[#F6DC94] shadow-sm ring-1 ring-[#B8892E]/60 transition-transform group-hover:scale-105">
                <GraduationCap className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold text-[#2B231B]">
                    Interaktives Kampf-Tutorial
                  </span>
                  <span className="rounded-full bg-[#B0262E] px-2 py-0.5 text-[10px] font-bold text-[#FFF4DC]">
                    {tutorialCompleted ? 'Abgeschlossen ✓' : '9 Schritte · Empfohlen'}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#3E4A63]">
                  Lerne Bewegung, Städte-Eroberung, Kampf-Vorschau, Soldaten-Aufleveln
                  & Fernkampf direkt auf dem Schlachtfeld!
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onStartSiege}
              className="group relative flex w-full cursor-pointer items-start gap-3.5 overflow-hidden rounded-2xl border-2 border-[#7F2316]/70 bg-gradient-to-br from-[#FFF8EC] via-[#F8E9D6] to-[#F2D6C8] p-4 text-left shadow-[0_10px_24px_rgba(127,35,22,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7F2316] hover:shadow-[0_14px_28px_rgba(127,35,22,0.26)]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#B0262E] to-[#7F2316] text-[#F6DC94] shadow-sm ring-1 ring-[#B8892E]/60 transition-transform group-hover:scale-105">
                <Castle className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold text-[#2B231B]">Burgverteidigung</span>
                  <span className="rounded-full bg-[#1F3A7A] px-2 py-0.5 text-[10px] font-bold text-[#FFF4DC]">Neuer Modus · Endlos</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#5C3A2E]">
                  Halte deine Burg gegen immer stärkere Angriffswellen der Koalition! Baue Mauern & Türme aus,
                  wirb Spezialtruppen an und wähle nach jeder Welle ein mächtiges Artefakt.
                </p>
              </div>
            </button>

            <div className="rounded-2xl border border-[#CDB88E] bg-[#FBF6EA]/80 p-4 shadow-[inset_0_0_0_3px_rgba(251,247,236,0.9),inset_0_0_0_4px_rgba(184,137,46,0.35)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PhrygianCap className="h-7 w-8 shrink-0" />
                  <div>
                    <h2 className="font-fell text-xl leading-tight text-[#2B1D12]">Schlacht konfigurieren</h2>
                    <p className="font-fell-sc text-[11px] tracking-[0.15em] text-[#7A2A22]">Ordre de bataille</p>
                  </div>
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
                            ? 'bg-[#1F3A7A] text-[#FFF8E8] shadow-xs'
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
                          ? 'bg-[#1F3A7A] text-[#FFF8E8] shadow-xs'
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
                          <div className="inline-flex max-w-full flex-wrap items-center gap-0.5 rounded-lg border border-[#D4C5AA] bg-[#FAF6EC] p-0.5 text-xs">
                            <span className="px-1 font-bold text-[#6A5A45] uppercase">KI-Stufe:</span>
                            {AI_DIFFICULTIES.map((diff) => {
                              const active = (slot.aiDifficulty ?? 'normal') === diff;
                              return (
                                <button
                                  key={diff}
                                  type="button"
                                  onClick={() => onChangeAIDifficulty(slot.id, diff)}
                                  title={AI_PROFILES[diff].description}
                                  className={[
                                    'cursor-pointer rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors',
                                    active
                                      ? diff === 'napoleon'
                                        ? 'bg-[#B0262E] text-[#FFF8E8] shadow-xs'
                                        : 'bg-[#1F3A7A] text-[#FFF8E8] shadow-xs'
                                      : 'text-[#5E503D] hover:text-[#2B231B]',
                                  ].join(' ')}
                                >
                                  {AI_PROFILES[diff].label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      {toggleLabel === 'ai' && (
                        <p className="w-full text-[10.5px] leading-snug text-[#7A6B56]">
                          {AI_PROFILES[slot.aiDifficulty ?? 'normal'].description}
                        </p>
                      )}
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
                className="mt-3.5 flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-[#7A161C] bg-gradient-to-b from-[#C7363E] to-[#9A1F27] px-5 py-2.5 text-[#FFF8E8] shadow-[0_6px_16px_rgba(122,22,28,0.35),inset_0_1px_0_rgba(255,255,255,0.25)] ring-2 ring-[#B8892E]/50 ring-offset-2 ring-offset-[#FBF6EA] transition-all hover:-translate-y-0.5 hover:from-[#D13E46] hover:to-[#A8232E]"
              >
                <span className="flex items-center gap-2 text-base font-extrabold">
                  <Play className="h-4 w-4 fill-current" />
                  Schlacht starten ({playerSlots.length} Reiche)
                </span>
                <span className="font-fell text-xs text-[#F6DC94] italic">« Aux armes, citoyens ! »</span>
              </button>
              <button
                type="button"
                onClick={() => setSolutionsOpen(true)}
                className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#CDB88E] bg-[#F6EEDC] px-5 py-2.5 text-sm font-bold text-[#4B3F31] transition-colors hover:bg-[#EFE3C8]"
              >
                <Lock className="h-4 w-4 text-[#8A611B]" />
                Alle Fragen & Lösungen (Lehrkraft)
              </button>
            </div>
          </div>
          <div className="map-frame flex min-w-0 flex-col items-center gap-2 rounded-2xl px-4 pt-4 pb-5 lg:col-start-1 lg:row-start-2">
            <p className="font-fell-sc text-sm tracking-[0.15em] text-[#5A4632]">QR-Code zum Teilen</p>
            <TricolorDivider className="mb-1 max-w-[260px]" />
            <ShareQRCode size={200} />
          </div>
        </div>
        <p className="font-fell mt-6 text-center text-sm text-[#7A6B56] italic">
          Paris · 14 juillet 1789 — Sturm auf die Bastille
        </p>
      </div>
      <QuizReferenceModal open={solutionsOpen} onClose={() => setSolutionsOpen(false)} />
    </div>
  );
};
