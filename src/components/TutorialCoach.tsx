import React from 'react';
import {
  CheckCircle2,
  Compass,
  GraduationCap,
  Lightbulb,
  RotateCcw,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { TutorialStep } from '../types/game';
import { TUTORIAL_STEPS } from '../game/tutorialConfig';

interface TutorialCoachProps {
  stepIndex: number;
  step: TutorialStep;
  nudgeMessage: string | null;
  onStartQuickDuel: () => void;
  onStartFourPlayerWar: () => void;
  onBackToSetup: () => void;
  onRestartTutorial: () => void;
  onSkipTutorial: () => void;
}

export const TutorialCoach: React.FC<TutorialCoachProps> = ({
  stepIndex,
  step,
  nudgeMessage,
  onStartQuickDuel,
  onStartFourPlayerWar,
  onBackToSetup,
  onRestartTutorial,
  onSkipTutorial,
}) => {
  const totalInteractiveSteps = TUTORIAL_STEPS.length - 1;
  const isComplete = step.actionKind === 'complete';

  return (
    <div
      className={[
        'rounded-2xl border p-4 shadow-[0_10px_28px_rgba(68,52,30,0.12)] transition-all duration-300',
        isComplete
          ? 'border-[#D9A33A] bg-gradient-to-b from-[#FFFDF5] to-[#FAF0D7]'
          : 'border-[#D6BE8A] bg-[#FAF6EC]/96',
      ].join(' ')}
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE2C2] px-2.5 py-1 text-[11px] font-bold text-[#7A5212]">
          {isComplete ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
          ) : (
            <GraduationCap className="h-3.5 w-3.5 text-[#A66E14]" />
          )}
          {step.badge}
        </span>

        {!isComplete && (
          <button
            type="button"
            onClick={onSkipTutorial}
            title="Tutorial überspringen und direkt in die Schlacht starten"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#7A6B56] transition-colors hover:bg-[#ECE2CE] hover:text-[#2B231B]"
          >
            Überspringen
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* Step Progress Bar */}
      <div className="mt-3 flex items-center gap-1.5" aria-label="Tutorial-Fortschritt">
        {Array.from({ length: totalInteractiveSteps }).map((_, idx) => {
          const done = stepIndex > idx;
          const current = stepIndex === idx;
          return (
            <div
              key={idx}
              className={[
                'h-1.5 flex-1 rounded-full transition-all duration-300',
                done
                  ? 'bg-emerald-600'
                  : current
                    ? 'bg-[#D9961E]'
                    : 'bg-[#E2D6BE]',
              ].join(' ')}
            />
          );
        })}
      </div>

      {/* Title & Instruction */}
      <h2 className="font-display mt-3.5 text-lg leading-snug font-bold text-[#2B231B]">
        {step.title}
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-[#4B3F31]">
        {step.instruction}
      </p>

      {/* Gentle Nudge on misclick */}
      {nudgeMessage && !isComplete && (
        <div className="mt-3 rounded-xl border border-amber-400/70 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
          {nudgeMessage}
        </div>
      )}

      {/* Pro-Tip Box */}
      <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-[#E5D9C1] bg-[#F2EAD8]/80 px-3 py-2.5 text-xs leading-relaxed text-[#5E503E]">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#C4881F]" />
        <span>{step.tip}</span>
      </div>

      {/* Completion CTAs */}
      {isComplete ? (
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={onStartQuickDuel}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#255CA8] px-4 py-2.5 text-sm font-bold text-[#FFFDF7] shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#1E4B8A]"
          >
            <Swords className="h-4 w-4 text-[#F8D373]" />
            2-Spieler-Schlacht vs. KI starten
          </button>
          <button
            type="button"
            onClick={onStartFourPlayerWar}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#B83928] px-4 py-2.5 text-sm font-bold text-[#FFFDF7] shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#992E1F]"
          >
            <Users className="h-4 w-4 text-[#FFE08A]" />
            4-Reiche-Krieg (Alle gegen Alle)
          </button>
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={onBackToSetup}
              className="cursor-pointer rounded-xl border border-[#D4C5AA] bg-[#F4EDE0] px-3 py-2 text-xs font-bold text-[#4B3F31] transition-colors hover:bg-[#EAE0CC]"
            >
              Spieler anpassen
            </button>
            <button
              type="button"
              onClick={onRestartTutorial}
              className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#D4C5AA] bg-[#F4EDE0] px-3 py-2 text-xs font-bold text-[#4B3F31] transition-colors hover:bg-[#EAE0CC]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Wiederholen
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-[#7A6B56]">
          <Compass className="h-3.5 w-3.5 text-[#B88224]" />
          <span>Folge den goldenen Markierungen auf dem Schlachtfeld.</span>
        </div>
      )}
    </div>
  );
};
