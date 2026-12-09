import React from 'react';
import { BookOpen, X } from 'lucide-react';
import { HISTORY_QUIZ_QUESTIONS } from '../game/historyQuestions';

export const QuizReferenceModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  if (!open) return null;

  const categories: Record<string, typeof HISTORY_QUIZ_QUESTIONS[]> = {};
  HISTORY_QUIZ_QUESTIONS.forEach((q) => {
    if (!categories[q.category]) categories[q.category] = [];
    categories[q.category].push(q);
  });

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-[#231B12]/65 p-4 backdrop-blur-[4px]" onClick={onClose} role="dialog" aria-modal="true" aria-label="Geschichts-Notizbuch">
      <div className="max-w-2xl w-full max-h-[80vh] rounded-3xl border border-[#D4C3A3] bg-[#FAF6EC] p-6 overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-2 border-b border-[#E5D9C2] pb-3 mb-4">
          <BookOpen className="h-5 w-5 text-[#8A611B]" />
          <h3 className="font-display text-sm font-bold text-[#2B231B]">Geschichts-Notizbuch</h3>
          <button type="button" onClick={onClose} className="cursor-pointer p-1 text-[#7A6B56] hover:text-[#2B231B]" aria-label="Schließen">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="font-display text-lg font-bold text-[#2B231B] mb-4">Alle Fragen &amp; Antworten zur Französischen Revolution</p>
        <div className="space-y-3">
          {Object.entries(categories).map(([category, questions]) => (
            <div key={category}>
              <h4 className="mt-4 mb-2 text-xs font-bold text-[#7A6B56] uppercase tracking-wide">
                {category}
                {questions[0].year && (<span className="text-[9px] text-[#7A6B56] ml-1">({questions[0].year})</span>)}
              </h4>
              <div className="space-y-1.5">
                {questions.map((q) => (
                  <div key={q.id} className="rounded-lg border border-[#E5D9C2] bg-[#F5EFE2] p-2.5">
                    <p className="text-xs font-bold text-[#2B231B] mb-1">{q.question}</p>
                    <p className="text-[9.5px] leading-snug text-[#4B3F31]">{q.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="cursor-pointer rounded-xl bg-[#2B231B] px-5 py-2.5 text-sm font-bold text-[#FFF9EC] transition-colors hover:bg-[#3E3226]">
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
};
