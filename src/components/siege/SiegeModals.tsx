import React from 'react';
import { ArrowLeft, Castle, Coins, Dices, Heart, Home, Play, RotateCcw, Shield, Skull, Sparkles, Trophy, X } from 'lucide-react';
import { UNIT_CONFIG } from '../../game/unitConfig';
import type { AnyUnitKind, SiegeEnemyKind } from '../../types/game';
import {
  ARTIFACTS,
  ArtifactId,
  RARITY_STYLE,
  SIEGE_DIFFICULTIES,
  SIEGE_ENEMIES,
  SIEGE_RECRUITS,
  SIEGE_UPGRADES,
  SIEGE_UPGRADE_ORDER,
  SiegeDifficulty,
  WAVE_EVENTS,
} from '../../game/siege/siegeConfig';
import { SiegeBest, SiegeState, rerollCost } from '../../game/siege/siegeEngine';
import { MiniUnitBadge } from '../UnitToken';
import { ArtifactGlyph } from './SiegePanels';
import { BLANC, BLEU, Cockade, FrameCorner, Laurel, ROUGE, TricolorDivider } from '../RevolutionOrnaments';

const Tricolor: React.FC = () => (
  <div className="flex h-1.5 overflow-hidden rounded-t-3xl">
    <div className="flex-1 bg-[#1F3A7A]" />
    <div className="flex-1 bg-[#FBF7EC]" />
    <div className="flex-1 bg-[#B0262E]" />
  </div>
);

// ---------------------------------------------------------------------
// Artefakt wählen (nach jeder Welle)
// ---------------------------------------------------------------------
export const ArtifactChoiceModal: React.FC<{
  s: SiegeState;
  onChoose: (id: ArtifactId) => void;
  onReroll: () => void;
}> = ({ s, onChoose, onReroll }) => {
  const r = s.lastReward;
  const offer = s.offer ?? [];
  const cost = rerollCost(s);
  const bossWave = s.plan.boss !== null;
  return (
    <div className="fixed inset-0 z-60 flex items-start justify-center overflow-y-auto bg-[#1B140C]/75 p-3 backdrop-blur-[5px] sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Artefakt wählen">
      <div className="w-full max-w-4xl">
        <div className="text-center">
          <p className="font-fell-sc text-sm tracking-[0.25em] text-[#F6DC94]">Victoire !</p>
          <h2 className="font-fell text-4xl leading-tight text-[#FFF8E8] drop-shadow sm:text-5xl">Welle {s.wave} abgewehrt!</h2>
          {r && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-[#FFF4DC]">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#2E6B4B]/90 px-3 py-1">
                <Coins className="h-3.5 w-3.5" /> +{r.baseGold} Gold Kriegsbeute
              </span>
              {r.treasuryGold > 0 && <span className="rounded-full bg-[#8A611B]/90 px-3 py-1">+{r.treasuryGold} Schatzkammer</span>}
              {r.interest > 0 && <span className="rounded-full bg-[#8A611B]/90 px-3 py-1">+{r.interest} Zinsen</span>}
              {r.healed > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#246B43]/90 px-3 py-1">
                  <Heart className="h-3.5 w-3.5" /> Truppen +{r.healed} LP
                </span>
              )}
              {r.castleRepaired > 0 && <span className="rounded-full bg-[#1F3A7A]/90 px-3 py-1">Burg +{r.castleRepaired} LP</span>}
              {r.freeRecruit && <span className="rounded-full bg-[#B0262E]/90 px-3 py-1">+1 Sansculotte (Levée en masse)</span>}
            </div>
          )}
          <p className="mt-4 font-display text-lg font-bold text-[#FFE9B0]">
            {bossWave ? '★ Boss besiegt – wähle ein seltenes Artefakt!' : 'Wähle ein Artefakt'}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 [perspective:1200px] sm:grid-cols-3">
          {offer.map((id, i) => {
            const a = ARTIFACTS[id];
            const st = RARITY_STYLE[a.rarity];
            const owned = s.artifacts.filter((x) => x === id).length;
            return (
              <button
                key={`${id}-${i}-${s.rerolls}`}
                type="button"
                onClick={() => onChoose(id)}
                className="siege-card-in group relative flex cursor-pointer flex-col overflow-hidden rounded-3xl border-[3px] p-4 text-left shadow-2xl transition-transform duration-200 hover:-translate-y-1.5"
                style={{
                  borderColor: st.color,
                  background: `linear-gradient(180deg, ${st.bg} 0%, #FFFDF7 70%)`,
                  boxShadow: `0 18px 40px rgba(0,0,0,0.35), 0 0 0 4px ${st.glow}`,
                  animationDelay: `${i * 140}ms`,
                }}
              >
                {a.rarity === 'legendaer' && <span className="siege-shimmer pointer-events-none absolute inset-0" />}
                <span className="flex items-center justify-between">
                  <span className="rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase" style={{ background: st.color }}>
                    {st.label}
                  </span>
                  {owned > 0 && <span className="text-[10px] font-bold text-[#7A6B56]">schon {owned}× im Besitz</span>}
                </span>
                <span
                  className="mx-auto mt-3 flex h-20 w-20 items-center justify-center rounded-full border-[3px] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6"
                  style={{ borderColor: st.color, color: st.color, background: '#FFFFFF', boxShadow: `inset 0 0 0 5px ${st.bg}` }}
                >
                  <ArtifactGlyph id={id} size={38} />
                </span>
                <span className="mt-3 text-center font-display text-lg leading-tight font-bold text-[#2B231B]">{a.name}</span>
                <span className="mt-1.5 text-center text-sm leading-snug font-semibold text-[#2B231B]">{a.effect}</span>
                <span className="mt-3 border-t border-[#E5D9C2] pt-2 text-[11.5px] leading-snug text-[#6A5A45] italic">📜 {a.history}</span>
                <span
                  className="mt-3 rounded-xl py-2 text-center text-sm font-extrabold text-white transition-colors"
                  style={{ background: st.color }}
                >
                  Nehmen
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onReroll}
            disabled={s.gold < cost}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#F6DC94]/60 bg-[#2B231B]/80 px-4 py-2 text-sm font-bold text-[#FFF4DC] transition-colors hover:bg-[#3E3226] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Dices className="h-4 w-4 text-[#F6C84C]" /> Neu würfeln ({cost} Gold)
          </button>
          <span className="text-xs font-bold text-[#F6DC94]">Dein Gold: {s.gold}</span>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------
// Niederlage
// ---------------------------------------------------------------------
export const GameOverModal: React.FC<{
  s: SiegeState;
  isNewRecord: boolean;
  best: SiegeBest;
  onRestart: () => void;
  onMenu: () => void;
}> = ({ s, isNewRecord, best, onRestart, onMenu }) => {
  const st = s.stats;
  const b = best[s.difficulty];
  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-[#1B140C]/75 p-4 backdrop-blur-[5px]" role="dialog" aria-modal="true" aria-label="Die Burg ist gefallen">
      <div className="max-h-[calc(100svh-2rem)] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#D4C3A3] bg-[#FAF6EC] shadow-2xl">
        <Tricolor />
        <div className="p-5 text-center sm:p-7">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#2B231B] text-[#F6C84C]">
            <Skull className="h-7 w-7" />
          </span>
          <h2 className="mt-2 font-fell text-3xl text-[#2B1D12]">Die Burg ist gefallen</h2>
          <p className="mt-1 text-sm text-[#5C4E3D]">
            Deine Verteidigung hielt <strong>{st.wavesCleared} {st.wavesCleared === 1 ? 'Welle' : 'Wellen'}</strong> stand
            ({SIEGE_DIFFICULTIES[s.difficulty].title}).
          </p>
          {isNewRecord && st.wavesCleared > 0 && (
            <p className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#C88A12] to-[#F6C84C] px-4 py-1.5 text-sm font-extrabold text-[#2B1B04] shadow">
              <Trophy className="h-4 w-4" /> Neuer Rekord!
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2 text-left sm:grid-cols-3">
            {[
              ['Gegner besiegt', st.kills],
              ['Bosse besiegt', st.bossesSlain],
              ['Gold verdient', st.goldEarned],
              ['Höchste Stufe', st.maxLevel],
              ['Artefakte', s.artifacts.length],
              ['Kriegsrat richtig', `${st.quizRight}/${st.quizAsked}`],
            ].map(([label, v]) => (
              <div key={label as string} className="rounded-xl border border-[#E2D6BE] bg-white/70 px-3 py-2">
                <p className="text-[10px] font-bold tracking-wide text-[#7A6B56] uppercase">{label}</p>
                <p className="font-display text-xl font-bold text-[#2B231B] tabular-nums">{v}</p>
              </div>
            ))}
          </div>
          {b && (
            <p className="mt-3 text-xs text-[#6A5A45]">
              Rekord ({SIEGE_DIFFICULTIES[s.difficulty].title}): {b.wave} Wellen · {b.kills} Gegner · {b.date}
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={onRestart} className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#B0262E] px-5 py-2.5 text-sm font-extrabold text-white shadow hover:bg-[#9A1F27]">
              <RotateCcw className="h-4 w-4" /> Neue Verteidigung
            </button>
            <button type="button" onClick={onMenu} className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8CBB3] bg-[#F4EDE0] px-5 py-2.5 text-sm font-bold text-[#4B3F31] hover:bg-[#EAE0CC]">
              <Home className="h-4 w-4" /> Hauptmenü
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------
// Anleitung
// ---------------------------------------------------------------------
const ENEMY_LIST: SiegeEnemyKind[] = ['fuesilier', 'jaeger', 'ulan', 'mineur', 'tambour', 'kuerassier', 'haubitze', 'wundarzt', 'emigrant', 'trosswagen', 'belagerungsturm', 'herzog', 'riesenmoerser', 'suworow'];
const SPECIAL_TROOPS: AnyUnitKind[] = ['nationalgarde', 'pionier', 'feldscher', 'husar', 'ballon', 'moerser'];

export const SiegeHelpModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-[#231B12]/65 p-3 backdrop-blur-[4px]" role="dialog" aria-modal="true" aria-label="Anleitung Burgverteidigung" onClick={onClose}>
      <div className="max-h-[calc(100svh-1.5rem)] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#D4C3A3] bg-[#FAF6EC] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <Tricolor />
        <div className="p-5 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-fell-sc text-xs tracking-[0.2em] text-[#7A2A22]">La patrie en danger</p>
              <h2 className="font-fell text-3xl text-[#2B1D12]">Burgverteidigung – so geht’s</h2>
            </div>
            <button type="button" onClick={onClose} className="cursor-pointer rounded-lg p-1.5 text-[#7A6B56] hover:bg-[#EFE6D4]" aria-label="Schließen">
              <X className="h-5 w-5" />
            </button>
          </div>

          <ol className="mt-3 space-y-2 text-sm leading-relaxed text-[#3E3226]">
            <li><strong>1. Vorbereiten:</strong> Zwischen den Wellen baust du die Burg aus, wirbst Truppen an und stellst sie auf (Truppe anklicken, dann ein Feld bis 3 Felder um die Burg). Pioniere bauen Schanzen, die Gegner aufhalten.</li>
            <li><strong>2. Verteidigen:</strong> Jede Truppe darf pro Zug ziehen und angreifen – wie in der Schlacht. Am Ende deines Zuges schießen die Wachtürme der Burg automatisch.</li>
            <li><strong>3. Gegner:</strong> Rote Felder am Rand zeigen, wo die nächsten Feinde auftauchen. Sie marschieren zur Burg. Fällt die Burg auf 0 LP, ist das Spiel vorbei.</li>
            <li><strong>4. Belohnung:</strong> Nach jeder Welle gibt es Gold und du wählst eines von drei <strong>Artefakten</strong> mit starken Fähigkeiten. Alle 5 Wellen kommt ein Boss.</li>
            <li><strong>5. Kriegsrat:</strong> Einmal pro Pause eine Geschichtsfrage – richtig beantwortet gibt es +8 Gold.</li>
          </ol>
          <p className="mt-2 rounded-xl bg-[#FFF4D6] px-3 py-2 text-xs text-[#6A4A12]">
            Tipp: Die Wellen werden immer stärker – wie weit kommst du? Dein Spielstand wird nach jeder Welle gespeichert.
          </p>

          <h3 className="mt-5 font-display text-lg font-bold text-[#2B231B]">Burg-Ausbauten</h3>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {SIEGE_UPGRADE_ORDER.map((id) => (
              <p key={id} className="rounded-xl border border-[#E2D6BE] bg-white/70 px-3 py-1.5 text-xs text-[#4B3F31]">
                <strong>{SIEGE_UPGRADES[id].name}:</strong> {SIEGE_UPGRADES[id].effect(1)} (Stufe 1)
              </p>
            ))}
          </div>

          <h3 className="mt-5 font-display text-lg font-bold text-[#2B231B]">Spezialtruppen der Burg</h3>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {SPECIAL_TROOPS.map((k) => (
              <div key={k} className="flex gap-2 rounded-xl border border-[#E2D6BE] bg-white/70 p-2">
                <MiniUnitBadge kind={k} owner={0} size={36} />
                <div className="text-xs leading-snug text-[#4B3F31]">
                  <p className="font-bold text-[#2B231B]">
                    {UNIT_CONFIG[k].name} · {UNIT_CONFIG[k].cost} Gold
                    {(SIEGE_RECRUITS.find((r) => r.kind === k)?.tier ?? 0) > 0 && (
                      <span className="font-medium text-[#7A6B56]"> · ab Kaserne {SIEGE_RECRUITS.find((r) => r.kind === k)?.tier}</span>
                    )}
                  </p>
                  <p>{UNIT_CONFIG[k].description}</p>
                </div>
              </div>
            ))}
          </div>

          <h3 className="mt-5 font-display text-lg font-bold text-[#2B231B]">Die Koalition greift an</h3>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {ENEMY_LIST.map((k) => (
              <div key={k} className="flex gap-2 rounded-xl border border-[#E2D6BE] bg-white/70 p-2">
                <MiniUnitBadge kind={k} owner={1} size={36} />
                <div className="text-xs leading-snug text-[#4B3F31]">
                  <p className="font-bold text-[#2B231B]">
                    {UNIT_CONFIG[k].name}
                    <span className="font-medium text-[#7A6B56]">
                      {SIEGE_ENEMIES[k].boss ? ' · Boss' : k === 'trosswagen' ? ' · Ereignis' : ` · ab Welle ${SIEGE_ENEMIES[k].minWave}`}
                    </span>
                  </p>
                  <p>{UNIT_CONFIG[k].description}</p>
                  {UNIT_CONFIG[k].history && <p className="mt-0.5 text-[#7A6B56] italic">{UNIT_CONFIG[k].history}</p>}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-[#6A5A45]">
            Elite-Gegner tragen ein Abzeichen: <strong>Gepanzert</strong> (+3 Abwehr), <strong>Rasend</strong> (+3 Angriff), <strong>Flink</strong> (+1 Zug),{' '}
            <strong>Zäh</strong> (+50 % LP) oder <strong>Regeneration</strong> (heilt jede Runde).
          </p>

          <h3 className="mt-5 font-display text-lg font-bold text-[#2B231B]">Ereignisse</h3>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {Object.entries(WAVE_EVENTS).map(([id, e]) => (
              <p key={id} className="rounded-xl border border-[#E2D6BE] bg-white/70 px-3 py-1.5 text-xs text-[#4B3F31]">
                <strong className={e.good ? 'text-[#2E6B4B]' : 'text-[#5B3E8C]'}>{e.name}:</strong> {e.text}
              </p>
            ))}
          </div>

          <h3 className="mt-5 font-display text-lg font-bold text-[#2B231B]">Artefakte ({Object.values(ARTIFACTS).filter((a) => !a.instant).length})</h3>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {(Object.values(ARTIFACTS) as (typeof ARTIFACTS)[ArtifactId][])
              .filter((a) => !a.instant)
              .map((a) => (
                <div key={a.id} className="flex gap-2 rounded-xl border bg-white/70 p-2" style={{ borderColor: RARITY_STYLE[a.rarity].color + '66' }}>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: RARITY_STYLE[a.rarity].bg, color: RARITY_STYLE[a.rarity].color }}>
                    <ArtifactGlyph id={a.id} size={18} />
                  </span>
                  <p className="text-xs leading-snug text-[#4B3F31]">
                    <strong className="text-[#2B231B]">{a.name}</strong>{' '}
                    <span style={{ color: RARITY_STYLE[a.rarity].color }} className="font-bold">
                      ({RARITY_STYLE[a.rarity].label})
                    </span>
                    : {a.effect}
                  </p>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------
// Startbildschirm des Modus
// ---------------------------------------------------------------------
export const SiegeIntro: React.FC<{
  best: SiegeBest;
  savedWave: number | null;
  savedDifficulty: SiegeDifficulty | null;
  onStart: (d: SiegeDifficulty) => void;
  onContinue: () => void;
  onHelp: () => void;
  onBack: () => void;
}> = ({ best, savedWave, savedDifficulty, onStart, onContinue, onHelp, onBack }) => {
  const [difficulty, setDifficulty] = React.useState<SiegeDifficulty>('normal');
  return (
    <div className="revolution-bg flex min-h-screen w-full items-center justify-center px-4 py-4 sm:p-8">
      <div className="parchment-card relative w-full max-w-3xl overflow-hidden rounded-[28px] px-5 pt-8 pb-6 sm:px-9 sm:pt-10">
        <div className="absolute inset-x-0 top-0 flex h-2" aria-hidden="true">
          <span className="flex-1" style={{ backgroundColor: BLEU }} />
          <span className="flex-1" style={{ backgroundColor: BLANC }} />
          <span className="flex-1" style={{ backgroundColor: ROUGE }} />
        </div>
        <FrameCorner className="pointer-events-none absolute top-4 left-3 h-8 w-8" />
        <FrameCorner className="pointer-events-none absolute top-4 right-3 h-8 w-8" style={{ transform: 'scaleX(-1)' }} />

        <button type="button" onClick={onBack} className="absolute top-4 left-12 inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[#5C4E3D] hover:bg-[#EFE4CC]">
          <ArrowLeft className="h-3.5 w-3.5" /> Menü
        </button>

        <header className="flex flex-col items-center text-center">
          <Cockade size={48} />
          <p className="font-fell-sc mt-1 text-[13px] tracking-[0.2em]" style={{ color: BLEU }}>
            La patrie en danger !
          </p>
          <div className="mt-1 flex items-center justify-center gap-2">
            <Laurel className="h-11 w-10 shrink-0" />
            <h1 className="font-fell text-4xl leading-none text-[#2B1D12] sm:text-6xl">Burgverteidigung</h1>
            <Laurel flip className="h-11 w-10 shrink-0" />
          </div>
          <TricolorDivider className="mt-3 max-w-sm" />
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#5C4E3D]">
            1792: Die Armeen der Koalition marschieren gegen Frankreich. Verteidige deine Burg gegen{' '}
            <strong>endlose Angriffswellen</strong>! Baue Mauern und Türme, wirb besondere Truppen an und sammle nach jeder Welle ein{' '}
            <strong>mächtiges Artefakt</strong> aus der Revolutionszeit.
          </p>
        </header>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {(Object.keys(SIEGE_DIFFICULTIES) as SiegeDifficulty[]).map((d) => {
            const cfg = SIEGE_DIFFICULTIES[d];
            const active = d === difficulty;
            const rec = best[d];
            return (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={[
                  'flex cursor-pointer flex-col rounded-2xl border-2 p-3 text-left transition-all',
                  active ? 'border-[#1F3A7A] bg-[#EBF2FC] shadow-[0_8px_20px_rgba(31,58,122,0.18)]' : 'border-[#D8CBB3] bg-[#FBF6EA] hover:border-[#9DB2D6]',
                ].join(' ')}
              >
                <span className="flex items-center justify-between">
                  <span className="font-display text-base font-bold text-[#2B231B]">{cfg.label}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${d === 'schwer' ? 'bg-[#B0262E] text-white' : d === 'leicht' ? 'bg-[#2E6B4B] text-white' : 'bg-[#1F3A7A] text-white'}`}>
                    {cfg.title}
                  </span>
                </span>
                <span className="mt-1 text-xs leading-snug text-[#5C4E3D]">{cfg.description}</span>
                <span className="mt-2 flex items-center gap-2 text-[11px] font-bold text-[#6A5A45]">
                  <Castle className="h-3.5 w-3.5" /> {cfg.castleHp} LP
                  <Coins className="h-3.5 w-3.5" /> {cfg.startGold} Gold
                </span>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#8A611B]">
                  <Trophy className="h-3.5 w-3.5" /> {rec ? `Rekord: ${rec.wave} Wellen` : 'Noch kein Rekord'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-col items-stretch gap-2 sm:flex-row sm:justify-center">
          {savedWave !== null && savedDifficulty && (
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#1F3A7A] bg-[#EBF2FC] px-5 py-3 text-sm font-extrabold text-[#1F3A7A] hover:bg-[#DCE9FA]"
            >
              <Play className="h-4 w-4 fill-current" /> Weiterspielen (Welle {savedWave}, {SIEGE_DIFFICULTIES[savedDifficulty].title})
            </button>
          )}
          <button
            type="button"
            onClick={() => onStart(difficulty)}
            className="inline-flex cursor-pointer flex-col items-center justify-center rounded-xl border border-[#7A161C] bg-gradient-to-b from-[#C7363E] to-[#9A1F27] px-6 py-2.5 text-[#FFF8E8] shadow-[0_6px_16px_rgba(122,22,28,0.35)] ring-2 ring-[#B8892E]/50 ring-offset-2 ring-offset-[#FBF6EA] transition-all hover:-translate-y-0.5"
          >
            <span className="flex items-center gap-2 text-base font-extrabold">
              <Shield className="h-4 w-4" /> Verteidigung beginnen
            </span>
            <span className="font-fell text-xs text-[#F6DC94] italic">« Aux armes, citoyens ! »</span>
          </button>
          <button type="button" onClick={onHelp} className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#D8CBB3] bg-[#F4EDE0] px-4 py-3 text-sm font-bold text-[#4B3F31] hover:bg-[#EAE0CC]">
            <Sparkles className="h-4 w-4 text-[#B87C14]" /> Anleitung
          </button>
        </div>
        {savedWave !== null && (
          <p className="mt-2 text-center text-[11px] text-[#7A6B56]">Ein neues Spiel überschreibt den gespeicherten Spielstand.</p>
        )}
      </div>
    </div>
  );
};
