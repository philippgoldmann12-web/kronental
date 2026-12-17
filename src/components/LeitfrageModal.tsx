import React from 'react';
import { Crown, Scale } from 'lucide-react';

interface LeitfrageModalProps {
  open: boolean;
  answeredCount: number;
  onClose: () => void;
  onAnswer: (answer: 'verteidigung' | 'eroberung' | 'beides') => void;
}

export const LeitfrageModal: React.FC<LeitfrageModalProps> = ({
  open,
  answeredCount,
  onClose,
  onAnswer,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-[#231B12]/65 p-4 backdrop-blur-[4px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Leitfrage der Einheit"
    >
      <div
        className="max-w-md w-full max-h-[calc(100svh-2rem)] overflow-y-auto rounded-3xl border border-[#D4C3A3] bg-gradient-to-b from-[#FFFDF5] to-[#FAF0D7] p-5 text-center shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-center gap-2 border-b border-[#E5D9C2] pb-3 mb-4">
          <Scale className="h-5 w-5 text-[#8A611B]" />
          <h3 className="font-display text-sm font-bold text-[#2B231B]">
            Leitfrage der Einheit
          </h3>
        </div>

        <p className="font-display text-lg font-bold leading-snug text-[#2B231B] mb-2">
          Waren die Revolutionskriege ab 1792 eher Verteidigung oder Eroberung?
        </p>

        <p className="mt-1 mb-5 text-[11px] text-[#7A6B56] leading-relaxed">
          In dieser Schlacht wurden {answeredCount} Geschichtsfragen beantwortet (Städte und Kämpfe).
          Die Antworten stehen im Geschichts-Notizbuch. Jetzt entscheidest du, wie du die
          Revolutionskriege insgesamt einordnest.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onAnswer('verteidigung')}
            className="w-full cursor-pointer flex items-center justify-center rounded-xl border border-[#9DC3A6] bg-emerald-50/70 px-3 py-2.5 text-left transition-colors hover:bg-emerald-100 hover:border-emerald-600"
          >
            <div className="flex-1">
              <p className="font-bold text-emerald-900">Verteidigung</p>
              <p className="text-[11px] text-emerald-700">
                Die Kriege dienten dem Schutz der Revolution vor ausländischer Intervention.
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onAnswer('eroberung')}
            className="w-full cursor-pointer flex items-center justify-center rounded-xl border border-[#E8A89E] bg-red-50/70 px-3 py-2.5 text-left transition-colors hover:bg-red-100 hover:border-red-600"
          >
            <div className="flex-1">
              <p className="font-bold text-red-900">Eroberung</p>
              <p className="text-[11px] text-red-700">
                Frankreich erweiterte sein Territorium und exportierte die Revolution mit Gewalt.
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onAnswer('beides')}
            className="w-full cursor-pointer flex items-center justify-center rounded-xl border border-[#D4C5AA] bg-[#FAF6EC] px-3 py-2.5 text-left transition-colors hover:bg-[#EAE0CC]"
          >
            <div className="flex-1">
              <p className="font-bold text-[#7A6B56]">Beides / Eine Mischung</p>
              <p className="text-[11px] text-[#6E5F4B]">
                Zuerst Verteidigung (z. B. Valmy), dann Eroberung und Ausdehnung (z. B. Belgien,
                Italien).
              </p>
            </div>
          </button>
        </div>

        <p className="mt-4 text-[10.5px] text-[#7A6B56] italic">
          Deine Antwort wird am Ende als historische Einschätzung angezeigt.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 cursor-pointer rounded-xl bg-[#2B231B] px-5 py-2.5 text-sm font-bold text-[#FFF9EC] transition-colors hover:bg-[#3E3226]"
        >
          Geschichtsnotiz öffnen
          <Crown className="ml-1.5 h-3.5 w-3.5 text-[#F6C84C]" />
        </button>
      </div>
    </div>
  );
};
