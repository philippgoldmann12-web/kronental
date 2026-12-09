import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Lock, X } from 'lucide-react';
import { HISTORY_QUIZ_QUESTIONS, HistoryQuizQuestion } from '../game/historyQuestions';

/**
 * SHA-256-Prüfsumme des Lehrkraft-Codes. Der Code selbst steht absichtlich nicht im Quelltext.
 * Neuen Code setzen: node -e "console.log(require('crypto').createHash('sha256').update('NEUER-CODE').digest('hex'))"
 * (Code vorher in Kleinbuchstaben schreiben, die Eingabe wird ebenfalls kleingeschrieben verglichen.)
 */
const ACCESS_CODE_SHA256 = '301daa029f5b55438eba1819c800aa8d61396918daf75bd422b530fb60ddb0ed';

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

interface QuizReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

/** Lösungsheft für Lehrkräfte: alle Quizfragen mit richtiger Antwort, nur mit Code zugänglich. */
export const QuizReferenceModal: React.FC<QuizReferenceModalProps> = ({ open, onClose }) => {
  const [unlocked, setUnlocked] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<string, HistoryQuizQuestion[]>();
    for (const q of HISTORY_QUIZ_QUESTIONS) {
      const list = map.get(q.category) ?? [];
      list.push(q);
      map.set(q.category, list);
    }
    return Array.from(map.entries());
  }, []);

  if (!open) return null;

  const handleClose = () => {
    // Beim Schließen wieder sperren, damit niemand nachträglich hineinschaut.
    setUnlocked(false);
    setCode('');
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checking) return;
    setChecking(true);
    try {
      const hash = await sha256Hex(code.trim().toLowerCase());
      if (hash === ACCESS_CODE_SHA256) {
        setUnlocked(true);
        setError(null);
      } else {
        setError('Falscher Code. Bitte noch einmal versuchen.');
      }
    } catch {
      setError('Der Code kann in diesem Browser nicht geprüft werden. Bitte das Spiel über den Online-Link öffnen.');
    } finally {
      setChecking(false);
    }
  };

  let questionNumber = 0;

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-[#231B12]/65 p-3 backdrop-blur-[4px] sm:p-4"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Fragen und Lösungen"
    >
      <div
        className={[
          'flex max-h-[calc(100svh-1.5rem)] w-full flex-col overflow-hidden rounded-3xl border border-[#D4C3A3] bg-[#FAF6EC] shadow-2xl',
          unlocked ? 'max-w-3xl' : 'max-w-sm',
        ].join(' ')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#E5D9C2] px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2">
            {unlocked ? (
              <BookOpen className="h-5 w-5 text-[#8A611B]" />
            ) : (
              <Lock className="h-5 w-5 text-[#8A611B]" />
            )}
            <h3 className="font-display text-base font-bold text-[#2B231B]">
              {unlocked
                ? `Alle Fragen & Lösungen (${HISTORY_QUIZ_QUESTIONS.length})`
                : 'Fragen & Lösungen'}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="cursor-pointer rounded-lg p-1.5 text-[#7A6B56] hover:bg-[#EFE6D4] hover:text-[#2B231B]"
            aria-label="Schließen"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!unlocked ? (
          <form onSubmit={handleSubmit} className="space-y-3 px-5 py-5 sm:px-6">
            <p className="text-sm text-[#5C4E3D]">
              Dieser Bereich ist für Lehrkräfte. Bitte gib den Code ein, um die Fragen mit
              Lösungen zu sehen.
            </p>
            <input
              type="password"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setError(null);
              }}
              autoFocus
              autoComplete="off"
              placeholder="Code"
              aria-label="Code"
              className="w-full rounded-xl border border-[#D4C3A3] bg-[#FFFDF7] px-3 py-2.5 text-base text-[#2B231B] outline-none focus:border-[#8A611B]"
            />
            {error && <p className="text-sm font-semibold text-[#9A3B2E]">{error}</p>}
            <button
              type="submit"
              disabled={checking || code.trim() === ''}
              className="w-full cursor-pointer rounded-xl bg-[#2B231B] px-5 py-2.5 text-sm font-bold text-[#FFF9EC] transition-colors hover:bg-[#3E3226] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Entsperren
            </button>
          </form>
        ) : (
          <div className="overflow-y-auto px-4 py-4 sm:px-6">
            {groups.map(([category, questions]) => (
              <section key={category} className="mb-5 last:mb-0">
                <h4 className="mb-2 text-xs font-bold tracking-wide text-[#8A611B] uppercase">
                  {category}
                </h4>
                <div className="space-y-2.5">
                  {questions.map((q) => {
                    questionNumber += 1;
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border border-[#E5D9C2] bg-[#F5EFE2] p-3 sm:p-3.5"
                      >
                        <p className="text-sm font-bold text-[#2B231B]">
                          {questionNumber}. {q.question}
                          {q.year && (
                            <span className="ml-1.5 text-xs font-semibold text-[#9A8A72]">
                              ({q.year})
                            </span>
                          )}
                        </p>
                        <ul className="mt-2 space-y-1">
                          {q.options.map((opt, i) => {
                            const correct = i === q.correctIndex;
                            return (
                              <li
                                key={i}
                                className={[
                                  'flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-sm',
                                  correct
                                    ? 'border border-emerald-600/40 bg-emerald-50 font-bold text-emerald-900'
                                    : 'text-[#5C4E3D]',
                                ].join(' ')}
                              >
                                <span className="w-4 shrink-0 font-bold">{OPTION_LETTERS[i]}</span>
                                <span className="flex-1">{opt}</span>
                                {correct && (
                                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-label="richtige Antwort" />
                                )}
                              </li>
                            );
                          })}
                        </ul>
                        <p className="mt-2 text-xs leading-relaxed text-[#5C4E3D]">
                          <span className="font-bold">Erklärung:</span> {q.explanation}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
