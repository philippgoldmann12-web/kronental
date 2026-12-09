import React from 'react';
import { Check, Crown, HelpCircle, X } from 'lucide-react';
import { HistoryQuestion } from '../types/game';

interface HistoryQuestionModalProps {
  open: boolean;
  question: HistoryQuestion;
  onClose: () => void;
  onAnswer: (correct: boolean) => void;
}

const categoryLabel: Record<HistoryQuestion['category'], string> = {
  verteidigung: 'Themenblock: Verteidigung',
  eroberung: 'Themenblock: Eroberung',
  debatte: 'Offene historische Debatte',
};

export const HistoryQuestionModal: React.FC<HistoryQuestionModalProps> = ({
  open,
  question,
  onClose,
  onAnswer,
}) => {
  if (!open) return null;

  const [selected, setSelected] = React.useState<number | null>(null);
  const [revealed, setRevealed] = React.useState(false);

  const handleChoose = (idx: number) => {
    if (revealed) return;
    setSelected(idx);
    setRevealed(true);
    window.setTimeout(() => onAnswer(idx === question.correctIndex), 900);
  };

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-[#231B12]/65 p-4 backdrop-blur-[4px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Geschichtsfrage"
    >
      <div
        className="max-w-md w-full max-h-[calc(100svh-2rem)] overflow-y-auto rounded-3xl border border-[#D4C3A3] bg-[#FAF6EC] p-5 text-center shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#E5D9C2] pb-3 mb-4">
          <HelpCircle className="h-5 w-5 text-[#8A611B]" />
          <h3 className="font-display text-sm font-bold text-[#2B231B]">
            Geschichtsfrage
          </h3>
          <span
            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold"
            style={{
              borderColor:
                question.category === 'verteidigung'
                  ? '#9DC3A6'
                  : question.category === 'eroberung'
                    ? '#E8A89E'
                    : '#D4C5AA',
              color:
                question.category === 'verteidigung'
                  ? '#3E6B4B'
                  : question.category === 'eroberung'
                    ? '#8F3222'
                    : '#7A6B56',
            }}
          >
            {categoryLabel[question.category]}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 mb-4">
          <p className="font-display text-lg font-bold leading-snug text-[#2B231B] text-left">
            {question.question}
          </p>
          {question.year && (
            <span className="text-xs font-medium text-[#7A6B56] uppercase tracking-wide">
              {question.year}
            </span>
          )}
        </div>
        {question.era && (
          <p className="text-[11px] font-bold text-[#7A6B56] mb-4 uppercase tracking-wide">
            {question.era}
          </p>
        )}

        <div className="space-y-2">
          {question.options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              disabled={revealed}
              onClick={() => handleChoose(idx)}
              className={[
                'w-full cursor-pointer flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-all duration-150',
                !revealed
                  ? 'border-[#D4C5AA] bg-[#F5EFE2] text-[#4B3F31] hover:bg-[#EAE0CC] hover:border-[#B98E38]'
                  : selected === idx
                    ? idx === question.correctIndex
                      ? 'border-emerald-600 bg-emerald-50/90 text-emerald-900 shadow-[0_0_0_4px_rgba(16,185,129,0.25)]'
                      : 'border-red-600 bg-red-50/90 text-red-900 shadow-[0_0_0_4px_rgba(220,38,38,0.25)]'
                    : 'border-[#D4C5AA] bg-[#EFE9DC] text-[#7A6B56]',
              ].join(' ')}
            >
              <span className="flex-1">{opt}</span>
              {revealed && selected === idx ? (
                idx === question.correctIndex ? (
                  <Check className="h-4 w-4 fill-emerald-700" />
                ) : (
                  <X className="h-4 w-4 fill-red-700" />
                )
              ) : null}
            </button>
          ))}
        </div>

        {revealed && (
          <div
            className={[
              'mt-4 rounded-xl border p-3 text-left text-xs leading-relaxed',
              selected === question.correctIndex
                ? 'border-emerald-700/30 bg-emerald-50/80 text-emerald-900'
                : 'border-red-700/30 bg-red-50/80 text-red-900',
            ].join(' ')}
          >
            <div className="flex items-center gap-1.5 mb-1">
              {selected === question.correctIndex ? (
                <Check className="h-3.5 w-3.5 fill-emerald-700" />
              ) : (
                <X className="h-3.5 w-3.5 fill-red-700" />
              )}
              <span className="font-bold">
                {selected === question.correctIndex
                  ? 'Richtig!'
                  : 'Nicht ganz richtig.'}
              </span>
            </div>
            <p className="font-medium text-[#4B3F31]">{question.explanation}</p>
          </div>
        )}

        {!revealed && (
          <p className="mt-3 text-[10.5px] text-[#7A6B56] italic">
            Wähle eine Antwort aus, um den Stadtn bonus zu erhalten.
          </p>
        )}

        {revealed && (
          <button
            type="button"
            onClick={onClose}
            className="mt-4 cursor-pointer rounded-xl bg-[#2B231B] px-5 py-2.5 text-sm font-bold text-[#FFF9EC] transition-colors hover:bg-[#3E3226]"
          >
            Weiter
            <Crown className="ml-1.5 h-3.5 w-3.5 text-[#F6C84C]" />
          </button>
        )}
      </div>
    </div>
  );
};
