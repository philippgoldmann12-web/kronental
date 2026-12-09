import React from 'react';

interface QuizChoiceModalProps {
  open: boolean;
  onClose: () => void;
  onQuiz: () => void;
  onNormalAttack: () => void;
}

export const QuizChoiceModal: React.FC<QuizChoiceModalProps> = ({
  open,
  onClose,
  onQuiz,
  onNormalAttack,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-[#231B12]/65 p-4 backdrop-blur-[4px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Angriffsauswahl"
    >
      <div
        className="max-w-md w-full max-h-[calc(100svh-2rem)] overflow-y-auto rounded-3xl border border-[#D4C3A3] bg-[#FAF6EC] p-5 text-center shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#E5D9C2] pb-3 mb-4">
          <span className="h-5 w-5 text-[#8A611B]">⚔️</span>
          <h3 className="font-display text-sm font-bold text-[#2B231B]">Angriffswahl</h3>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer p-1 text-[#7A6B56] hover:text-[#2B231B]"
            aria-label="Abbrechen"
          >
            <span className="h-4 w-4">✕</span>
          </button>
        </div>

        <p className="font-display text-lg font-bold leading-snug text-[#2B231B] mb-6">
          Wie möchtest du angreifen?
        </p>

        <div className="space-y-2">
          {/* Normaler Angriff */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onNormalAttack();
            }}
            className="w-full cursor-pointer flex items-center justify-between rounded-xl border px-3 py-3 text-left transition-all duration-150 border-[#D4C5AA] bg-[#F5EFE2] text-[#4B3F31] hover:bg-[#EAE0CC] hover:border-[#B98E38]"
          >
            <div className="flex items-center gap-2">
              <span className="h-5 w-5 text-[#7A6B56]">⚔️</span>
              <span className="font-bold text-[#2B231B]">Normaler Angriff</span>
            </div>
            <span className="text-[10px] text-[#7A6B56]">Normaler Schaden</span>
          </button>

          {/* Quiz Angriff */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onQuiz();
            }}
            className="w-full cursor-pointer flex items-center justify-between rounded-xl border px-3 py-3 text-left transition-all duration-150 border-2 border-[#C4881F] bg-[#FFF8E8] text-[#C4881F] shadow-lg shadow-[#C4881F]/30"
          >
            <div className="flex items-center gap-2">
              <span className="h-5 w-5 text-[#C4881F]">📖</span>
              <span className="font-bold text-[#2B231B]">Geschichtsfrage</span>
            </div>
            <span className="text-[10px] text-[#8A5A12] font-bold">1,5× Schaden bei richtig</span>
          </button>

          <div className="mt-3 rounded-lg border border-[#E5D9C2] bg-[#F2EAD8]/80 px-3 py-2 text-[10px] leading-relaxed text-[#5E503E]">
            Richtig beantworten für 1,5× Schaden. Falsch = kein Angriff.
          </div>
        </div>
      </div>
    </div>
  );
};
