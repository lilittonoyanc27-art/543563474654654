import React, { useEffect, useRef } from 'react';
import {
  RotateCw,
  Keyboard,
  CheckCircle2,
  Coins,
  Eye,
  Lightbulb,
  Languages,
  Volume2,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import {
  SPANISH_ALPHABET,
  SPANISH_VOWELS,
  isSpanishLetter,
  normalizeSpanishLetter,
} from './audioAndUtils';
import { ClickToTranslate } from './ClickToTranslate';

interface LetterBoardProps {
  targetText: string;
  revealedLetters: Set<string>;
  showFullAnswer: boolean;
  lastRevealedLetter: string | null;
  categoryLabel: string;
  levelLabel: string;
  grammarPrompt?: {
    sentenceTemplate: string;
    infinitive: string;
    tense: string;
  } | null;
}

export const LetterBoard: React.FC<LetterBoardProps> = ({
  targetText,
  revealedLetters,
  showFullAnswer,
  lastRevealedLetter,
  categoryLabel,
  levelLabel,
  grammarPrompt,
}) => {
  const words = targetText.trim().split(/\s+/);

  return (
    <div className="relative rounded-2xl bg-gradient-to-b from-zinc-900/95 via-zinc-950/98 to-black border-2 border-amber-500/50 p-4 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
      {/* Subtle studio top gold strip */}
      <div
        className="absolute inset-x-10 -top-[2px] h-[3px] bg-gradient-to-r from-transparent via-amber-400 to-transparent"
        aria-hidden="true"
      />

      {/* Quiet unboxed metadata header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-zinc-800/90 text-xs sm:text-sm text-zinc-400">
        <div className="flex flex-wrap items-center gap-2">
          <ClickToTranslate spanish={categoryLabel} inline className="font-semibold text-amber-400" />
          <span aria-hidden="true">·</span>
          <span className="font-mono-num text-zinc-300">Nivel {levelLabel}</span>
          {grammarPrompt && (
            <>
              <span aria-hidden="true">·</span>
              <ClickToTranslate spanish={grammarPrompt.tense} inline className="text-orange-400 font-medium" />
            </>
          )}
        </div>
        <div className="font-mono-num text-zinc-400">
          {targetText.replace(/\s+/g, '').length} letras
        </div>
      </div>

      {/* Grammar sentence context when in Grammar Wheel */}
      {grammarPrompt && (
        <div className="mb-5 text-center px-3 py-3 rounded-xl bg-zinc-900/90 border border-orange-500/30">
          <div className="text-lg sm:text-2xl font-semibold text-zinc-100 tracking-wide">
            <ClickToTranslate
              spanish={grammarPrompt.sentenceTemplate}
              interactiveWords
              showSpeakButton
            />
          </div>
          <p className="mt-1 text-sm text-amber-300 font-medium">
            <ClickToTranslate spanish="Verbo en infinitivo" inline />:{' '}
            <ClickToTranslate
              spanish={grammarPrompt.infinitive}
              inline
              className="font-bold text-orange-400"
            />
          </p>
        </div>
      )}

      {/* Mechanical TV-Show Illuminated Tiles */}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 py-3 sm:py-5">
        {words.map((word, wIdx) => (
          <div key={`${word}-${wIdx}`} className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {Array.from(word).map((ch, cIdx) => {
              const letterCheck = isSpanishLetter(ch);
              const base = normalizeSpanishLetter(ch);
              const isOpen = !letterCheck || showFullAnswer || revealedLetters.has(base);
              const justFlipped =
                lastRevealedLetter !== null && base === normalizeSpanishLetter(lastRevealedLetter);

              if (!letterCheck) {
                return (
                  <span
                    key={`${wIdx}-${cIdx}`}
                    className="text-2xl sm:text-3xl font-bold text-amber-400 px-1 select-none"
                  >
                    {ch}
                  </span>
                );
              }

              return (
                <div
                  key={`${wIdx}-${cIdx}-${isOpen ? 'open' : 'closed'}`}
                  className={`relative w-10 h-12 sm:w-12 sm:h-14 md:w-14 md:h-16 rounded-lg flex items-center justify-center font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-wide select-none transition-all duration-200 ${
                    isOpen
                      ? `bg-gradient-to-b from-amber-100 via-amber-50 to-amber-200 text-zinc-950 border-2 border-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.35)] ${
                          justFlipped ? 'animate-tile-flip' : ''
                        }`
                      : 'bg-gradient-to-b from-zinc-800 via-zinc-900 to-zinc-950 text-transparent border-2 border-amber-500/35 shadow-inner'
                  }`}
                >
                  {isOpen ? (
                    <span>{ch.toUpperCase()}</span>
                  ) : (
                    <span
                      className="w-2.5 h-2.5 rounded-sm bg-amber-500/20 border border-amber-500/30"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

interface SpanishKeyboardProps {
  usedLetters: Set<string>;
  targetText: string;
  canChooseConsonant: boolean;
  canBuyVowel: boolean;
  vowelModeActive: boolean;
  freeLetterAvailable: boolean;
  disabled: boolean;
  onSelectLetter: (letter: string) => void;
}

export const SpanishKeyboard: React.FC<SpanishKeyboardProps> = ({
  usedLetters,
  targetText,
  canChooseConsonant,
  canBuyVowel,
  vowelModeActive,
  freeLetterAvailable,
  disabled,
  onSelectLetter,
}) => {
  const targetNormalizedSet = new Set(
    Array.from(targetText)
      .filter((ch) => isSpanishLetter(ch))
      .map((ch) => normalizeSpanishLetter(ch))
  );

  return (
    <div className="rounded-2xl bg-zinc-950/90 border border-zinc-800 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-zinc-400">
        <ClickToTranslate
          spanish="Teclado español (27 letras · incluye Ñ y acentos automáticos Á É Í Ó Ú Ü)"
          inline
          className="font-medium text-zinc-200"
        />
        <ClickToTranslate
          spanish={
            vowelModeActive
              ? 'Modo vocal activo: elige A, E, I, O o U'
              : freeLetterAvailable
              ? 'Letra gratis activa: elige cualquier letra'
              : canChooseConsonant
              ? 'Elige una consonante'
              : 'Gira la ruleta para desbloquear consonantes'
          }
          inline
          className="text-amber-400 font-medium"
        />
      </div>

      <div className="grid grid-cols-7 sm:grid-cols-9 gap-1.5 sm:gap-2">
        {SPANISH_ALPHABET.map((letter) => {
          const isVowel = SPANISH_VOWELS.has(letter);
          const isUsed = usedLetters.has(letter);
          const isCorrect = isUsed && targetNormalizedSet.has(letter);

          let isAllowed = false;
          if (!disabled && !isUsed) {
            if (freeLetterAvailable) {
              isAllowed = true;
            } else if (vowelModeActive) {
              isAllowed = isVowel;
            } else if (canChooseConsonant) {
              isAllowed = !isVowel;
            } else if (canBuyVowel && isVowel) {
              isAllowed = false; // User activates via "Comprar una vocal"
            }
          }

          return (
            <button
              key={letter}
              type="button"
              disabled={!isAllowed}
              onClick={() => onSelectLetter(letter)}
              className={`min-h-[44px] rounded-lg font-display text-lg sm:text-xl font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                isUsed
                  ? isCorrect
                    ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40 cursor-default'
                    : 'bg-zinc-900/60 text-zinc-600 border border-zinc-800/60 line-through cursor-default'
                  : isAllowed
                  ? isVowel
                    ? 'bg-gradient-to-b from-amber-500 to-orange-600 text-zinc-950 border border-amber-300 hover:brightness-110 active:scale-95 shadow-md cursor-pointer'
                    : 'bg-gradient-to-b from-zinc-800 to-zinc-900 text-zinc-100 border border-amber-500/45 hover:border-amber-400 hover:bg-zinc-800 active:scale-95 shadow cursor-pointer'
                  : isVowel
                  ? 'bg-zinc-900/80 text-amber-500/45 border border-amber-500/20 cursor-not-allowed'
                  : 'bg-zinc-900/60 text-zinc-500 border border-zinc-800/80 cursor-not-allowed'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface ActionButtonsBarProps {
  onSpin: () => void;
  onFocusLetter: () => void;
  onOpenGuessModal: () => void;
  onBuyVowel: () => void;
  onRevealAnswer: () => void;
  onHint: () => void;
  onTranslate: () => void;
  onListen: () => void;
  onNextRound: () => void;
  spinDisabled: boolean;
  chooseLetterReady: boolean;
  canBuyVowel: boolean;
  vowelModeActive: boolean;
  answerRevealed: boolean;
  isSolved: boolean;
  vowelCost: number;
}

export const ActionButtonsBar: React.FC<ActionButtonsBarProps> = ({
  onSpin,
  onFocusLetter,
  onOpenGuessModal,
  onBuyVowel,
  onRevealAnswer,
  onHint,
  onTranslate,
  onListen,
  onNextRound,
  spinDisabled,
  chooseLetterReady,
  canBuyVowel,
  vowelModeActive,
  answerRevealed,
  isSolved,
  vowelCost,
}) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
      {/* 1. Girar la ruleta */}
      <button
        type="button"
        onClick={onSpin}
        disabled={spinDisabled}
        className={`col-span-2 sm:col-span-1 min-h-[46px] px-4 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
          spinDisabled
            ? 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
            : 'bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 text-zinc-950 hover:brightness-110 active:scale-[0.98] shadow-[0_6px_24px_rgba(249,115,22,0.4)] cursor-pointer gold-glow-active'
        }`}
      >
        <RotateCw className="w-4 h-4 shrink-0" />
        <span>Girar la ruleta</span>
      </button>

      {/* 2. Elegir una letra */}
      <button
        type="button"
        onClick={onFocusLetter}
        disabled={isSolved}
        className={`min-h-[46px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
          chooseLetterReady && !isSolved
            ? 'bg-amber-500/20 text-amber-200 border-amber-400 hover:bg-amber-500/30 cursor-pointer'
            : 'bg-zinc-900 text-zinc-200 border-zinc-700 hover:border-amber-500/50 hover:text-amber-200 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed'
        }`}
      >
        <Keyboard className="w-4 h-4 shrink-0 text-amber-400" />
        <span>Elegir una letra</span>
      </button>

      {/* 3. Adivinar la palabra */}
      <button
        type="button"
        onClick={onOpenGuessModal}
        disabled={isSolved}
        className="min-h-[46px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 bg-zinc-900 text-zinc-100 border border-orange-500/55 hover:bg-orange-500/15 hover:border-orange-400 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
      >
        <CheckCircle2 className="w-4 h-4 shrink-0 text-orange-400" />
        <span>Adivinar la palabra</span>
      </button>

      {/* 4. Comprar una vocal */}
      <button
        type="button"
        onClick={onBuyVowel}
        disabled={!canBuyVowel || isSolved}
        className={`min-h-[46px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
          vowelModeActive
            ? 'bg-amber-500 text-zinc-950 border-amber-300 cursor-pointer'
            : canBuyVowel && !isSolved
            ? 'bg-zinc-900 text-amber-200 border-amber-500/45 hover:bg-amber-500/15 cursor-pointer'
            : 'bg-zinc-900/60 text-zinc-500 border-zinc-800 cursor-not-allowed'
        }`}
        title={`Cuesta ${vowelCost} puntos`}
      >
        <Coins className="w-4 h-4 shrink-0" />
        <span>Comprar una vocal</span>
      </button>

      {/* 5. Ver respuesta */}
      <button
        type="button"
        onClick={onRevealAnswer}
        className={`min-h-[46px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
          answerRevealed
            ? 'bg-amber-500/20 text-amber-200 border-amber-400'
            : 'bg-zinc-900 text-zinc-200 border-zinc-700 hover:border-zinc-500'
        }`}
      >
        <Eye className="w-4 h-4 shrink-0 text-amber-400" />
        <span>Ver respuesta</span>
      </button>

      {/* 6. Dame una pista */}
      <button
        type="button"
        onClick={onHint}
        className="min-h-[46px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 bg-zinc-900 text-zinc-200 border border-zinc-700 hover:border-amber-500/55 hover:text-amber-200 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        <Lightbulb className="w-4 h-4 shrink-0 text-yellow-400" />
        <span>Dame una pista</span>
      </button>

      {/* 7. Ver traducción */}
      <button
        type="button"
        onClick={onTranslate}
        className="min-h-[46px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 bg-zinc-900 text-zinc-200 border border-zinc-700 hover:border-orange-400/60 hover:text-orange-200 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
      >
        <Languages className="w-4 h-4 shrink-0 text-orange-400" />
        <span>Ver traducción</span>
      </button>

      {/* 8. Escuchar */}
      <button
        type="button"
        onClick={onListen}
        className="min-h-[46px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 bg-zinc-900 text-zinc-200 border border-zinc-700 hover:border-amber-400/60 hover:text-amber-200 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        <Volume2 className="w-4 h-4 shrink-0 text-amber-400" />
        <span>Escuchar</span>
      </button>

      {/* 9. Siguiente ronda */}
      <button
        type="button"
        onClick={onNextRound}
        className={`min-h-[46px] px-4 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
          isSolved
            ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-zinc-950 border-amber-300 shadow-lg hover:brightness-110'
            : 'bg-zinc-900 text-zinc-200 border-zinc-700 hover:border-amber-400'
        }`}
      >
        {isSolved ? <Sparkles className="w-4 h-4 shrink-0" /> : <ArrowRight className="w-4 h-4 shrink-0 text-amber-400" />}
        <span>Siguiente ronda</span>
      </button>
    </div>
  );
};

// Celebratory Gold & Orange Stadium Confetti Overlay
export const VictoryConfetti: React.FC<{ active: boolean }> = ({ active }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#fbbf24', '#f97316', '#fde047', '#ffffff', '#ea580c', '#d97706'];
    const particles = Array.from({ length: 130 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.4,
      vx: (Math.random() - 0.5) * 4.5,
      vy: 2.5 + Math.random() * 4.2,
      size: 6 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.22,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let rafId = 0;
    let frames = 0;

    const tick = () => {
      frames += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.rot += p.vRot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      });

      if (frames < 210) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-50 pointer-events-none"
      aria-hidden="true"
    />
  );
};
