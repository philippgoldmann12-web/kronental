import React from 'react';
import {
  BookOpen,
  Castle,
  GraduationCap,
  Mountain,
  Shield,
  Star,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  CITY_CONFIG,
  LEVEL_TIERS,
  TERRAIN_CONFIG,
  UNIT_CONFIG,
  UNIT_ORDER,
} from '../game/unitConfig';
import { CityKind, TerrainKind } from '../types/game';
import { MiniUnitBadge } from './UnitToken';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
  onLaunchTutorial: () => void;
}

const CITY_ORDER: CityKind[] = ['hauptstadt', 'handel', 'schmiede', 'festung', 'kaserne'];
const TERRAIN_ORDER: TerrainKind[] = ['ebene', 'wald', 'huegel', 'gebirge', 'wasser'];

export const RulesModal: React.FC<RulesModalProps> = ({
  open,
  onClose,
  onLaunchTutorial,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231B12]/55 p-4 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Spielregeln Kronental"
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#D4C3A3] bg-[#FAF6EC] p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5D9C2] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EFE2C5] text-[#8F5F14]">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-[#2B231B]">
                Kriegsregeln — Kronental
              </h2>
              <p className="text-xs text-[#6B5D4A]">
                Rundenbasierter Eroberungskrieg für 2 bis 4 Spieler auf zufällig generierten Karten.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl p-1.5 text-[#6B5D4A] transition-colors hover:bg-[#EAE0CC] hover:text-[#2B231B]"
            aria-label="Schließen"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Victory Condition Banner */}
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#E4D1A8] bg-[#FCF3DC] p-3 text-xs leading-relaxed text-[#57411A]">
          <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-[#B87C14]" />
          <span>
            <strong>Spielziel:</strong> Erobere neutrale Städte für Gold & Armee-Boni,
            levele deine Soldaten durch Kämpfe auf und besiege alle gegnerischen Reiche
            (ein Reich scheidet aus, sobald es keine Städte und Truppen mehr besitzt).
          </span>
        </div>

        {/* Section: City HP Mechanic */}
        <div className="mt-4">
          <h3 className="font-display flex items-center gap-1.5 text-sm font-bold text-[#2B231B]">
            <Shield className="h-4 w-4 text-[#2E6B4B]" />
            Städte-LP & Eroberung
          </h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E4D1A8] bg-[#FCF3DC] p-2.5 text-left">
              <p className="text-[10px] font-bold text-[#7A5212] uppercase mb-1">
                Hauptstadt (60 LP)
              </p>
              <p className="text-[9.5px] leading-snug text-[#4B3F31]">
                Die Hauptstadt hat 60 Lebenspunkte. Du musst sie erst auf 0
                reduzieren, bevor du sie einnehmen kannst. Jeder Angriff verursacht
                Schaden gleich deiner Einheit ATK.
              </p>
            </div>
            <div className="rounded-xl border border-[#E8A89E] bg-[#FBF0F0] p-2.5 text-left">
              <p className="text-[10px] font-bold text-[#8F3222] uppercase mb-1">
                Kleine Städte (10 LP)
              </p>
              <p className="text-[9.5px] leading-snug text-[#4B3F31]">
                Handels-, Schmiede-, Festung- und Kasernenstädte haben 10 LP,
                die Kronenstadt in der Kartenmitte 30 LP.
                Angriff von einem Stadt-Feld aus verursacht erneut Schaden (sofern
                die Einheit noch nicht angegriffen hat).
              </p>
            </div>
          </div>
          <p className="mt-2 text-[10px] leading-snug text-[#4B3F31] italic">
            Städte zeigen ihre aktuellen LP als Balken unter dem Stadtnamen an.
            Wird eine Stadt eingenommen, hat sie für den neuen Besitzer sofort
            wieder volle LP.
          </p>
        </div>

        {/* Section: Historischer Kontext — Die Französischen Revolution und die Revolutionskriege */}
        <div className="mt-5">
          <h3 className="font-display flex items-center gap-1.5 text-sm font-bold text-[#2B231B]">
            <BookOpen className="h-4 w-4 text-[#8A611B]" />
            Historischer Kontext: Die Revolutionskriege ab 1792
          </h3>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E4D1A8] bg-[#FCF3DC] p-2.5 text-left">
              <p className="text-[10px] font-bold text-[#7A5212] uppercase mb-1">
                Phase 1: Verteidigung (1792–1793)
              </p>
              <p className="text-[9.5px] leading-snug text-[#4B3F31]">
                Frankreich wehrt die invasionäre Koalition aus Österreich und Preußen ab. Die
                Kanonade von Valmy rettet die junge Republik vor der Restauration des Königs.
                Es geht um das eigene Überleben.
              </p>
            </div>
            <div className="rounded-xl border border-[#E8A89E] bg-[#FBF0F0] p-2.5 text-left">
              <p className="text-[10px] font-bold text-[#8F3222] uppercase mb-1">
                Phase 2: Eroberung und Export (ab 1793/94)
              </p>
              <p className="text-[9.5px] leading-snug text-[#4B3F31]">
                Frankreich erobert Belgien, errichtet Schwesterrepubliken in Italien und beansprucht
                die „natürlichen Grenzen“ (Rhein, Alpen, Pyrenäen). Die Revolution wird mit Gewalt
                exportiert.
              </p>
            </div>
            <div className="rounded-xl border border-[#D4C5AA] bg-[#FAF6EC] p-2.5 text-left">
              <p className="text-[10px] font-bold text-[#7A6B56] uppercase mb-1">
                Phase 3: Napoleon und Expansion (ab 1796/99)
              </p>
              <p className="text-[9.5px] leading-snug text-[#4B3F31]">
                Unter Napoleon Bonaparte werden die Kriege zu einer Expansions- und Hegemonialpolitik.
                Ägyptenfeldzug, Italienfeldzüge und der Übergang zum Kaiserreich.
              </p>
            </div>
          </div>
          <p className="mt-2.5 text-[10px] leading-snug text-[#4B3F31] italic">
            Die Leitfrage des Spiels: Waren die Revolutionskriege eher Verteidigung oder Eroberung?
            Deine Antworten in den Geschichtsfragen helfen dir, dich zu entscheiden.
          </p>
        </div>

        {/* Section 1: Troops */}
        <div className="mt-5">
          <h3 className="font-display flex items-center gap-1.5 text-sm font-bold text-[#2B231B]">
            <Swords className="h-4 w-4 text-[#B83928]" />
            Die Truppenklassen
          </h3>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
            {UNIT_ORDER.map((kind, i) => {
              const cfg = UNIT_CONFIG[kind];
              return (
                <div
                  key={kind}
                  className="rounded-2xl border border-[#E3D6BE] bg-[#F5EFE2] p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <MiniUnitBadge kind={kind} owner={(i % 4) as 0 | 1 | 2 | 3} size={38} />
                    <div>
                      <p className="font-display text-sm font-bold text-[#2B231B]">
                        {cfg.name}
                      </p>
                      <p className="text-[11px] font-bold text-[#8A5F14]">
                        {cfg.cost} Gold
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] font-bold text-[#4B3F31]">
                    LP {cfg.baseHp} · ATK {cfg.baseAtk} · DEF {cfg.baseDef} · Bew {cfg.move} · RW {cfg.range}
                  </p>
                  <p className="mt-1 text-xs leading-snug text-[#635544]">
                    {cfg.description}
                  </p>
                  {cfg.history && (
                    <p className="mt-1.5 border-t border-[#E3D6BE] pt-1.5 text-[11px] italic leading-snug text-[#7A5A2E]">
                      <strong className="not-italic">Geschichte:</strong> {cfg.history}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 2: Soldier Leveling */}
        <div className="mt-5">
          <h3 className="font-display flex items-center gap-1.5 text-sm font-bold text-[#2B231B]">
            <Star className="h-4 w-4 fill-[#D99B26] text-[#C4881F]" />
            Soldaten aufleveln (Erfahrung & Stufen)
          </h3>
          <p className="mt-1 text-xs text-[#635544]">
            Soldaten erhalten <strong>+2 EP</strong> pro Angriff, <strong>+4 EP</strong> für
            einen Sieg über einen Feind und <strong>+2 EP</strong> beim Erobern einer Stadt.
            Historische Städte (z. B. Valmy, Mainz, Straßburg) stellen beim Erobern eine
            Geschichtsfrage: Eine richtige Antwort bringt <strong>+1 EP</strong> extra.
            Jeder Stufenaufstieg heilt den Soldaten sofort und stärkt seine Werte dauerhaft!
            Zusätzlich wählst du bei jedem Aufstieg <strong>+2 Leben</strong>,{' '}
            <strong>+2 Angriff</strong> oder <strong>+2 Verteidigung</strong>.
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LEVEL_TIERS.map((tier) => (
              <div
                key={tier.level}
                className="rounded-xl border border-[#E2D4BA] bg-[#F6F0E4] p-2.5 text-center"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE0B8] px-2 py-0.5 text-[10.5px] font-extrabold text-[#7A4F08]">
                  ★ Stufe {tier.level}
                </span>
                <p className="font-display mt-1 text-xs font-bold text-[#2B231B]">
                  {tier.title}
                </p>
                <p className="text-[10.5px] font-semibold text-[#7A6B56]">
                  ab {tier.xpRequired} EP
                </p>
                <p className="mt-1 text-[10.5px] font-bold text-[#2E6B4B]">
                  {tier.level === 1
                    ? 'Basiswerte'
                    : `+${tier.bonusMaxHp} LP · +${tier.bonusAtk} ATK${tier.bonusDef > 0 ? ` · +${tier.bonusDef} DEF` : ''}`}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Capturable Cities & Bonuses */}
        <div className="mt-5">
          <h3 className="font-display flex items-center gap-1.5 text-sm font-bold text-[#2B231B]">
            <Castle className="h-4 w-4 text-[#255CA8]" />
            Städte einnehmen für Reichs-Boni
          </h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {CITY_ORDER.map((kind) => {
              const cfg = CITY_CONFIG[kind];
              return (
                <div
                  key={kind}
                  className="flex items-start gap-2.5 rounded-xl border border-[#E3D6BE] bg-[#F5EFE2] p-2.5"
                >
                  <span
                    className="mt-0.5 h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: cfg.badgeColor }}
                  />
                  <div>
                    <p className="text-xs font-bold text-[#2B231B]">
                      {cfg.name}{' '}
                      <span className="font-semibold text-[#8A5F14]">
                        ({cfg.shortBonus})
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#635544]">
                      {cfg.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 4: Terrain */}
        <div className="mt-5">
          <h3 className="font-display flex items-center gap-1.5 text-sm font-bold text-[#2B231B]">
            <Mountain className="h-4 w-4 text-[#5B7259]" />
            Gelände & Deckung
          </h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {TERRAIN_ORDER.map((t) => {
              const cfg = TERRAIN_CONFIG[t];
              return (
                <div
                  key={t}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E3D6BE] bg-[#F5EFE2] px-2.5 py-1.5 text-xs"
                >
                  <span
                    className="h-3 w-3 rounded-xs border"
                    style={{
                      backgroundColor: cfg.topColor,
                      borderColor: cfg.borderColor,
                    }}
                  />
                  <strong className="text-[#2B231B]">{cfg.name}:</strong>
                  <span className="text-[#5E503D]">{cfg.description}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E5D9C2] pt-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLaunchTutorial();
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#C99129] bg-[#FFF5D8] px-4 py-2.5 text-sm font-bold text-[#6E480A] transition-colors hover:bg-[#FDE9B2]"
          >
            <GraduationCap className="h-4 w-4 text-[#A66E14]" />
            Interaktives Kampf-Tutorial spielen
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-[#2B231B] px-5 py-2.5 text-sm font-bold text-[#FFF9EC] transition-colors hover:bg-[#3F3428]"
          >
            Verstanden
          </button>
        </div>
      </div>
    </div>
  );
};
