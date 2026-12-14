import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Languages,
  Lightbulb,
  Volume2,
  Sparkles,
  Keyboard,
  ListChecks,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { GrammarTask, WheelSector } from './types';
import { getQuizOptionsForTask, lookupArmenian } from './grammarAndConvData';
import {
  getRandomFriendlyMessage,
  normalizeFullGuess,
  soundEngine,
  speakSpanish,
} from './audioAndUtils';
import { ClickToTranslate } from './ClickToTranslate';

interface TenseQuizModalProps {
  open: boolean;
  task: GrammarTask | null;
  sector: WheelSector | null;
  playerName: string;
  onComplete: (passed: boolean) => void;
}

export const TenseQuizModal: React.FC<TenseQuizModalProps> = ({
  open,
  task,
  sector,
  playerName,
  onComplete,
}) => {
  const [options, setOptions] = useState<string[]>([]);
  const [inputMode, setInputMode] = useState<'CHOICE' | 'WRITE'>('CHOICE');
  const [typedAnswer, setTypedAnswer] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [wrongOptions, setWrongOptions] = useState<Set<string>>(new Set());
  const [status, setStatus] = useState<'PENDING' | 'CORRECT' | 'WRONG'>('PENDING');
  const [friendlyNote, setFriendlyNote] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showAllTranslations, setShowAllTranslations] = useState(false);
  const [openOptionTranslations, setOpenOptionTranslations] = useState<Record<string, boolean>>({});
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (open && task) {
      setOptions(getQuizOptionsForTask(task));
      setInputMode('CHOICE');
      setTypedAnswer('');
      setSelectedOption(null);
      setWrongOptions(new Set());
      setStatus('PENDING');
      setFriendlyNote('');
      setShowHint(false);
      setShowAllTranslations(false);
      setOpenOptionTranslations({});
      setAttempts(0);
    }
  }, [open, task]);

  if (!open || !task || !sector) return null;

  const evaluateAnswer = (candidate: string) => {
    const isCorrect = normalizeFullGuess(candidate) === normalizeFullGuess(task.answer);

    if (isCorrect) {
      setStatus('CORRECT');
      soundEngine.playLetterReveal(3);
      speakSpanish(task.fullSentenceEs);
    } else {
      soundEngine.playMiss();
      setWrongOptions((prev) => new Set(prev).add(candidate));
      setSelectedOption(null);
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      setFriendlyNote(getRandomFriendlyMessage());
      if (nextAttempts >= 2) {
        setStatus('WRONG');
      }
    }
  };

  const handleSubmitTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedAnswer.trim() || status !== 'PENDING') return;
    evaluateAnswer(typedAnswer);
  };

  const handleOptionCardClick = (opt: string) => {
    if (status !== 'PENDING' || wrongOptions.has(opt)) return;
    // Clicking the Spanish option ALWAYS opens its Eastern Armenian translation AND selects it
    setOpenOptionTranslations((prev) => ({ ...prev, [opt]: true }));
    setSelectedOption(opt);
  };

  const toggleOptionHy = (e: React.MouseEvent, opt: string) => {
    e.stopPropagation();
    setOpenOptionTranslations((prev) => ({ ...prev, [opt]: !prev[opt] }));
  };

  const handleToggleAllTranslations = () => {
    const next = !showAllTranslations;
    setShowAllTranslations(next);
    const updated: Record<string, boolean> = {};
    options.forEach((opt) => {
      updated[opt] = next;
    });
    setOpenOptionTranslations(updated);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-zinc-950 border-2 border-amber-500/60 p-5 sm:p-7 shadow-[0_25px_80px_rgba(0,0,0,0.92)] space-y-5 my-auto">
        {/* Header with landed sector prize */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-zinc-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="font-bold text-orange-400">{playerName}</span>
              <span aria-hidden="true">·</span>
              <ClickToTranslate spanish={sector.label} armenian={sector.armenianLabel} inline className="font-bold text-amber-300" />
              <span aria-hidden="true">·</span>
              <ClickToTranslate spanish={task.tense} inline className="text-zinc-200 font-semibold" />
            </div>
            <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-amber-300 mt-1">
              <ClickToTranslate spanish="Quiz de tiempos verbales" inline />
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              <ClickToTranslate spanish="Haz clic en cualquier palabra en español para ver su traducción al armenio." inline />
            </p>
          </div>

          <button
            type="button"
            onClick={() => speakSpanish(task.sentenceTemplate.replace('___', task.infinitive))}
            className="px-3 py-2 rounded-lg text-xs font-semibold bg-zinc-900 text-amber-200 border border-zinc-700 hover:border-amber-400 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-amber-400" />
            <span>Escuchar</span>
          </button>
        </div>

        {/* Main Fill-in-the-blank Sentence Box (Word-by-word clickable for Armenian!) */}
        <div className="rounded-xl bg-zinc-900/90 border border-orange-500/35 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <ClickToTranslate
              spanish="Verbo en infinitivo"
              inline
              className="text-zinc-400 font-medium"
            />
            <ClickToTranslate
              spanish={task.infinitive}
              armenian={lookupArmenian(task.infinitive)}
              inline
              showSpeakButton
              defaultOpen={showAllTranslations}
              className="font-display text-xl font-bold text-orange-400"
            />
          </div>

          <div className="text-xl sm:text-2xl font-bold text-zinc-50 leading-relaxed">
            <ClickToTranslate
              spanish={status === 'PENDING' ? task.sentenceTemplate : task.fullSentenceEs}
              armenian={task.fullSentenceHy}
              interactiveWords
              showSpeakButton
              defaultOpen={showAllTranslations}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800/80">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowHint((p) => !p)}
                className="text-xs font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5 text-yellow-400" />
                <span>{showHint ? 'Ocultar pista' : 'Dame una pista'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleAllTranslations}
                className="text-xs font-semibold text-orange-300 hover:text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5 text-orange-400" />
                <span>{showAllTranslations ? 'Ocultar traducción' : 'Ver traducción'}</span>
              </button>
            </div>

            {/* Toggle between Quiz Options & Fill-in typing */}
            {status === 'PENDING' && (
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-zinc-950 border border-zinc-800">
                <button
                  type="button"
                  onClick={() => setInputMode('CHOICE')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    inputMode === 'CHOICE'
                      ? 'bg-amber-500 text-zinc-950 font-bold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <ListChecks className="w-3.5 h-3.5" />
                  <span>Elegir opción</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('WRITE')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    inputMode === 'WRITE'
                      ? 'bg-amber-500 text-zinc-950 font-bold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Escribir respuesta</span>
                </button>
              </div>
            )}
          </div>

          {showHint && (
            <div className="text-xs sm:text-sm text-amber-200 bg-zinc-950/80 border border-amber-500/30 rounded-lg p-3">
              <ClickToTranslate
                spanish={task.hintEs}
                armenian={task.hintHy}
                interactiveWords
                defaultOpen={showAllTranslations}
              />
            </div>
          )}
        </div>

        {/* Friendly retry message after 1st wrong attempt */}
        {status === 'PENDING' && attempts === 1 && friendlyNote && (
          <div className="rounded-xl bg-orange-950/45 border border-orange-500/45 px-4 py-2.5 text-sm text-orange-200 flex items-center gap-2">
            <RotateCcw className="w-4 h-4 shrink-0 text-orange-400" />
            <ClickToTranslate
              spanish={`${friendlyNote} Tienes una oportunidad más.`}
              armenian="Լավ փորձ էր։ Եվս մեկ հնարավորություն ունես։"
              inline
            />
          </div>
        )}

        {/* Answer Area: 4-Option Quiz OR Fill-in Text Input */}
        {status === 'PENDING' && inputMode === 'CHOICE' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {options.map((opt) => {
                const wasWrongChoice = wrongOptions.has(opt);
                const isSelected = selectedOption === opt;
                const isHyOpen = !!openOptionTranslations[opt];
                return (
                  <div
                    key={opt}
                    className={`rounded-xl border transition-all overflow-hidden ${
                      wasWrongChoice
                        ? 'bg-zinc-900/50 border-rose-500/40 opacity-65'
                        : isSelected
                        ? 'bg-amber-950/30 border-amber-400 ring-1 ring-amber-400/60 shadow-lg'
                        : 'bg-zinc-900 border-zinc-700 hover:border-amber-400/80'
                    }`}
                  >
                    <div className="flex items-stretch">
                      <button
                        type="button"
                        disabled={wasWrongChoice}
                        onClick={() => handleOptionCardClick(opt)}
                        className="flex-1 px-4 py-3.5 text-left font-bold text-base text-zinc-100 hover:text-amber-300 transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center justify-between gap-2"
                      >
                        <span className="underline decoration-dotted decoration-amber-400/35 underline-offset-4">
                          {opt}
                        </span>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => toggleOptionHy(e, opt)}
                        title="Ver traducción al armenio"
                        className={`px-3 border-l border-zinc-800 transition-colors flex items-center justify-center cursor-pointer ${
                          isHyOpen
                            ? 'text-amber-300 bg-amber-500/15'
                            : 'text-zinc-400 hover:text-amber-300 hover:bg-zinc-800/70'
                        }`}
                      >
                        <Languages className="w-4 h-4" />
                      </button>
                    </div>
                    {isHyOpen && (
                      <div className="px-4 py-2 bg-zinc-950 border-t border-amber-500/25 text-xs sm:text-sm text-amber-200 flex items-center gap-2">
                        <Languages className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                        <span>{lookupArmenian(opt)}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={!selectedOption}
                onClick={() => selectedOption && evaluateAnswer(selectedOption)}
                className={`px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 whitespace-nowrap transition-all ${
                  selectedOption
                    ? 'bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 text-zinc-950 hover:brightness-110 cursor-pointer shadow-lg'
                    : 'bg-zinc-900 text-zinc-500 border border-zinc-800 cursor-not-allowed'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {selectedOption ? `Comprobar: ${selectedOption}` : 'Comprobar respuesta'}
                </span>
              </button>
            </div>
          </div>
        )}

        {status === 'PENDING' && inputMode === 'WRITE' && (
          <form onSubmit={handleSubmitTyped} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              autoFocus
              value={typedAnswer}
              onChange={(e) => setTypedAnswer(e.target.value)}
              placeholder={`Conjuga "${task.infinitive}" aquí...`}
              className="flex-1 px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-700 text-base font-semibold text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950 hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Comprobar</span>
            </button>
          </form>
        )}

        {/* Result & Grammar Explanation Panel */}
        {status !== 'PENDING' && (
          <div
            className={`rounded-xl p-4 sm:p-5 border space-y-3 ${
              status === 'CORRECT'
                ? 'bg-emerald-950/45 border-emerald-500/50'
                : 'bg-orange-950/35 border-orange-500/45'
            }`}
          >
            <div className="flex items-center gap-2">
              {status === 'CORRECT' ? (
                <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
              ) : (
                <Lightbulb className="w-5 h-5 text-orange-300 shrink-0" />
              )}
              <p className="font-display text-2xl font-extrabold text-amber-300">
                {status === 'CORRECT' ? (
                  <ClickToTranslate
                    spanish="¡Respuesta correcta! (+100 puntos extra)"
                    armenian="Ճիշտ պատասխան է։ (+100 լրացուցիչ միավոր)"
                    inline
                  />
                ) : (
                  <ClickToTranslate
                    spanish={`${friendlyNote || '¡Buen intento!'} La forma correcta es: ${task.answer}`}
                    armenian={`Լավ փորձ էր։ Ճիշտ ձևն է՝ ${task.answer} (${task.answerHy})`}
                    inline
                  />
                )}
              </p>
            </div>

            <div className="text-sm text-zinc-200 space-y-1.5">
              <p className="font-semibold text-zinc-100">
                <ClickToTranslate
                  spanish={task.fullSentenceEs}
                  armenian={task.fullSentenceHy}
                  interactiveWords
                  showSpeakButton
                  defaultOpen
                />
              </p>
              <ClickToTranslate
                spanish={task.explanationEs}
                armenian={task.explanationHy}
                interactiveWords
                className="text-xs sm:text-sm text-zinc-300"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => onComplete(status === 'CORRECT')}
                className="px-6 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 text-zinc-950 hover:brightness-110 flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-lg"
              >
                <span>
                  {status === 'CORRECT' ? 'Continuar al tablero' : 'Seguir jugando'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
