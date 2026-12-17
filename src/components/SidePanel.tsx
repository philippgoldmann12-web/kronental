import React from 'react';
import {
  Bot,
  Castle,
  Coins,
  Crown,
  ScrollText,
  Shield,
  Skull,
  Star,
  Swords,
  User,
} from 'lucide-react';
import {
  BattleLogEntry,
  FactionId,
  FactionState,
  HistoryAnswer,
  MapTile,
  ScreenMode,
  TutorialStep,
  Unit,
} from '../types/game';
import { getEmpireBonuses } from '../game/combatEngine';
import { FACTION_TEMPLATES } from '../game/unitConfig';
import { HISTORY_QUESTIONS } from '../game/mapGenerator';
import { HISTORY_QUIZ_QUESTIONS } from '../game/historyQuestions';
import { TutorialCoach } from './TutorialCoach';
import { getAIProfile } from '../game/aiEngine';

interface SidePanelProps {
  mode: ScreenMode;
  factions: FactionState[];
  activeFactionId: FactionId;
  tiles: Map<string, MapTile>;
  units: Unit[];
  battleLog: BattleLogEntry[];
  historyAnswers: HistoryAnswer[];
  // Tutorial props
  tutorialStepIndex?: number;
  tutorialStep?: TutorialStep;
  tutorialNudge?: string | null;
  onStartQuickDuel: () => void;
  onStartFourPlayerWar: () => void;
  onBackToSetup: () => void;
  onRestartTutorial: () => void;
  onSkipTutorial: () => void;
}

export const SidePanel: React.FC<SidePanelProps> = ({
  mode,
  factions,
  activeFactionId,
  tiles,
  units,
  battleLog,
  historyAnswers,
  tutorialStepIndex = 0,
  tutorialStep,
  tutorialNudge = null,
  onStartQuickDuel,
  onStartFourPlayerWar,
  onBackToSetup,
  onRestartTutorial,
  onSkipTutorial,
}) => {
  const activeBonuses = getEmpireBonuses(tiles, activeFactionId);
  const activeFaction = factions.find((f) => f.id === activeFactionId) ?? factions[0];

  return (
    <aside className="flex w-full shrink-0 flex-col gap-3 lg:w-[310px]">
      {/* Tutorial Coach Card */}
      {mode === 'tutorial' && tutorialStep && (
        <TutorialCoach
          stepIndex={tutorialStepIndex}
          step={tutorialStep}
          nudgeMessage={tutorialNudge}
          onStartQuickDuel={onStartQuickDuel}
          onStartFourPlayerWar={onStartFourPlayerWar}
          onBackToSetup={onBackToSetup}
          onRestartTutorial={onRestartTutorial}
          onSkipTutorial={onSkipTutorial}
        />
      )}

      {/* Active Empire City Bonuses */}
      <div className="rounded-2xl border border-[#D4C5AA] bg-[#FAF6EC]/95 p-3.5 shadow-[0_8px_20px_rgba(68,52,30,0.08)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Castle className="h-4 w-4 text-[#B97E18]" />
            <h3 className="font-display text-sm font-bold text-[#2B231B]">
              Städte-Boni ({activeFaction.shortName})
            </h3>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE3C8] px-2 py-0.5 text-[11px] font-bold text-[#7A5212] tabular-nums">
            <Coins className="h-3 w-3 text-[#C58A20]" />+{activeBonuses.goldPerTurn}/R
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
          <div
            className={[
              'rounded-xl border px-2 py-1.5',
              activeBonuses.bonusAtk > 0
                ? 'border-red-700/30 bg-red-50/90 text-red-950'
                : 'border-[#E5D9C2] bg-[#F4EDE0] text-[#7D6E59]',
            ].join(' ')}
          >
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase">
              <Swords className="h-3 w-3" />
              ATK
            </div>
            <p className="font-display text-sm font-extrabold tabular-nums">
              +{activeBonuses.bonusAtk}
            </p>
          </div>

          <div
            className={[
              'rounded-xl border px-2 py-1.5',
              activeBonuses.bonusDef > 0
                ? 'border-sky-700/30 bg-sky-50/90 text-sky-950'
                : 'border-[#E5D9C2] bg-[#F4EDE0] text-[#7D6E59]',
            ].join(' ')}
          >
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase">
              <Shield className="h-3 w-3" />
              DEF
            </div>
            <p className="font-display text-sm font-extrabold tabular-nums">
              +{activeBonuses.bonusDef}
            </p>
          </div>

          <div
            className={[
              'rounded-xl border px-2 py-1.5',
              activeBonuses.bonusCombatXp > 0
                ? 'border-purple-700/30 bg-purple-50/90 text-purple-950'
                : 'border-[#E5D9C2] bg-[#F4EDE0] text-[#7D6E59]',
            ].join(' ')}
          >
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase">
              <Star className="h-3 w-3" />
              EP
            </div>
            <p className="font-display text-sm font-extrabold tabular-nums">
              +{activeBonuses.bonusCombatXp}
            </p>
          </div>
        </div>

        <p className="mt-2 text-[11px] leading-snug text-[#6D5E4A]">
          Erobere <strong>Schmieden</strong> (+ATK), <strong>Festungen</strong> (+DEF),{' '}
          <strong>Akademien</strong> (+EP) & <strong>Handelsstädte</strong> (+4 Gold).
        </p>
      </div>

      {/* Participating Factions (2–4 Players) */}
      {mode === 'battle' && (
        <div className="rounded-2xl border border-[#D4C5AA] bg-[#FAF6EC]/95 p-3.5 shadow-[0_8px_20px_rgba(68,52,30,0.08)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Crown className="h-4 w-4 text-[#C4881F]" />
              <h3 className="font-display text-sm font-bold text-[#2B231B]">
                Reiche im Krieg ({factions.filter((f) => !f.eliminated).length}/{factions.length})
              </h3>
            </div>
          </div>

          <div className="mt-2.5 space-y-1.5">
            {factions.map((f) => {
              const b = getEmpireBonuses(tiles, f.id);
              const armyCount = units.filter((u) => u.owner === f.id && u.hp > 0).length;
              const isTurn = f.id === activeFactionId && !f.eliminated;

              return (
                <div
                  key={f.id}
                  className={[
                    'flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 transition-all',
                    f.eliminated
                      ? 'border-[#E2D8C6] bg-[#EFE9DC]/60 opacity-50'
                      : isTurn
                        ? 'border-[#C88E26] bg-[#FFF9E6] shadow-xs ring-1 ring-[#E5AE3C]/50'
                        : 'border-[#E5D9C2] bg-[#F4EDE0]/85',
                  ].join(' ')}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white shadow-xs"
                      style={{ backgroundColor: f.eliminated ? '#8D8478' : f.color }}
                    >
                      {f.eliminated ? (
                        <Skull className="h-3.5 w-3.5" />
                      ) : f.controller === 'ai' ? (
                        <Bot className="h-3.5 w-3.5" />
                      ) : (
                        <User className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`truncate text-xs font-bold ${
                          f.eliminated ? 'text-[#7A6F60] line-through' : 'text-[#2B231B]'
                        }`}
                      >
                        {f.name}
                      </p>
                      <p className="text-[10.5px] font-medium text-[#72634E]">
                        {f.eliminated
                          ? 'Besiegt'
                          : `${f.controller === 'ai' ? `KI (${getAIProfile(f.aiDifficulty).label})` : 'Mensch'} · ${f.gold} Gold`}
                      </p>
                    </div>
                  </div>

                  {!f.eliminated && (
                    <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-bold text-[#4B3F31] tabular-nums">
                      <span
                        title="Städte"
                        className="inline-flex items-center gap-0.5 rounded bg-[#E9DEC8] px-1.5 py-0.5"
                      >
                        <Castle className="h-3 w-3 text-[#8E6216]" />
                        {b.cityCount}
                      </span>
                      <span
                        title="Soldaten"
                        className="inline-flex items-center gap-0.5 rounded bg-[#E9DEC8] px-1.5 py-0.5"
                      >
                        <Swords className="h-3 w-3 text-[#8F3222]" />
                        {armyCount}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Battle Log */}
      {mode === 'battle' && (
        <div className="rounded-2xl border border-[#D4C5AA] bg-[#FAF6EC]/95 p-3.5 shadow-[0_8px_20px_rgba(68,52,30,0.08)]">
          <div className="flex items-center gap-1.5">
            <ScrollText className="h-3.5 w-3.5 text-[#8A6D43]" />
            <h3 className="font-display text-xs font-bold tracking-wide text-[#6A5A45] uppercase">
              Schlacht-Chronik
            </h3>
          </div>

          <div className="mt-2 space-y-1.5">
            {battleLog.length === 0 ? (
              <p className="text-xs text-[#7E6F5A]">
                Die Schlacht hat begonnen! Erobere Städte und levele deine Truppen auf.
              </p>
            ) : (
              battleLog.slice(0, 5).map((entry) => {
                const dotColor =
                  entry.factionId !== null
                    ? FACTION_TEMPLATES[entry.factionId].color
                    : '#8E806C';
                return (
                  <div
                    key={entry.id}
                    className="flex items-start gap-2 text-[11.5px] leading-snug text-[#4E4132]"
                  >
                    <span
                      className="mt-1 h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                    <span>{entry.text}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Geschichts-Notizbuch (beantwortete Fragen zur Französischen Revolution) */}
      {mode === 'battle' && historyAnswers.length > 0 && (
        <div className="rounded-2xl border border-[#D4C5AA] bg-[#FAF6EC]/95 p-3.5 shadow-[0_8px_20px_rgba(68,52,30,0.08)]">
          <div className="flex items-center gap-1.5">
            <Crown className="h-3.5 w-3.5 text-[#B87C14]" />
            <h3 className="font-display text-xs font-bold tracking-wide text-[#6A5A45] uppercase">
              Geschichts-Notizbuch
            </h3>
          </div>

          <div className="mt-2 space-y-1.5">
            {historyAnswers
              .slice()
              .reverse()
              .map((answer, idx) => {
                const cityQuestion = HISTORY_QUESTIONS.find((q) => q.id === answer.questionId);
                const quizQuestion = cityQuestion
                  ? undefined
                  : HISTORY_QUIZ_QUESTIONS.find((q) => q.id === answer.questionId);
                const question = cityQuestion
                  ? {
                      era: cityQuestion.era,
                      title: cityQuestion.cityName,
                      explanation: cityQuestion.explanation,
                    }
                  : quizQuestion
                    ? {
                        era: quizQuestion.category,
                        title: 'Quizfrage im Kampf',
                        explanation: quizQuestion.explanation,
                      }
                    : undefined;
                const correct = answer.correct;
                return (
                  <div
                    key={`${answer.questionId}-${idx}`}
                    className="flex items-start gap-2 rounded-lg border px-2 py-2.5"
                    style={{
                      borderColor: correct ? '#9DC3A6' : '#E8A89E',
                      backgroundColor: correct ? '#F0F7F0' : '#FBF0F0',
                    }}
                  >
                    <span
                      className="mt-0.5 h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: correct ? '#4A9E6B' : '#C44536' }}
                    />
                    <div className="text-xs leading-snug text-[#4B3F31]">
                      {question && question.era && (
                        <p className="text-[9px] font-bold text-[#7A6B56] uppercase tracking-wide mb-0.5">
                          {question.era}
                        </p>
                      )}
                      <p className="font-bold text-[10px]">
                        {question?.title ?? answer.questionId}
                        {answer.answeredAtRound !== undefined && (
                          <span className="text-[9px] text-[#7A6B56] ml-1">
                            (Runde {answer.answeredAtRound})
                          </span>
                        )}
                      </p>
                      <p className="text-[9.5px] text-[#6E5F4B] italic">
                        {question?.explanation}
                      </p>
                      <p className="text-[9px] text-[#6E5F4B]">
                        {correct ? '✓ Richtig beantwortet' : '✗ Falsch beantwortet'}
                      </p>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </aside>
  );
};
