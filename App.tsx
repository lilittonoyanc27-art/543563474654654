import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Music,
  Maximize2,
  Minimize2,
  Shuffle,
  Timer,
  Trophy,
  ShieldCheck,
  HelpCircle,
  X,
  Sparkles,
  Users,
  BookOpen,
  Flame,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  AppSection,
  CopaProgress,
  DifficultyLevel,
  GameMode,
  GrammarTask,
  GrammarTense,
  PlayerState,
  RoundHistoryEntry,
  SecretChallenge,
  WheelSector,
  WordItem,
} from './types';
import { CATEGORIES } from './vocabPart1';
import {
  ALL_BASE_WORDS,
  COPA_STAGES,
  GRAMMAR_TASKS,
  getConversationForWord,
} from './grammarAndConvData';
import {
  SPANISH_ALPHABET,
  SPANISH_VOWELS,
  countLetterOccurrences,
  getRandomFriendlyMessage,
  getUniqueTargetLetters,
  isWordSolved,
  loadBestScore,
  loadCopaProgress,
  loadCustomWords,
  loadHistory,
  normalizeFullGuess,
  saveBestScore,
  saveCopaProgress,
  saveCustomWords,
  saveHistory,
  shuffleArray,
  soundEngine,
  speakSpanish,
  DEFAULT_COPA_PROGRESS,
} from './audioAndUtils';
import { Wheel3D } from './Wheel3D';
import {
  ActionButtonsBar,
  LetterBoard,
  SpanishKeyboard,
  VictoryConfetti,
} from './GameBoardAndKeyboard';
import { CopaRazView, PenaltyShootoutModal } from './PenaltyAndCopa';
import {
  ConversationRoundPanel,
  SecretWordStudio,
  TeacherPanelView,
} from './ConversationAndSecret';
import { ClickToTranslate } from './ClickToTranslate';
import { TenseQuizModal } from './TenseQuizModal';

const STADIUM_BG = '/src/assets/images/stadium_backdrop_1797237257228.jpg';
const VOWEL_COST = 150;

const GAME_MODES: { id: GameMode; label: string }[] = [
  { id: 'RAZ_VS_PROFESORA', label: 'RAZ VS PROFESORA' },
  { id: 'RAZ_VS_ORDENADOR', label: 'RAZ VS ORDENADOR' },
  { id: 'INDIVIDUAL', label: 'MODO INDIVIDUAL' },
  { id: 'EQUIPO', label: 'MODO EQUIPO' },
];

const GRAMMAR_TENSES: ('Todos' | GrammarTense)[] = [
  'Pretérito indefinido',
  'Presente',
  'Pretérito perfecto',
  'Pretérito imperfecto',
  'Pretérito pluscuamperfecto',
  'Futuro simple',
  'Condicional simple',
  'Todos',
];

function createPlayersForMode(mode: GameMode): PlayerState[] {
  switch (mode) {
    case 'RAZ_VS_PROFESORA':
      return [
        { id: 'raz', name: 'Raz', isBot: false, score: 0, goals: 0, comodines: 1, doubleNext: false, roundsWon: 0 },
        { id: 'prof', name: 'Profesora', isBot: false, score: 0, goals: 0, comodines: 1, doubleNext: false, roundsWon: 0 },
      ];
    case 'RAZ_VS_ORDENADOR':
      return [
        { id: 'raz', name: 'Raz', isBot: false, score: 0, goals: 0, comodines: 1, doubleNext: false, roundsWon: 0 },
        { id: 'cpu', name: 'Ordenador', isBot: true, score: 0, goals: 0, comodines: 0, doubleNext: false, roundsWon: 0 },
      ];
    case 'EQUIPO':
      return [
        { id: 'team', name: 'Equipo RAZ 7 + Profesora', isBot: false, score: 0, goals: 0, comodines: 2, doubleNext: false, roundsWon: 0 },
      ];
    case 'INDIVIDUAL':
    default:
      return [
        { id: 'raz', name: 'Raz 7', isBot: false, score: 0, goals: 0, comodines: 1, doubleNext: false, roundsWon: 0 },
      ];
  }
}

export default function App() {
  // Navigation & Mode
  const [section, setSection] = useState<AppSection>('RULETA');
  const [gameMode, setGameMode] = useState<GameMode>('RAZ_VS_PROFESORA');
  const [players, setPlayers] = useState<PlayerState[]>(() => createPlayersForMode('RAZ_VS_PROFESORA'));
  const [activePlayerIdx, setActivePlayerIdx] = useState<number>(0);

  // Filters & Deck
  const [selectedCategory, setSelectedCategory] = useState<string>('futbol');
  const [selectedLevel, setSelectedLevel] = useState<'Todos' | DifficultyLevel>('Todos');
  const [selectedTense, setSelectedTense] = useState<'Todos' | GrammarTense>('Pretérito indefinido');
  const [customWords, setCustomWords] = useState<WordItem[]>(() => loadCustomWords());
  const [history, setHistory] = useState<RoundHistoryEntry[]>(() => loadHistory());
  const [copaProgress, setCopaProgress] = useState<CopaProgress>(() => loadCopaProgress());
  const [bestScore, setBestScore] = useState<number>(() => loadBestScore());

  // Active Play State
  const [wordDeck, setWordDeck] = useState<WordItem[]>(() =>
    ALL_BASE_WORDS.filter((w) => w.categoryId === 'futbol')
  );
  const [wordCursor, setWordCursor] = useState<number>(0);
  const [activeWordOverride, setActiveWordOverride] = useState<WordItem | null>(null);
  const [secretAuthorLabel, setSecretAuthorLabel] = useState<string | null>(null);
  const [isCopaMatchActive, setIsCopaMatchActive] = useState<boolean>(false);

  // Grammar Deck
  const [grammarDeck, setGrammarDeck] = useState<GrammarTask[]>(() =>
    GRAMMAR_TASKS.filter((g) => g.tense === 'Pretérito indefinido')
  );
  const [grammarCursor, setGrammarCursor] = useState<number>(0);
  const [activeGrammarOverride, setActiveGrammarOverride] = useState<GrammarTask | null>(null);

  // Wheel & Round Mechanics
  const [spinning, setSpinning] = useState<boolean>(false);
  const [spinTriggerCount, setSpinTriggerCount] = useState<number>(0);
  const [currentSector, setCurrentSector] = useState<WheelSector | null>(null);
  const [canPickConsonant, setCanPickConsonant] = useState<boolean>(false);
  const [freeLetterActive, setFreeLetterActive] = useState<boolean>(false);
  const [vowelModeActive, setVowelModeActive] = useState<boolean>(false);
  const [usedLetters, setUsedLetters] = useState<Set<string>>(new Set());
  const [lastRevealedLetter, setLastRevealedLetter] = useState<string | null>(null);

  // Visibility Toggles (Answer NEVER revealed until clicked or solved!)
  const [isSolved, setIsSolved] = useState<boolean>(false);
  const [answerManuallyShown, setAnswerManuallyShown] = useState<boolean>(false);
  const [hintShown, setHintShown] = useState<boolean>(false);
  const [translationShown, setTranslationShown] = useState<boolean>(false);
  const [confettiActive, setConfettiActive] = useState<boolean>(false);
  const [showRules, setShowRules] = useState<boolean>(false);

  // Feedback Banner
  const [feedbackBanner, setFeedbackBanner] = useState<{
    textEs: string;
    textHy?: string;
    tone: 'gold' | 'success' | 'friendly';
  }>({
    textEs: '¡Bienvenido al plató! Gira la ruleta para comenzar la ronda.',
    textHy: 'Բարի գալուստ ստուդիա։ Պտտի՛ր անիվը՝ փուլը սկսելու համար։',
    tone: 'gold',
  });

  // Modals: Full Word Guess & Penalty Shootout
  const [guessModalOpen, setGuessModalOpen] = useState<boolean>(false);
  const [guessInput, setGuessInput] = useState<string>('');
  const [penaltyModal, setPenaltyModal] = useState<{
    open: boolean;
    reason: 'WHEEL' | 'COPA_WORD' | 'PRACTICE';
    titleEs: string;
    subtitleEs: string;
  }>({
    open: false,
    reason: 'WHEEL',
    titleEs: '¡PENALTI DECISIVO!',
    subtitleEs: 'Elige una esquina de la portería y dispara con fuerza.',
  });

  // Preferences: Audio, Music, Timer, Fullscreen, Post-Spin Verb Tense Quiz
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);
  const [timerEnabled, setTimerEnabled] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [tenseQuizEnabled, setTenseQuizEnabled] = useState<boolean>(true);
  const [pendingQuiz, setPendingQuiz] = useState<{
    open: boolean;
    task: GrammarTask | null;
    sector: WheelSector | null;
  }>({ open: false, task: null, sector: null });
  const quizIndexRef = useRef<number>(0);

  const keyboardSectionRef = useRef<HTMLDivElement | null>(null);
  const botTimeoutRef = useRef<number | null>(null);

  // Derived active word / grammar task
  const isGrammarPlay = section === 'GRAMATICA';

  const currentWordItem: WordItem = useMemo(() => {
    if (activeWordOverride) return activeWordOverride;
    if (wordDeck.length > 0) return wordDeck[wordCursor % wordDeck.length];
    return ALL_BASE_WORDS[0];
  }, [activeWordOverride, wordDeck, wordCursor]);

  const currentGrammarTask: GrammarTask = useMemo(() => {
    if (activeGrammarOverride) return activeGrammarOverride;
    if (grammarDeck.length > 0) return grammarDeck[grammarCursor % grammarDeck.length];
    return GRAMMAR_TASKS[0];
  }, [activeGrammarOverride, grammarDeck, grammarCursor]);

  const activeTargetText = isGrammarPlay ? currentGrammarTask.answer : currentWordItem.word;
  const activeCategoryName = useMemo(() => {
    if (isGrammarPlay) return `La Ruleta Gramatical · ${currentGrammarTask.tense}`;
    if (activeWordOverride?.isCustom && secretAuthorLabel) {
      return `${secretAuthorLabel} · ${activeWordOverride.categoryId}`;
    }
    const found = CATEGORIES.find((c) => c.id === currentWordItem.categoryId);
    return found ? found.nameEs : currentWordItem.categoryId;
  }, [isGrammarPlay, currentGrammarTask, activeWordOverride, secretAuthorLabel, currentWordItem]);

  const activeLevel: DifficultyLevel = isGrammarPlay
    ? currentGrammarTask.level
    : currentWordItem.level;

  const activePlayer = players[activePlayerIdx] || players[0];

  const conversationQuestions = useMemo(
    () => getConversationForWord(currentWordItem),
    [currentWordItem]
  );

  // Sync audio toggles
  useEffect(() => {
    soundEngine.setSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);

  useEffect(() => {
    soundEngine.setMusicEnabled(musicEnabled);
    return () => {
      soundEngine.setMusicEnabled(false);
    };
  }, [musicEnabled]);

  // Listen for fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Optional 30-second countdown timer
  useEffect(() => {
    if (
      !timerEnabled ||
      isSolved ||
      spinning ||
      pendingQuiz.open ||
      (section !== 'RULETA' && section !== 'GRAMATICA')
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          soundEngine.playMiss();
          setFeedbackBanner({
            textEs: '¡Se acabó el tiempo! ¡Sigue jugando, capitán!',
            textHy: 'Ժամանակն ավարտվեց։ Շարունակի՛ր խաղալ, ավա՛գ։',
            tone: 'friendly',
          });
          if (players.length > 1) {
            setActivePlayerIdx((idx) => (idx + 1) % players.length);
            setCanPickConsonant(false);
            setVowelModeActive(false);
            setFreeLetterActive(false);
          }
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerEnabled, isSolved, spinning, pendingQuiz.open, section, players.length]);

  const resetRoundBoardState = useCallback((welcomeText?: string, welcomeHy?: string) => {
    setUsedLetters(new Set());
    setLastRevealedLetter(null);
    setCurrentSector(null);
    setCanPickConsonant(false);
    setFreeLetterActive(false);
    setVowelModeActive(false);
    setIsSolved(false);
    setAnswerManuallyShown(false);
    setHintShown(false);
    setTranslationShown(false);
    setConfettiActive(false);
    setTimeLeft(30);
    setFeedbackBanner({
      textEs: welcomeText || '¡Nueva ronda lista! Pulsa «Girar la ruleta» para empezar.',
      textHy: welcomeHy || 'Նոր փուլը պատրաստ է։ Սեղմիր «Պտտել անիվը»՝ սկսելու համար։',
      tone: 'gold',
    });
  }, []);

  // Rebuild vocabulary deck when category or level changes
  const rebuildWordDeck = useCallback(
    (catId: string, level: 'Todos' | DifficultyLevel, doShuffle = false) => {
      const pool = catId === 'custom'
        ? customWords
        : catId === 'ALL'
        ? [...ALL_BASE_WORDS, ...customWords]
        : ALL_BASE_WORDS.filter((w) => w.categoryId === catId);

      const levelFiltered =
        level === 'Todos' ? pool : pool.filter((w) => w.level === level);
      const finalPool = levelFiltered.length > 0 ? levelFiltered : pool.length > 0 ? pool : ALL_BASE_WORDS;
      const ordered = doShuffle ? shuffleArray(finalPool) : finalPool;
      setWordDeck(ordered);
      setWordCursor(0);
      setActiveWordOverride(null);
      setSecretAuthorLabel(null);
      setIsCopaMatchActive(false);
      resetRoundBoardState();
    },
    [customWords, resetRoundBoardState]
  );

  // Rebuild grammar deck when tense or level changes
  const rebuildGrammarDeck = useCallback(
    (tense: 'Todos' | GrammarTense, level: 'Todos' | DifficultyLevel, doShuffle = false) => {
      const tensePool =
        tense === 'Todos' ? GRAMMAR_TASKS : GRAMMAR_TASKS.filter((g) => g.tense === tense);
      const filtered =
        level === 'Todos' ? tensePool : tensePool.filter((g) => g.level === level);
      const finalPool = filtered.length > 0 ? filtered : tensePool;
      setGrammarDeck(doShuffle ? shuffleArray(finalPool) : finalPool);
      setGrammarCursor(0);
      setActiveGrammarOverride(null);
      resetRoundBoardState(
        '¡La Ruleta Gramatical está lista! Gira la ruleta y descubre el verbo conjugado.',
        'Քերականական անիվը պատրաստ է։ Պտտիր անիվը և բացահայտիր խոնարհված բայը։'
      );
    },
    [resetRoundBoardState]
  );

  // Mode Switch
  const handleSelectGameMode = (mode: GameMode) => {
    setGameMode(mode);
    setPlayers(createPlayersForMode(mode));
    setActivePlayerIdx(0);
    resetRoundBoardState(
      `Modo activado: ${GAME_MODES.find((m) => m.id === mode)?.label}. ¡A jugar!`,
      'Ռեժիմն ակտիվացված է։ Սկսեցի՛նք խաղը։'
    );
  };

  // Trigger Victory Celebration & Record History
  const completeRoundWin = useCallback(
    (winnerIdx: number, bonusPoints = 350) => {
      const winner = players[winnerIdx] || players[0];
      const earned = winner.doubleNext ? bonusPoints * 2 : bonusPoints;

      setPlayers((prev) =>
        prev.map((p, i) => {
          if (i !== winnerIdx) return p;
          const nextScore = p.score + earned;
          saveBestScore(nextScore);
          setBestScore((b) => Math.max(b, nextScore));
          return {
            ...p,
            score: nextScore,
            roundsWon: p.roundsWon + 1,
            doubleNext: false,
          };
        })
      );

      setIsSolved(true);
      setCanPickConsonant(false);
      setVowelModeActive(false);
      setFreeLetterActive(false);
      setConfettiActive(true);
      soundEngine.playVictory();
      speakSpanish(isGrammarPlay ? currentGrammarTask.fullSentenceEs : activeTargetText);

      // Save round history in localStorage
      const newEntry: RoundHistoryEntry = {
        id: `hist_${Date.now()}`,
        timestamp: Date.now(),
        word: activeTargetText,
        category: activeCategoryName,
        mode: gameMode,
        section: isCopaMatchActive
          ? 'COPA'
          : secretAuthorLabel
          ? 'SECRETA'
          : isGrammarPlay
          ? 'GRAMATICA'
          : 'RULETA',
        winner: winner.name,
        pointsEarned: earned,
        level: activeLevel,
      };
      setHistory((prev) => {
        const updated = [newEntry, ...prev];
        saveHistory(updated);
        return updated;
      });

      setFeedbackBanner({
        textEs: `¡VICTORIA DE ${winner.name.toUpperCase()}! Palabra resuelta (+${earned} pts).`,
        textHy: `ՀԱՂԹԱՆԱԿ՝ ${winner.name}։ Բառը գուշակված է (+${earned} միավոր)։`,
        tone: 'success',
      });

      // If this round is part of La Copa RAZ 7, trigger goal penalty chance!
      if (isCopaMatchActive) {
        window.setTimeout(() => {
          setPenaltyModal({
            open: true,
            reason: 'COPA_WORD',
            titleEs: '¡OPORTUNIDAD DE GOL EN LA COPA RAZ 7!',
            subtitleEs: 'Has adivinado la palabra. ¡Lanza el penalti para marcar un gol para tu equipo!',
          });
        }, 900);
      }
    },
    [
      players,
      isGrammarPlay,
      currentGrammarTask.fullSentenceEs,
      activeTargetText,
      activeCategoryName,
      gameMode,
      isCopaMatchActive,
      secretAuthorLabel,
      activeLevel,
    ]
  );

  // Advance turn when player misses
  const passTurn = useCallback(
    (friendlyMsg?: string) => {
      const msg = friendlyMsg || getRandomFriendlyMessage();
      setCanPickConsonant(false);
      setVowelModeActive(false);
      setFreeLetterActive(false);
      setTimeLeft(30);

      if (players.length > 1) {
        const nextIdx = (activePlayerIdx + 1) % players.length;
        setActivePlayerIdx(nextIdx);
        setFeedbackBanner({
          textEs: `${msg} Ahora es el turno de ${players[nextIdx].name}.`,
          textHy: `Այժմ ${players[nextIdx].name}-ի հերթն է։`,
          tone: 'friendly',
        });
      } else {
        setFeedbackBanner({
          textEs: `${msg} Gira la ruleta de nuevo.`,
          textHy: 'Կրկին պտտի՛ր անիվը։',
          tone: 'friendly',
        });
      }
    },
    [players, activePlayerIdx]
  );

  // Apply landed sector reward (called directly for bots / Pierdes el turno, or after solving the post-spin verb tense quiz)
  const applySectorEffect = useCallback(
    (sector: WheelSector) => {
      setCurrentSector(sector);
      setTimeLeft(30);

      const currentPlayer = players[activePlayerIdx] || players[0];

      if (sector.type === 'PIERDES_TURNO') {
        if (currentPlayer.comodines > 0) {
          soundEngine.playBonus();
          setPlayers((prev) =>
            prev.map((p, idx) =>
              idx === activePlayerIdx ? { ...p, comodines: p.comodines - 1 } : p
            )
          );
          setCanPickConsonant(true);
          setFeedbackBanner({
            textEs: '¡Tu Comodín te salvó de «Pierdes el turno»! Elige una consonante.',
            textHy: 'Քո Ջոկերը փրկեց քեզ հերթը կորցնելուց։ Ընտրիր բաղաձայն։',
            tone: 'gold',
          });
        } else {
          soundEngine.playMiss();
          passTurn('Pierdes el turno. ¡Ánimo, capitán!');
        }
        return;
      }

      if (sector.type === 'PREMIO_SORPRESA') {
        soundEngine.playBonus();
        setPlayers((prev) =>
          prev.map((p, idx) =>
            idx === activePlayerIdx ? { ...p, score: p.score + 400 } : p
          )
        );
        setCanPickConsonant(true);
        setFeedbackBanner({
          textEs: '¡Premio sorpresa! +400 puntos extra. Ahora elige una consonante.',
          textHy: 'Անակնկալ մրցանակ։ +400 միավոր։ Հիմա ընտրիր բաղաձայն։',
          tone: 'gold',
        });
        return;
      }

      if (sector.type === 'DOBLE') {
        soundEngine.playBonus();
        setPlayers((prev) =>
          prev.map((p, idx) =>
            idx === activePlayerIdx ? { ...p, doubleNext: true } : p
          )
        );
        setCanPickConsonant(true);
        setFeedbackBanner({
          textEs: '¡Doble puntuación activada (x2)! Elige una consonante.',
          textHy: 'Կրկնակի միավորը ակտիվացված է (x2)։ Ընտրիր բաղաձայն։',
          tone: 'gold',
        });
        return;
      }

      if (sector.type === 'COMODIN') {
        soundEngine.playBonus();
        setPlayers((prev) =>
          prev.map((p, idx) =>
            idx === activePlayerIdx ? { ...p, comodines: p.comodines + 1 } : p
          )
        );
        setCanPickConsonant(true);
        setFeedbackBanner({
          textEs: '¡Comodín conseguido! Te protegerá en un fallo. Elige una consonante.',
          textHy: 'Ջոկեր շահեցիր։ Այն կպաշտպանի քեզ սխալից։ Ընտրիր բաղաձայն։',
          tone: 'gold',
        });
        return;
      }

      if (sector.type === 'LETRA_GRATIS') {
        soundEngine.playBonus();
        // Automatically open one hidden letter AND allow picking another
        const needed = getUniqueTargetLetters(activeTargetText).filter((l) => !usedLetters.has(l));
        if (needed.length > 0) {
          const autoLetter = needed[0];
          const nextUsed = new Set(usedLetters);
          nextUsed.add(autoLetter);
          setUsedLetters(nextUsed);
          setLastRevealedLetter(autoLetter);
          soundEngine.playLetterReveal(1);
          if (isWordSolved(activeTargetText, nextUsed)) {
            completeRoundWin(activePlayerIdx, 400);
            return;
          }
          setFreeLetterActive(true);
          setFeedbackBanner({
            textEs: `¡Letra gratis! Se abrió la "${autoLetter}" y además puedes elegir cualquier letra.`,
            textHy: `Անվճար տառ։ Բացվեց «${autoLetter}»-ն, և կարող ես ընտրել ցանկացած տառ։`,
            tone: 'gold',
          });
        } else {
          setFreeLetterActive(true);
        }
        return;
      }

      if (sector.type === 'PISTA_ESPECIAL') {
        soundEngine.playBonus();
        setHintShown(true);
        setCanPickConsonant(true);
        setFeedbackBanner({
          textEs: '¡Pista especial desbloqueada! Léela abajo y elige una consonante.',
          textHy: 'Հատուկ հուշումը բացվեց։ Կարդա ներքևում և ընտրիր բաղաձայն։',
          tone: 'gold',
        });
        return;
      }

      if (sector.type === 'PENALTI') {
        soundEngine.playBonus();
        setCanPickConsonant(true);
        if (!currentPlayer.isBot) {
          setPenaltyModal({
            open: true,
            reason: 'WHEEL',
            titleEs: '¡PENALTI DE LA RULETA!',
            subtitleEs: 'Marca el penalti para sumar +500 puntos y +1 gol al instante.',
          });
        } else {
          // Bot shoots automatically
          const botScored = Math.random() > 0.35;
          if (botScored) {
            soundEngine.playGoal();
            setPlayers((prev) =>
              prev.map((p, idx) =>
                idx === activePlayerIdx
                  ? { ...p, score: p.score + 500, goals: p.goals + 1 }
                  : p
              )
            );
            setFeedbackBanner({
              textEs: `¡${currentPlayer.name} marcó el penalti! (+500 pts y +1 gol).`,
              textHy: `${currentPlayer.name}-ը խփեց տասնմեկմետրանոցը (+500 միավոր)։`,
              tone: 'gold',
            });
          } else {
            setFeedbackBanner({
              textEs: `¡El portero paró el penalti de ${currentPlayer.name}!`,
              textHy: `Դարպասապահը կանգնեցրեց ${currentPlayer.name}-ի հարվածը։`,
              tone: 'friendly',
            });
          }
        }
        return;
      }

      if (sector.type === 'GOL') {
        soundEngine.playGoal();
        setPlayers((prev) =>
          prev.map((p, idx) =>
            idx === activePlayerIdx ? { ...p, goals: p.goals + 1 } : p
          )
        );
        setCanPickConsonant(true);
        setFeedbackBanner({
          textEs: '¡GOLAZO! +1 gol en el marcador y 600 puntos por cada letra acertada.',
          textHy: 'ԳՈ՜Լ։ +1 գոլ հաշվին և 600 միավոր ամեն ճիշտ տառի համար։',
          tone: 'gold',
        });
        return;
      }

      if (sector.type === 'SUPERGOL') {
        soundEngine.playGoal();
        setPlayers((prev) =>
          prev.map((p, idx) =>
            idx === activePlayerIdx ? { ...p, goals: p.goals + 2 } : p
          )
        );
        setCanPickConsonant(true);
        setFeedbackBanner({
          textEs: '¡SUPERGOL RAZ 7! +2 goles y 1500 puntos por cada letra que abras.',
          textHy: 'ՍՈՒՊԵՐԳՈԼ ՌԱԶ 7։ +2 գոլ և 1500 միավոր ամեն բացված տառի համար։',
          tone: 'gold',
        });
        return;
      }

      // Standard Points Sector
      soundEngine.playBonus();
      setCanPickConsonant(true);
      setFeedbackBanner({
        textEs: `¡${sector.label}! Elige una consonante en el teclado español.`,
        textHy: `${sector.armenianLabel}։ Ընտրիր բաղաձայն իսպաներեն ստեղնաշարում։`,
        tone: 'gold',
      });
    },
    [players, activePlayerIdx, activeTargetText, usedLetters, completeRoundWin, passTurn]
  );

  // Handle Wheel Spin Landed -> Open Verb Tense Quiz for human players when enabled
  const handleWheelSpinEnd = useCallback(
    (sector: WheelSector) => {
      setSpinning(false);
      setCurrentSector(sector);
      const currentPlayer = players[activePlayerIdx] || players[0];

      if (!currentPlayer.isBot && tenseQuizEnabled && sector.type !== 'PIERDES_TURNO') {
        const pool =
          section === 'GRAMATICA' && selectedTense !== 'Todos'
            ? GRAMMAR_TASKS.filter((g) => g.tense === selectedTense)
            : GRAMMAR_TASKS;
        const source = pool.length > 0 ? pool : GRAMMAR_TASKS;
        const nextTask = source[quizIndexRef.current % source.length];
        quizIndexRef.current += 1;
        soundEngine.playBonus();
        setPendingQuiz({
          open: true,
          task: nextTask,
          sector,
        });
        return;
      }

      applySectorEffect(sector);
    },
    [players, activePlayerIdx, tenseQuizEnabled, section, selectedTense, applySectorEffect]
  );

  const handleTenseQuizComplete = useCallback(
    (passed: boolean) => {
      const landedSector = pendingQuiz.sector;
      setPendingQuiz({ open: false, task: null, sector: null });
      if (!landedSector) return;

      if (passed) {
        setPlayers((prev) =>
          prev.map((p, idx) =>
            idx === activePlayerIdx ? { ...p, score: p.score + 100 } : p
          )
        );
        applySectorEffect(landedSector);
      } else {
        const currentPlayer = players[activePlayerIdx] || players[0];
        if (currentPlayer.comodines > 0) {
          setPlayers((prev) =>
            prev.map((p, idx) =>
              idx === activePlayerIdx ? { ...p, comodines: p.comodines - 1 } : p
            )
          );
          applySectorEffect(landedSector);
          setFeedbackBanner({
            textEs: '¡Tu Comodín te dio otra oportunidad! Elige tu letra en el tablero.',
            textHy: 'Քո Ջոկերը քեզ ևս մեկ հնարավորություն տվեց։ Ընտրիր տառը տախտակում։',
            tone: 'gold',
          });
        } else {
          passTurn('¡Buen intento en la pregunta verbal!');
        }
      }
    },
    [pendingQuiz.sector, activePlayerIdx, applySectorEffect, players, passTurn]
  );

  // Handle Letter Selection (Consonant, Bought Vowel, or Free Letter)
  const handleSelectLetter = useCallback(
    (letter: string) => {
      if (isSolved || spinning || usedLetters.has(letter)) return;
      const isVowel = SPANISH_VOWELS.has(letter);
      const currentPlayer = players[activePlayerIdx] || players[0];

      // Validate mode
      if (!freeLetterActive) {
        if (vowelModeActive && !isVowel) return;
        if (!vowelModeActive && !canPickConsonant) return;
        if (!vowelModeActive && isVowel) return;
      }

      const nextUsed = new Set(usedLetters);
      nextUsed.add(letter);
      setUsedLetters(nextUsed);

      const hits = countLetterOccurrences(activeTargetText, letter);
      const wasBuyingVowel = vowelModeActive && !freeLetterActive;

      // Deduct vowel cost if buying
      if (wasBuyingVowel) {
        setPlayers((prev) =>
          prev.map((p, idx) =>
            idx === activePlayerIdx
              ? { ...p, score: Math.max(0, p.score - VOWEL_COST) }
              : p
          )
        );
      }

      setVowelModeActive(false);
      setFreeLetterActive(false);
      setCanPickConsonant(false);

      if (hits > 0) {
        setLastRevealedLetter(letter);
        soundEngine.playLetterReveal(hits);

        const basePts = wasBuyingVowel ? 50 : currentSector?.points || 200;
        const mult = currentPlayer.doubleNext ? 2 : 1;
        const gained = basePts * hits * mult;

        setPlayers((prev) =>
          prev.map((p, idx) => {
            if (idx !== activePlayerIdx) return p;
            const updatedScore = p.score + gained;
            saveBestScore(updatedScore);
            setBestScore((b) => Math.max(b, updatedScore));
            return { ...p, score: updatedScore, doubleNext: false };
          })
        );

        if (isWordSolved(activeTargetText, nextUsed)) {
          completeRoundWin(activePlayerIdx, 300);
        } else {
          setFeedbackBanner({
            textEs: `¡Genial! Hay ${hits} "${letter}" en el panel (+${gained} puntos). Gira de nuevo o adivina la palabra.`,
            textHy: `Հիանալի է։ Կա ${hits} հատ «${letter}» (+${gained} միավոր)։ Պտտիր նորից կամ գուշակիր բառը։`,
            tone: 'success',
          });
        }
      } else {
        soundEngine.playMiss();
        if (currentPlayer.comodines > 0 && !wasBuyingVowel) {
          setPlayers((prev) =>
            prev.map((p, idx) =>
              idx === activePlayerIdx ? { ...p, comodines: p.comodines - 1 } : p
            )
          );
          setFeedbackBanner({
            textEs: `No hay "${letter}", pero tu Comodín mantuvo tu turno. ¡Vamos, capitán!`,
            textHy: `«${letter}» տառը չկա, բայց քո Ջոկերը պահեց հերթդ։ Առա՛ջ, ավա՛գ։`,
            tone: 'friendly',
          });
        } else {
          passTurn(`No hay "${letter}". ${getRandomFriendlyMessage()}`);
        }
      }
    },
    [
      isSolved,
      spinning,
      usedLetters,
      players,
      activePlayerIdx,
      freeLetterActive,
      vowelModeActive,
      canPickConsonant,
      activeTargetText,
      currentSector,
      completeRoundWin,
      passTurn,
    ]
  );

  // AI Bot Turn Engine for RAZ VS ORDENADOR
  useEffect(() => {
    if (botTimeoutRef.current !== null) {
      window.clearTimeout(botTimeoutRef.current);
      botTimeoutRef.current = null;
    }

    if (
      isSolved ||
      spinning ||
      penaltyModal.open ||
      pendingQuiz.open ||
      (section !== 'RULETA' && section !== 'GRAMATICA')
    ) {
      return;
    }

    const currentPlayer = players[activePlayerIdx];
    if (!currentPlayer || !currentPlayer.isBot) return;

    if (!canPickConsonant && !freeLetterActive) {
      // Bot spins the wheel after a realistic broadcast pause
      botTimeoutRef.current = window.setTimeout(() => {
        setFeedbackBanner({
          textEs: 'El Ordenador está girando la ruleta...',
          textHy: 'Համակարգիչը պտտում է անիվը...',
          tone: 'gold',
        });
        setSpinTriggerCount((c) => c + 1);
      }, 950);
    } else {
      // Bot picks a letter (smart but fair so Raz has exciting matches!)
      botTimeoutRef.current = window.setTimeout(() => {
        const remainingAll = SPANISH_ALPHABET.filter((l) => !usedLetters.has(l));
        const allowed = freeLetterActive
          ? remainingAll
          : remainingAll.filter((l) => !SPANISH_VOWELS.has(l));

        if (allowed.length === 0) {
          completeRoundWin(activePlayerIdx, 200);
          return;
        }

        const targetNeeded = getUniqueTargetLetters(activeTargetText).filter((l) =>
          allowed.includes(l as (typeof SPANISH_ALPHABET)[number])
        );

        // 55% smart hit, 45% frequent Spanish consonant guess
        let chosen: string;
        if (targetNeeded.length > 0 && Math.random() < 0.55) {
          chosen = targetNeeded[Math.floor(Math.random() * targetNeeded.length)];
        } else {
          const commonPool = ['R', 'S', 'N', 'L', 'T', 'C', 'D', 'M', 'P', 'B', 'G', 'V'];
          const availCommon = commonPool.filter((l) =>
            allowed.includes(l as (typeof SPANISH_ALPHABET)[number])
          );
          chosen =
            availCommon.length > 0
              ? availCommon[Math.floor(Math.random() * availCommon.length)]
              : allowed[Math.floor(Math.random() * allowed.length)];
        }
        handleSelectLetter(chosen);
      }, 900);
    }

    return () => {
      if (botTimeoutRef.current !== null) {
        window.clearTimeout(botTimeoutRef.current);
      }
    };
  }, [
    activePlayerIdx,
    players,
    isSolved,
    spinning,
    penaltyModal.open,
    pendingQuiz.open,
    section,
    canPickConsonant,
    freeLetterActive,
    usedLetters,
    activeTargetText,
    handleSelectLetter,
    completeRoundWin,
  ]);

  // Full Word Guess Submit
  const handleSubmitFullGuess = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeFullGuess(guessInput);
    const targetNorm = normalizeFullGuess(activeTargetText);
    setGuessModalOpen(false);
    setGuessInput('');

    if (!cleaned) return;
    if (cleaned === targetNorm) {
      // Reveal all letters & trigger victory
      const allLetters = new Set(usedLetters);
      getUniqueTargetLetters(activeTargetText).forEach((l) => allLetters.add(l));
      setUsedLetters(allLetters);
      completeRoundWin(activePlayerIdx, 500);
    } else {
      soundEngine.playMiss();
      passTurn(`${getRandomFriendlyMessage()} Todavía no es esa palabra.`);
    }
  };

  // Penalty Shootout Result Handler
  const handlePenaltyFinished = (scored: boolean) => {
    const reason = penaltyModal.reason;
    setPenaltyModal((p) => ({ ...p, open: false }));

    if (scored) {
      setPlayers((prev) =>
        prev.map((p, idx) =>
          idx === activePlayerIdx
            ? { ...p, score: p.score + 500, goals: p.goals + 1 }
            : p
        )
      );
      setConfettiActive(true);
      window.setTimeout(() => setConfettiActive(false), 3200);
    }

    if (reason === 'COPA_WORD' || reason === 'PRACTICE') {
      setCopaProgress((prev) => {
        const stage = COPA_STAGES[Math.min(prev.currentStageIndex, COPA_STAGES.length - 1)];
        let nextStageIdx = prev.currentStageIndex;
        let nextStageWords = prev.stageWordsSolved;
        let completed = [...prev.completedStages];
        let champion = prev.champion;

        if (reason === 'COPA_WORD' && !prev.champion) {
          nextStageWords += 1;
          if (nextStageWords >= stage.wordsRequired) {
            if (!completed.includes(stage.id)) {
              completed.push(stage.id);
            }
            if (prev.currentStageIndex >= COPA_STAGES.length - 1) {
              champion = true;
              soundEngine.playVictory();
              setConfettiActive(true);
            } else {
              nextStageIdx += 1;
              nextStageWords = 0;
            }
          }
        }

        const updated: CopaProgress = {
          currentStageIndex: nextStageIdx,
          stageWordsSolved: nextStageWords,
          totalGoals: prev.totalGoals + (scored ? 1 : 0),
          penaltiesScored: prev.penaltiesScored + (scored ? 1 : 0),
          penaltiesTaken: prev.penaltiesTaken + 1,
          completedStages: completed,
          champion,
        };
        saveCopaProgress(updated);
        return updated;
      });
    }
  };

  // Start a Copa RAZ 7 Round
  const handleStartCopaRound = () => {
    const stage = COPA_STAGES[Math.min(copaProgress.currentStageIndex, COPA_STAGES.length - 1)];
    const pool = ALL_BASE_WORDS.filter((w) => stage.categoryPool.includes(w.categoryId));
    const shuffled = shuffleArray(pool.length > 0 ? pool : ALL_BASE_WORDS);
    setWordDeck(shuffled);
    setWordCursor(0);
    setActiveWordOverride(null);
    setSecretAuthorLabel(`La Copa RAZ 7 · ${stage.nameEs}`);
    setIsCopaMatchActive(true);
    setSection('RULETA');
    resetRoundBoardState(
      `¡${stage.nameEs} vs ${stage.opponentName}! Adivina la palabra para lanzar un penalti.`,
      `«${stage.nameHy}»՝ գուշակիր բառը՝ տասնմեկմետրանոց հարվածելու համար։`
    );
  };

  // Next Round Handler
  const handleNextRound = () => {
    if (isGrammarPlay) {
      setActiveGrammarOverride(null);
      setGrammarCursor((c) => (c + 1) % Math.max(grammarDeck.length, 1));
      resetRoundBoardState(
        '¡Nuevo reto gramatical! Gira la ruleta y conjuga el verbo.',
        'Նոր քերականական առաջադրանք։ Պտտիր անիվը և խոնարհիր բայը։'
      );
      return;
    }
    setActiveWordOverride(null);
    if (!isCopaMatchActive) {
      setSecretAuthorLabel(null);
    }
    setWordCursor((c) => (c + 1) % Math.max(wordDeck.length, 1));
    resetRoundBoardState();
  };

  // Launch Secret Word/Phrase Challenge
  const handleLaunchSecretChallenge = (challenge: SecretChallenge) => {
    const customItem: WordItem = {
      id: `secret_${Date.now()}`,
      word: challenge.word,
      categoryId: challenge.category,
      level: challenge.level,
      definitionEs: challenge.definitionEs,
      definitionHy: challenge.translationHy || 'Գաղտնի բառի բացատրություն։',
      translationHy: challenge.translationHy || 'Գաղտնի բառ / արտահայտություն',
      hintEs: challenge.hintEs,
      hintHy: 'Գաղտնի հուշում։',
      exampleEs: `Desafío creado por ${challenge.creator === 'RAZ' ? 'Raz' : 'la Profesora'}.`,
      exampleHy: `Մարտահրավեր՝ ստեղծված ${challenge.creator === 'RAZ' ? 'Ռազի' : 'Ուսուցչուհու'} կողմից։`,
      isCustom: true,
      isPhrase: challenge.word.includes(' '),
    };
    setActiveWordOverride(customItem);
    setSecretAuthorLabel(
      challenge.creator === 'RAZ' ? 'Reto de Raz para la Profesora' : 'Reto de la Profesora para Raz'
    );
    setIsCopaMatchActive(false);
    setGameMode('RAZ_VS_PROFESORA');
    const duo = createPlayersForMode('RAZ_VS_PROFESORA');
    setPlayers(duo);
    // If Raz created the secret word, Profesora guesses first (idx 1); otherwise Raz guesses first (idx 0)
    setActivePlayerIdx(challenge.creator === 'RAZ' ? 1 : 0);
    setSection('RULETA');
    resetRoundBoardState(
      challenge.creator === 'RAZ'
        ? '¡Tablero secreto de Raz creado! Ahora le toca adivinar a la Profesora.'
        : '¡Tablero secreto de la Profesora listo! ¡Vamos, Raz, gira la ruleta!',
      challenge.creator === 'RAZ'
        ? 'Ռազի գաղտնի տախտակը պատրաստ է։ Հիմա Ուսուցչուհու հերթն է գուշակելու։'
        : 'Ուսուցչուհու գաղտնի տախտակը պատրաստ է։ Առա՛ջ, Ռա՛զ։'
    );
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const remainingVowels = Array.from(SPANISH_VOWELS).filter((v) => !usedLetters.has(v));
  const canBuyVowelNow =
    !isSolved &&
    !spinning &&
    !activePlayer.isBot &&
    remainingVowels.length > 0 &&
    activePlayer.score >= VOWEL_COST;

  const isPlayArenaVisible = section === 'RULETA' || section === 'GRAMATICA';

  return (
    <div className="min-h-screen relative bg-[#09090b] text-zinc-100 flex flex-col">
      {/* Stadium Background Layer with Measured Contrast Scrim */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <img
          src={STADIUM_BG}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-[#09090b]/88 to-[#09090b]" />
      </div>

      {/* Confetti Celebration Overlay */}
      <VictoryConfetti active={confettiActive} />

      {/* Top Bar Contract: 3 Clean Zones (Brand | 5 Nav Links | 1 Primary Action) */}
      <header className="relative z-30 border-b border-amber-500/25 bg-black/80 backdrop-blur-md">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setSection('RULETA')}
            className="font-display text-2xl sm:text-3xl font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-orange-400 to-yellow-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            RAZ 7
          </button>

          {/* Zone 2: 5 Concise Single-Line Navigation Links */}
          <nav
            aria-label="Navegación principal"
            className="flex items-center gap-4 sm:gap-7 overflow-x-auto no-scrollbar text-sm font-semibold"
          >
            {(
              [
                { id: 'RULETA', label: 'La Ruleta' },
                { id: 'GRAMATICA', label: 'Gramática' },
                { id: 'COPA', label: 'Copa RAZ 7' },
                { id: 'SECRETA', label: 'Palabra Secreta' },
                { id: 'PROFESORA', label: 'Profesora' },
              ] as { id: AppSection; label: string }[]
            ).map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => {
                  setSection(nav.id);
                  if (nav.id === 'GRAMATICA') {
                    resetRoundBoardState(
                      '¡La Ruleta Gramatical! Gira la ruleta y completa el verbo.',
                      'Քերականական անիվ։ Պտտիր անիվը և լրացրու բայը։'
                    );
                  }
                }}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  section === nav.id
                    ? 'text-amber-300 border-orange-500'
                    : 'text-zinc-400 border-transparent hover:text-zinc-100 hover:border-zinc-600'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0 hidden sm:block">
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950 hover:brightness-110 transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullscreen ? 'Salir' : 'Pantalla completa'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6">
        {/* Broadcast Hero Title & Workspace Utility Strip */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-zinc-800/80">
          <div>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-orange-500 leading-none">
              <ClickToTranslate spanish="RAZ 7 — LA RULETA DE LA FORTUNA" inline />
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-zinc-400">
              <ClickToTranslate
                spanish="Haz clic en cualquier palabra, frase, pregunta o definición en español para ver su traducción al armenio oriental."
                inline
              />
            </p>
          </div>

          {/* Workspace Toolbar Controls (Audio, Music, Timer, Shuffle, Rules) */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSfxEnabled((p) => !p)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                sfxEnabled
                  ? 'bg-zinc-900 text-amber-300 border-amber-500/40'
                  : 'bg-zinc-950 text-zinc-500 border-zinc-800'
              }`}
            >
              {sfxEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>Sonido</span>
            </button>

            <button
              type="button"
              onClick={() => setMusicEnabled((p) => !p)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                musicEnabled
                  ? 'bg-orange-500/20 text-orange-200 border-orange-400'
                  : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>{musicEnabled ? 'Música: Sí' : 'Música: No'}</span>
            </button>

            <button
              type="button"
              onClick={() => setTenseQuizEnabled((p) => !p)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                tenseQuizEnabled
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400'
                  : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{tenseQuizEnabled ? 'Quiz tiempos: Sí' : 'Quiz tiempos: No'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTimerEnabled((p) => !p);
                setTimeLeft(30);
              }}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                timerEnabled
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400'
                  : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              <span className="font-mono-num">
                {timerEnabled ? `Temporizador: ${timeLeft}s` : 'Temporizador'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                isGrammarPlay
                  ? rebuildGrammarDeck(selectedTense, selectedLevel, true)
                  : rebuildWordDeck(selectedCategory, selectedLevel, true)
              }
              className="px-3 py-2 rounded-lg text-xs font-semibold border bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-amber-500/45 hover:text-amber-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5 text-amber-400" />
              <span>Mezclar palabras</span>
            </button>

            <button
              type="button"
              onClick={() => setShowRules((p) => !p)}
              className="px-3 py-2 rounded-lg text-xs font-semibold border bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-amber-500/45 hover:text-amber-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-orange-400" />
              <span>Reglas</span>
              {showRules ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </section>

        {/* Collapsible Game Rules (Click any rule for Eastern Armenian) */}
        {showRules && (
          <section className="rounded-2xl bg-zinc-950/95 border border-amber-500/35 p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-zinc-300">
            <div>
              <h2 className="font-display text-2xl font-bold text-amber-300 mb-2">
                <ClickToTranslate spanish="Reglas del juego" inline />
              </h2>
              <div className="space-y-2">
                <ClickToTranslate spanish="Gira la ruleta para ganar puntos o activar bonos especiales como Gol, Penalti o Comodín." />
                <ClickToTranslate spanish="Elige consonantes en el teclado español de 27 letras (incluyendo la Ñ) o compra vocales por 150 puntos." />
              </div>
            </div>
            <div className="space-y-2 md:pt-8">
              <ClickToTranslate spanish="Haz clic en cualquier palabra, frase, pregunta o definición en español para ver su traducción al armenio oriental." />
              <ClickToTranslate spanish="Después de adivinar cada palabra, abre la ronda de conversación para hablar con la profesora." />
            </div>
          </section>
        )}

        {/* MAIN PLAY ARENA: LA RULETA & LA RULETA GRAMATICAL */}
        {isPlayArenaVisible && (
          <div className="space-y-6">
            {/* Game Mode Switcher + Category / Tense + Level Controls */}
            <div className="rounded-2xl bg-zinc-950/85 border border-zinc-800/90 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-zinc-400 mr-1 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-orange-400" /> Modo:
                  </span>
                  {GAME_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectGameMode(m.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                        gameMode === m.id
                          ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950'
                          : 'bg-zinc-900 text-zinc-400 hover:text-zinc-100 border border-zinc-800'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* Difficulty Level Filter */}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-zinc-400">Nivel:</span>
                  {(['Todos', 'A1', 'A2', 'B1'] as ('Todos' | DifficultyLevel)[]).map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => {
                        setSelectedLevel(lv);
                        if (isGrammarPlay) {
                          rebuildGrammarDeck(selectedTense, lv);
                        } else {
                          rebuildWordDeck(selectedCategory, lv);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-md font-mono-num text-xs font-bold transition-colors cursor-pointer ${
                        selectedLevel === lv
                          ? 'bg-amber-500/25 text-amber-200 border border-amber-400'
                          : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-zinc-200'
                      }`}
                    >
                      {lv}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category selector (Ruleta) OR Grammar Tense selector (Gramática) */}
              {!isGrammarPlay ? (
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-zinc-800/80">
                  <label htmlFor="cat-select" className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" /> Categoría (20+):
                  </label>
                  <select
                    id="cat-select"
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value);
                      rebuildWordDeck(e.target.value, selectedLevel);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-amber-500/40 text-sm font-semibold text-zinc-100 focus:outline-none focus:border-amber-400 cursor-pointer"
                  >
                    <option value="ALL">Todas las categorías ({ALL_BASE_WORDS.length + customWords.length})</option>
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameEs}
                      </option>
                    ))}
                    {customWords.length > 0 && (
                      <option value="custom">Mis palabras ({customWords.length})</option>
                    )}
                  </select>

                  <span className="text-xs text-zinc-400 ml-auto font-mono-num">
                    Récord guardado: <strong className="text-amber-300">{bestScore} pts</strong>
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-zinc-800/80">
                  <span className="text-xs font-semibold text-orange-400 mr-1">
                    Tiempo verbal:
                  </span>
                  {GRAMMAR_TENSES.map((tense) => (
                    <button
                      key={tense}
                      type="button"
                      onClick={() => {
                        setSelectedTense(tense);
                        rebuildGrammarDeck(tense, selectedLevel);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        selectedTense === tense
                          ? 'bg-amber-500 text-zinc-950 font-bold'
                          : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-amber-500/45'
                      }`}
                    >
                      {tense}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Players Scoreboard Strip */}
            <div
              className={`grid gap-3 ${
                players.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {players.map((p, idx) => {
                const isTurn = idx === activePlayerIdx && !isSolved;
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl px-5 py-3.5 border flex flex-wrap items-center justify-between gap-4 transition-all ${
                      isTurn
                        ? 'bg-gradient-to-r from-zinc-900 via-zinc-900 to-amber-950/40 border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.18)]'
                        : 'bg-zinc-950/85 border-zinc-800/90'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-2xl font-extrabold text-zinc-50 tracking-wide">
                          {p.name}
                        </span>
                        {isTurn && (
                          <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                            · Turno actual
                          </span>
                        )}
                        {p.doubleNext && (
                          <span className="text-xs font-bold text-orange-400">· x2 ACTIVO</span>
                        )}
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5 flex items-center gap-3">
                        <span>Rondas: <strong className="font-mono-num text-zinc-200">{p.roundsWon}</strong></span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-400" /> Comodín: <strong className="font-mono-num text-zinc-200">{p.comodines}</strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Trophy className="w-3.5 h-3.5 text-orange-400" /> Goles: <strong className="font-mono-num text-zinc-200">{p.goals}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-[11px] text-zinc-400 uppercase tracking-wider">Puntos</p>
                      <p className="font-mono-num text-3xl font-extrabold text-amber-400 leading-none">
                        {p.score}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Core Broadcast Stage: 3D Wheel (Left) + TV Board, Clues, Buttons & Keyboard (Right) */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left Column: 3D Spinning Wheel & Landed Sector Callout */}
              <div className="xl:col-span-5 rounded-2xl bg-zinc-950/85 border border-amber-500/35 p-4 sm:p-5 flex flex-col items-center">
                <Wheel3D
                  spinning={spinning}
                  disabled={isSolved || activePlayer.isBot || canPickConsonant || freeLetterActive}
                  triggerSpinCount={spinTriggerCount}
                  onSpinStart={() => {
                    setSpinning(true);
                    setVowelModeActive(false);
                  }}
                  onSpinEnd={handleWheelSpinEnd}
                />

                {/* Active Sector Readout */}
                <div className="w-full mt-4 pt-4 border-t border-zinc-800/90 text-center">
                  {currentSector ? (
                    <div className="space-y-1">
                      <p className="text-xs text-zinc-400 uppercase tracking-wider">Sector actual</p>
                      <p className="font-display text-3xl font-extrabold text-amber-300">
                        <ClickToTranslate
                          spanish={currentSector.label}
                          armenian={currentSector.armenianLabel}
                          inline
                        />
                      </p>
                      <div className="text-xs text-zinc-300">
                        <ClickToTranslate
                          spanish={currentSector.descriptionEs}
                          armenian={currentSector.descriptionHy}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-zinc-400">
                      <ClickToTranslate
                        spanish="Pulsa el centro de la ruleta o el botón «Girar la ruleta»."
                        armenian="Սեղմիր անիվի կենտրոնը կամ «Պտտել անիվը» կոճակը։"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Illuminated TV Board, Feedback, 9 Action Buttons & Spanish Keyboard */}
              <div className="xl:col-span-7 space-y-4">
                {/* TV Letter Board */}
                <LetterBoard
                  targetText={activeTargetText}
                  revealedLetters={usedLetters}
                  showFullAnswer={isSolved || answerManuallyShown}
                  lastRevealedLetter={lastRevealedLetter}
                  categoryLabel={activeCategoryName}
                  levelLabel={activeLevel}
                  grammarPrompt={
                    isGrammarPlay
                      ? {
                          sentenceTemplate: currentGrammarTask.sentenceTemplate,
                          infinitive: currentGrammarTask.infinitive,
                          tense: currentGrammarTask.tense,
                        }
                      : null
                  }
                />

                {/* Live Definition + Optional Hint + Optional Armenian Translation */}
                <div className="rounded-xl bg-zinc-950/90 border border-zinc-800 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="text-sm sm:text-base text-zinc-200 leading-relaxed">
                      <span className="text-xs font-bold text-amber-400 uppercase tracking-wider mr-2">
                        {isGrammarPlay ? 'Consigna:' : 'Definición:'}
                      </span>
                      <ClickToTranslate
                        spanish={
                          isGrammarPlay
                            ? `Conjuga el verbo (${currentGrammarTask.infinitive}) en ${currentGrammarTask.tense}.`
                            : currentWordItem.definitionEs
                        }
                        armenian={
                          isGrammarPlay
                            ? `Խոնարհիր (${currentGrammarTask.infinitive}) բայը «${currentGrammarTask.tense}» ժամանակաձևով։`
                            : currentWordItem.definitionHy
                        }
                        inline
                        interactiveWords
                        showSpeakButton
                      />
                    </div>
                  </div>

                  {hintShown && (
                    <div className="pt-2.5 border-t border-zinc-800/80 text-sm text-amber-200 flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold mr-1.5">Pista:</span>
                        <ClickToTranslate
                          spanish={isGrammarPlay ? currentGrammarTask.hintEs : currentWordItem.hintEs}
                          armenian={isGrammarPlay ? currentGrammarTask.hintHy : currentWordItem.hintHy}
                          inline
                          interactiveWords
                        />
                      </div>
                    </div>
                  )}

                  {translationShown && (
                    <div className="pt-2.5 border-t border-zinc-800/80 text-sm text-orange-200 space-y-1">
                      <p className="text-xs font-bold text-orange-400 uppercase tracking-wider">
                        Traducción al armenio oriental
                      </p>
                      <p>
                        {isGrammarPlay
                          ? currentGrammarTask.fullSentenceHy
                          : currentWordItem.definitionHy}
                      </p>
                      {(isSolved || answerManuallyShown) && (
                        <p className="font-bold text-amber-300">
                          {activeTargetText} —{' '}
                          {isGrammarPlay
                            ? currentGrammarTask.answerHy
                            : currentWordItem.translationHy}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Friendly / Broadcast Feedback Banner */}
                <div
                  className={`rounded-xl px-4 py-3 border text-sm font-medium flex items-center justify-between gap-3 ${
                    feedbackBanner.tone === 'success'
                      ? 'bg-emerald-950/50 border-emerald-500/45 text-emerald-200'
                      : feedbackBanner.tone === 'friendly'
                      ? 'bg-orange-950/40 border-orange-500/40 text-orange-200'
                      : 'bg-zinc-900/90 border-amber-500/35 text-amber-200'
                  }`}
                >
                  <ClickToTranslate
                    spanish={feedbackBanner.textEs}
                    armenian={feedbackBanner.textHy}
                  />
                  {isCopaMatchActive && (
                    <span className="text-xs font-bold text-amber-300 whitespace-nowrap shrink-0 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-orange-400" /> Copa RAZ 7
                    </span>
                  )}
                </div>

                {/* All 9 Required Dedicated Action Buttons */}
                <ActionButtonsBar
                  onSpin={() => {
                    if (isSolved || spinning || activePlayer.isBot) return;
                    setSpinTriggerCount((c) => c + 1);
                  }}
                  onFocusLetter={() => {
                    keyboardSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    if (!canPickConsonant && !freeLetterActive && !vowelModeActive && !isSolved) {
                      setFeedbackBanner({
                        textEs: 'Primero gira la ruleta o pulsa «Comprar una vocal» para elegir una letra.',
                        textHy: 'Նախ պտտիր անիվը կամ սեղմիր «Գնել ձայնավոր»՝ տառ ընտրելու համար։',
                        tone: 'gold',
                      });
                    }
                  }}
                  onOpenGuessModal={() => setGuessModalOpen(true)}
                  onBuyVowel={() => {
                    if (!canBuyVowelNow) return;
                    setVowelModeActive((p) => !p);
                    setFeedbackBanner({
                      textEs: `Modo vocal (${VOWEL_COST} pts): elige A, E, I, O o U en el teclado.`,
                      textHy: `Ձայնավորի ռեժիմ (${VOWEL_COST} միավոր). ընտրիր A, E, I, O կամ U։`,
                      tone: 'gold',
                    });
                  }}
                  onRevealAnswer={() => {
                    setAnswerManuallyShown((prev) => !prev);
                  }}
                  onHint={() => {
                    setHintShown(true);
                    soundEngine.playBonus();
                  }}
                  onTranslate={() => {
                    setTranslationShown((prev) => !prev);
                  }}
                  onListen={() => {
                    if (isSolved || answerManuallyShown) {
                      speakSpanish(
                        isGrammarPlay ? currentGrammarTask.fullSentenceEs : currentWordItem.word
                      );
                    } else {
                      speakSpanish(
                        isGrammarPlay
                          ? currentGrammarTask.sentenceTemplate.replace('___', '')
                          : currentWordItem.definitionEs
                      );
                    }
                  }}
                  onNextRound={handleNextRound}
                  spinDisabled={
                    spinning || isSolved || activePlayer.isBot || canPickConsonant || freeLetterActive
                  }
                  chooseLetterReady={canPickConsonant || freeLetterActive || vowelModeActive}
                  canBuyVowel={canBuyVowelNow}
                  vowelModeActive={vowelModeActive}
                  answerRevealed={answerManuallyShown}
                  isSolved={isSolved}
                  vowelCost={VOWEL_COST}
                />

                {/* 27-Letter Spanish Keyboard */}
                <div ref={keyboardSectionRef}>
                  <SpanishKeyboard
                    usedLetters={usedLetters}
                    targetText={activeTargetText}
                    canChooseConsonant={canPickConsonant}
                    canBuyVowel={canBuyVowelNow}
                    vowelModeActive={vowelModeActive}
                    freeLetterAvailable={freeLetterActive}
                    disabled={spinning || isSolved || activePlayer.isBot}
                    onSelectLetter={handleSelectLetter}
                  />
                </div>
              </div>
            </div>

            {/* GRAMMAR EXPLANATION CARD (Revealed after solving a Grammar Wheel verb!) */}
            {isGrammarPlay && (isSolved || answerManuallyShown) && (
              <div className="rounded-2xl bg-zinc-950/95 border-2 border-amber-500/50 p-6 space-y-4 shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-orange-400 uppercase tracking-wider">
                      {currentGrammarTask.tense} · Frase completa
                    </p>
                    <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-amber-300 mt-1">
                      <ClickToTranslate
                        spanish={currentGrammarTask.fullSentenceEs}
                        armenian={currentGrammarTask.fullSentenceHy}
                        inline
                        showSpeakButton
                      />
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="px-5 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950 hover:brightness-110 whitespace-nowrap cursor-pointer"
                  >
                    Siguiente verbo
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-800 text-sm">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-amber-400 uppercase">
                      Traducción al armenio oriental
                    </p>
                    <p className="text-zinc-100 text-base">{currentGrammarTask.fullSentenceHy}</p>
                    <p className="text-amber-300 font-semibold">
                      {currentGrammarTask.answer} = {currentGrammarTask.answerHy}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-orange-400 uppercase">
                      Explicación gramatical
                    </p>
                    <ClickToTranslate
                      spanish={currentGrammarTask.explanationEs}
                      armenian={currentGrammarTask.explanationHy}
                      className="text-zinc-200"
                      defaultOpen
                    />
                  </div>
                </div>
              </div>
            )}

            {/* CONVERSATION ROUND (Opens automatically after EVERY solved vocabulary word!) */}
            {!isGrammarPlay && isSolved && (
              <ConversationRoundPanel
                word={currentWordItem.word}
                translationHy={currentWordItem.translationHy}
                definitionEs={currentWordItem.definitionEs}
                definitionHy={currentWordItem.definitionHy}
                exampleEs={currentWordItem.exampleEs}
                exampleHy={currentWordItem.exampleHy}
                questions={conversationQuestions}
                onNextRound={handleNextRound}
              />
            )}
          </div>
        )}

        {/* LA COPA RAZ 7 TOURNAMENT VIEW */}
        {section === 'COPA' && (
          <CopaRazView
            progress={copaProgress}
            onPlayCopaRound={handleStartCopaRound}
            onPracticePenalty={() =>
              setPenaltyModal({
                open: true,
                reason: 'PRACTICE',
                titleEs: '¡TANDA DE PENALTIS RAZ 7!',
                subtitleEs: 'Entrena tu puntería frente al portero y suma goles a tu récord.',
              })
            }
            onResetCopa={() => {
              setCopaProgress(DEFAULT_COPA_PROGRESS);
              saveCopaProgress(DEFAULT_COPA_PROGRESS);
            }}
          />
        )}

        {/* PALABRA SECRETA STUDIO */}
        {section === 'SECRETA' && (
          <SecretWordStudio
            customWords={customWords}
            onLaunchSecret={handleLaunchSecretChallenge}
            onSaveCustomWord={(newWord) => {
              setCustomWords((prev) => {
                const updated = [newWord, ...prev];
                saveCustomWords(updated);
                return updated;
              });
            }}
            onPlaySecretPhrase={(item) => {
              setActiveWordOverride(item);
              setSecretAuthorLabel(item.isCustom ? 'Mi palabra guardada' : 'Ronda Final · Frase secreta');
              setIsCopaMatchActive(false);
              setSection('RULETA');
              resetRoundBoardState(
                '¡Frase secreta cargada en el tablero! Gira la ruleta para empezar.',
                'Գաղտնի արտահայտությունը բեռնված է տախտակին։ Պտտիր անիվը՝ սկսելու համար։'
              );
            }}
          />
        )}

        {/* PANEL DE LA PROFESORA */}
        {section === 'PROFESORA' && (
          <TeacherPanelView
            currentActiveWord={activeTargetText}
            currentActiveCategory={activeCategoryName}
            currentActiveTranslationHy={
              isGrammarPlay ? currentGrammarTask.answerHy : currentWordItem.translationHy
            }
            customWords={customWords}
            history={history}
            onJumpToWord={(item) => {
              setActiveWordOverride(item);
              setSecretAuthorLabel(null);
              setIsCopaMatchActive(false);
              setSection('RULETA');
              resetRoundBoardState(
                'La profesora cargó una palabra nueva. ¡Gira la ruleta, Raz!',
                'Ուսուցչուհին նոր բառ է բեռնել։ Պտտի՛ր անիվը, Ռա՛զ։'
              );
            }}
            onJumpToGrammar={(task) => {
              setActiveGrammarOverride(task);
              setSection('GRAMATICA');
              resetRoundBoardState(
                `Reto cargado: ${task.tense}. ¡Gira la ruleta y conjuga el verbo!`,
                `Առաջադրանքը բեռնված է՝ ${task.tense}։ Պտտիր անիվը և խոնարհիր բայը։`
              );
            }}
            onDeleteCustomWord={(id) => {
              setCustomWords((prev) => {
                const updated = prev.filter((w) => w.id !== id);
                saveCustomWords(updated);
                return updated;
              });
            }}
            onClearHistory={() => {
              setHistory([]);
              saveHistory([]);
            }}
          />
        )}
      </main>

      {/* Full Word / Phrase Guess Modal */}
      {guessModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSubmitFullGuess}
            className="w-full max-w-lg rounded-2xl bg-zinc-950 border-2 border-amber-500/55 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-3xl font-extrabold text-amber-300">
                <ClickToTranslate spanish="Adivinar la palabra" inline />
              </h3>
              <button
                type="button"
                onClick={() => setGuessModalOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-100 rounded-lg cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-zinc-300">
              Escribe la palabra o frase completa (puedes escribir con o sin tildes; la Ñ sí importa).
            </p>

            <input
              type="text"
              autoFocus
              value={guessInput}
              onChange={(e) => setGuessInput(e.target.value)}
              placeholder="Escribe tu respuesta aquí..."
              className="w-full px-4 py-3.5 rounded-xl bg-zinc-900 border border-zinc-700 text-lg font-semibold text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
            />

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setGuessModalOpen(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-zinc-300 bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950 hover:brightness-110 flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Comprobar respuesta</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Interactive Penalty Shootout Modal */}
      <PenaltyShootoutModal
        open={penaltyModal.open}
        titleEs={penaltyModal.titleEs}
        subtitleEs={penaltyModal.subtitleEs}
        shooterName={activePlayer.name}
        onFinish={handlePenaltyFinished}
      />

      {/* Post-Spin Verb Tense Quiz Modal */}
      <TenseQuizModal
        open={pendingQuiz.open}
        task={pendingQuiz.task}
        sector={pendingQuiz.sector}
        playerName={activePlayer.name}
        onComplete={handleTenseQuizComplete}
      />
    </div>
  );
}
