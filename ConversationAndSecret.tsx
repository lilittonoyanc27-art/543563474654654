import React, { useMemo, useState } from 'react';
import {
  MessageSquare,
  Eye,
  EyeOff,
  Volume2,
  Lock,
  PlusCircle,
  Play,
  Search,
  History,
  Trash2,
  BookOpen,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import {
  ConversationQuestion,
  DifficultyLevel,
  GrammarTask,
  RoundHistoryEntry,
  SecretChallenge,
  WordItem,
} from './types';
import { CATEGORIES } from './vocabPart1';
import { ALL_BASE_WORDS, GRAMMAR_TASKS } from './grammarAndConvData';
import { ClickToTranslate } from './ClickToTranslate';
import { speakSpanish } from './audioAndUtils';

interface ConversationRoundPanelProps {
  word: string;
  translationHy: string;
  definitionEs: string;
  definitionHy: string;
  exampleEs: string;
  exampleHy: string;
  questions: ConversationQuestion[];
  onNextRound: () => void;
}

export const ConversationRoundPanel: React.FC<ConversationRoundPanelProps> = ({
  word,
  translationHy,
  definitionEs,
  definitionHy,
  exampleEs,
  exampleHy,
  questions,
  onNextRound,
}) => {
  const [revealedIdx, setRevealedIdx] = useState<Record<number, boolean>>({});

  const toggleAnswer = (idx: number) => {
    setRevealedIdx((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="rounded-2xl bg-zinc-950/95 border-2 border-amber-500/50 p-5 sm:p-6 shadow-2xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-orange-400 font-semibold">
            <MessageSquare className="w-4 h-4" />
            <ClickToTranslate spanish="Ronda de conversación" inline />
            <span aria-hidden="true">·</span>
            <ClickToTranslate spanish="Habla en español con la profesora" inline className="text-zinc-400" />
          </div>
          <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-amber-300 mt-1 flex flex-wrap items-center gap-3">
            <ClickToTranslate spanish={word} armenian={translationHy} inline showSpeakButton />
          </h3>
          <div className="mt-2 space-y-1 text-sm text-zinc-300">
            <ClickToTranslate spanish={definitionEs} armenian={definitionHy} interactiveWords showSpeakButton />
            <p className="text-zinc-400 italic">
              <ClickToTranslate spanish={exampleEs} armenian={exampleHy} interactiveWords showSpeakButton />
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onNextRound}
          className="px-5 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950 hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          Siguiente ronda
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {questions.map((q, idx) => {
          const isOpen = !!revealedIdx[idx];
          return (
            <div
              key={`${q.questionEs}-${idx}`}
              className="rounded-xl bg-zinc-900/85 border border-zinc-800 p-4 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-zinc-400 mb-2">
                  <span className="font-mono-num text-amber-400 font-semibold">
                    Pregunta 0{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakSpanish(q.questionEs)}
                    className="inline-flex items-center gap-1 text-zinc-400 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Escuchar
                  </button>
                </div>

                <div className="text-base font-semibold text-zinc-100 leading-snug">
                  <ClickToTranslate spanish={q.questionEs} armenian={q.questionHy} interactiveWords />
                </div>

                {isOpen && (
                  <div className="mt-4 pt-3 border-t border-zinc-800 space-y-3 text-xs sm:text-sm">
                    <div>
                      <p className="text-[11px] font-semibold text-amber-400 mb-0.5">
                        <ClickToTranslate spanish="Respuesta corta del alumno" inline />
                      </p>
                      <ClickToTranslate
                        spanish={q.shortStudentEs}
                        armenian={q.shortStudentHy}
                        className="text-zinc-200"
                        interactiveWords
                        showSpeakButton
                      />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-orange-400 mb-0.5">
                        <ClickToTranslate spanish="Respuesta desarrollada del alumno" inline />
                      </p>
                      <ClickToTranslate
                        spanish={q.detailedStudentEs}
                        armenian={q.detailedStudentHy}
                        className="text-zinc-200"
                        interactiveWords
                        showSpeakButton
                      />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-emerald-400 mb-0.5">
                        <ClickToTranslate spanish="Ejemplo de la profesora" inline />
                      </p>
                      <ClickToTranslate
                        spanish={q.teacherExampleEs}
                        armenian={q.teacherExampleHy}
                        className="text-zinc-300"
                        interactiveWords
                        showSpeakButton
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => toggleAnswer(idx)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold border border-amber-500/40 bg-zinc-950 text-amber-200 hover:bg-amber-500/15 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {isOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{isOpen ? 'Ocultar respuesta' : 'Ver respuesta'}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface SecretWordStudioProps {
  onLaunchSecret: (challenge: SecretChallenge) => void;
  onSaveCustomWord: (word: WordItem) => void;
  onPlaySecretPhrase: (item: WordItem) => void;
  customWords: WordItem[];
}

export const SecretWordStudio: React.FC<SecretWordStudioProps> = ({
  onLaunchSecret,
  onSaveCustomWord,
  onPlaySecretPhrase,
  customWords,
}) => {
  const [creator, setCreator] = useState<'RAZ' | 'PROFESORA'>('RAZ');
  const [word, setWord] = useState('');
  const [category, setCategory] = useState('El fútbol');
  const [definitionEs, setDefinitionEs] = useState('');
  const [hintEs, setHintEs] = useState('');
  const [translationHy, setTranslationHy] = useState('');
  const [level, setLevel] = useState<DifficultyLevel>('A2');
  const [hideInput, setHideInput] = useState(true);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const secretPhrases = useMemo(
    () => ALL_BASE_WORDS.filter((w) => w.categoryId === 'frases_secretas'),
    []
  );

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = word.trim();
    if (!cleaned) return;
    onLaunchSecret({
      word: cleaned,
      category: category.trim() || 'Palabra Secreta',
      definitionEs:
        definitionEs.trim() || 'Palabra o expresión secreta preparada para este duelo.',
      hintEs: hintEs.trim() || 'Piensa bien en el contexto y elige consonantes frecuentes.',
      translationHy: translationHy.trim(),
      level,
      creator,
    });
  };

  const handleSavePermanent = () => {
    const cleaned = word.trim();
    if (!cleaned) return;
    const newItem: WordItem = {
      id: `custom_${Date.now()}`,
      word: cleaned,
      categoryId: 'custom',
      level,
      definitionEs: definitionEs.trim() || 'Palabra creada por Raz o la profesora.',
      definitionHy: translationHy.trim() || 'Անհատական բառ։',
      translationHy: translationHy.trim() || 'Սեփական բառ / արտահայտություն',
      hintEs: hintEs.trim() || 'Palabra personalizada.',
      hintHy: 'Անհատական հուշում։',
      exampleEs: `Usamos "${cleaned}" en nuestra partida de RAZ 7.`,
      exampleHy: `Օգտագործում ենք «${cleaned}»-ն մեր ՌԱԶ 7 խաղում։`,
      isCustom: true,
      isPhrase: cleaned.includes(' '),
    };
    onSaveCustomWord(newItem);
    setSavedNotice(`"${cleaned}" guardada en Mis Palabras.`);
    window.setTimeout(() => setSavedNotice(null), 3500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Secret Word / Phrase Creator */}
      <form
        onSubmit={handleLaunch}
        className="lg:col-span-7 rounded-2xl bg-zinc-950/90 border border-amber-500/45 p-6 space-y-5"
      >
        <div>
          <p className="text-xs font-semibold text-orange-400">
            MODO DUELO CREATIVO · PALABRAS Y FRASES COMPLETAS
          </p>
          <h2 className="font-display text-4xl font-extrabold text-zinc-50 mt-1">
            <ClickToTranslate spanish="Crea tu palabra o frase secreta" inline />
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            <ClickToTranslate
              spanish="Raz puede retar a la profesora inventando palabras, pistas y expresiones en español, o la profesora puede preparar un desafío para Raz."
              armenian="Ռազը կարող է մարտահրավեր նետել ուսուցչուհուն՝ մտածելով իսպաներեն բառեր և հուշումներ, կամ ուսուցչուհին կարող է առաջադրանք պատրաստել Ռազի համար։"
            />
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-1.5 rounded-xl bg-zinc-900 border border-zinc-800">
          <button
            type="button"
            onClick={() => setCreator('RAZ')}
            className={`py-2.5 px-4 rounded-lg text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              creator === 'RAZ'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Raz reta a la Profesora
          </button>
          <button
            type="button"
            onClick={() => setCreator('PROFESORA')}
            className={`py-2.5 px-4 rounded-lg text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              creator === 'PROFESORA'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            La Profesora reta a Raz
          </button>
        </div>

        {/* Secret Word Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="secret-word" className="text-sm font-semibold text-zinc-200">
              Palabra o frase secreta en español *
            </label>
            <button
              type="button"
              onClick={() => setHideInput((p) => !p)}
              className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
            >
              {hideInput ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{hideInput ? 'Mostrar texto' : 'Ocultar mientras escribo'}</span>
            </button>
          </div>
          <input
            id="secret-word"
            type={hideInput ? 'password' : 'text'}
            required
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="Ej.: Remontada o Nunca rendirse"
            className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="secret-cat" className="text-sm font-semibold text-zinc-200">
              Categoría
            </label>
            <input
              id="secret-cat"
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Ej.: El fútbol, Coches..."
              className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="secret-level" className="text-sm font-semibold text-zinc-200">
              Nivel de dificultad
            </label>
            <div id="secret-level" className="grid grid-cols-3 gap-2">
              {(['A1', 'A2', 'B1'] as DifficultyLevel[]).map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevel(lv)}
                  className={`py-2.5 rounded-xl font-mono-num text-sm font-bold border transition-all cursor-pointer ${
                    level === lv
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {lv}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="secret-def" className="text-sm font-semibold text-zinc-200">
            Definición en español
          </label>
          <input
            id="secret-def"
            type="text"
            value={definitionEs}
            onChange={(e) => setDefinitionEs(e.target.value)}
            placeholder="Explica la palabra sin decirla..."
            className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="secret-hint" className="text-sm font-semibold text-zinc-200">
              Pista especial
            </label>
            <input
              id="secret-hint"
              type="text"
              value={hintEs}
              onChange={(e) => setHintEs(e.target.value)}
              placeholder="Ej.: Empieza por C y está en el estadio."
              className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="secret-hy" className="text-sm font-semibold text-zinc-200">
              Traducción al armenio (opcional)
            </label>
            <input
              id="secret-hy"
              type="text"
              value={translationHy}
              onChange={(e) => setTranslationHy(e.target.value)}
              placeholder="Օրինակ՝ Հաղթանակ"
              className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        {savedNotice && (
          <div className="flex items-center gap-2 text-sm text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 px-4 py-2.5 rounded-xl">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            className="px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 text-zinc-950 hover:brightness-110 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-lg"
          >
            <Lock className="w-4 h-4" />
            <span>Crear tablero secreto</span>
          </button>

          <button
            type="button"
            onClick={handleSavePermanent}
            className="px-5 py-3 rounded-xl font-semibold text-sm bg-zinc-900 text-amber-200 border border-amber-500/45 hover:bg-amber-500/15 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Guardar en Mis Palabras</span>
          </button>
        </div>
      </form>

      {/* Right: Frases Secretas & Saved Custom Words */}
      <div className="lg:col-span-5 space-y-5">
        <div className="rounded-2xl bg-zinc-950/90 border border-zinc-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-2xl font-bold text-amber-300 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-orange-400" />
              <span>Ronda Final · Frases secretas</span>
            </h3>
            <span className="font-mono-num text-xs text-zinc-400">{secretPhrases.length} frases</span>
          </div>
          <p className="text-xs text-zinc-400 mb-3">
            Lanza al instante expresiones completas y frases futboleras en el tablero oculto.
          </p>
          <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
            {secretPhrases.map((phrase, idx) => (
              <div
                key={phrase.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 hover:border-amber-500/45 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs text-zinc-300 font-medium truncate">
                    Frase #{idx + 1} · {phrase.word.split(' ').length} palabras · Nivel {phrase.level}
                  </p>
                  <p className="text-[11px] text-zinc-500 truncate">{phrase.hintEs}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onPlaySecretPhrase(phrase)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500/20 text-amber-200 border border-amber-500/40 hover:bg-amber-500 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1"
                >
                  <Play className="w-3 h-3 fill-current" /> Jugar
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-zinc-950/90 border border-zinc-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-2xl font-bold text-zinc-100">
              Mis palabras guardadas
            </h3>
            <span className="font-mono-num text-xs text-amber-400">{customWords.length}</span>
          </div>
          {customWords.length === 0 ? (
            <p className="text-xs text-zinc-400">
              Aún no has añadido palabras propias. Escribe una en el formulario y pulsa «Guardar en Mis Palabras».
            </p>
          ) : (
            <div className="space-y-2 max-h-[190px] overflow-y-auto pr-1">
              {customWords.map((cw) => (
                <div
                  key={cw.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs"
                >
                  <span className="text-zinc-200 font-medium truncate">
                    {cw.level} · {cw.definitionEs}
                  </span>
                  <button
                    type="button"
                    onClick={() => onPlaySecretPhrase(cw)}
                    className="px-2.5 py-1 rounded bg-orange-500/20 text-orange-200 hover:bg-orange-500 hover:text-zinc-950 font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Jugar
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface TeacherPanelViewProps {
  currentActiveWord: string;
  currentActiveCategory: string;
  currentActiveTranslationHy: string;
  customWords: WordItem[];
  history: RoundHistoryEntry[];
  onJumpToWord: (item: WordItem) => void;
  onJumpToGrammar: (task: GrammarTask) => void;
  onDeleteCustomWord: (id: string) => void;
  onClearHistory: () => void;
}

export const TeacherPanelView: React.FC<TeacherPanelViewProps> = ({
  currentActiveWord,
  currentActiveCategory,
  currentActiveTranslationHy,
  customWords,
  history,
  onJumpToWord,
  onJumpToGrammar,
  onDeleteCustomWord,
  onClearHistory,
}) => {
  const [tab, setTab] = useState<'VOCAB' | 'GRAMMAR' | 'HISTORY'>('VOCAB');
  const [selectedCat, setSelectedCat] = useState<string>('futbol');
  const [searchQuery, setSearchQuery] = useState('');
  const [showLiveAnswer, setShowLiveAnswer] = useState(false);

  const allWords = useMemo(() => [...ALL_BASE_WORDS, ...customWords], [customWords]);

  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allWords.filter((w) => {
      const catMatch = selectedCat === 'ALL' ? true : w.categoryId === selectedCat;
      const queryMatch =
        !q ||
        w.word.toLowerCase().includes(q) ||
        w.translationHy.toLowerCase().includes(q) ||
        w.definitionEs.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [allWords, selectedCat, searchQuery]);

  const filteredGrammar = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GRAMMAR_TASKS.filter(
      (g) =>
        !q ||
        g.answer.toLowerCase().includes(q) ||
        g.tense.toLowerCase().includes(q) ||
        g.fullSentenceEs.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <div className="space-y-6">
      {/* Live Current Round Answer Card (Protected behind toggle) */}
      <div className="rounded-2xl bg-zinc-950/95 border border-amber-500/45 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-orange-400">
            PANEL EXCLUSIVO DE LA PROFESORA · RESPUESTA EN CURSO
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            {showLiveAnswer ? (
              <>
                <span className="font-display text-3xl font-extrabold text-amber-300">
                  {currentActiveWord}
                </span>
                <span className="text-sm text-zinc-300">· {currentActiveTranslationHy}</span>
                <span className="text-xs text-zinc-400">({currentActiveCategory})</span>
              </>
            ) : (
              <span className="text-sm text-zinc-400">
                Respuesta oculta para proteger la pantalla si Raz está mirando.
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowLiveAnswer((p) => !p)}
          className="px-4 py-2.5 rounded-xl font-semibold text-sm bg-zinc-900 text-amber-200 border border-amber-500/45 hover:bg-amber-500/15 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showLiveAnswer ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          <span>{showLiveAnswer ? 'Ocultar respuesta actual' : 'Ver respuesta actual'}</span>
        </button>
      </div>

      {/* Sub-navigation & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800 w-fit">
          <button
            type="button"
            onClick={() => setTab('VOCAB')}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              tab === 'VOCAB' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Banco de palabras ({allWords.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('GRAMMAR')}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              tab === 'GRAMMAR' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <span>Gramática ({GRAMMAR_TASKS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('HISTORY')}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              tab === 'HISTORY' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Historial ({history.length})</span>
          </button>
        </div>

        {tab !== 'HISTORY' && (
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar palabra, verbo o traducción..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
            />
          </div>
        )}
      </div>

      {/* Tab 1: Complete Vocabulary Answer Key */}
      {tab === 'VOCAB' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCat('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                selectedCat === 'ALL'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Todas ({allWords.length})
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  selectedCat === c.id
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {c.nameEs}
              </button>
            ))}
            {customWords.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedCat('custom')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  selectedCat === 'custom'
                    ? 'bg-orange-500/20 border-orange-400 text-orange-200'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Mis palabras ({customWords.length})
              </button>
            )}
          </div>

          <div className="rounded-2xl bg-zinc-950/90 border border-zinc-800 overflow-hidden">
            <div className="overflow-x-auto max-h-[520px]">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-900 text-xs text-zinc-400 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3">Palabra</th>
                    <th className="px-4 py-3">Armenio</th>
                    <th className="px-4 py-3">Nivel</th>
                    <th className="px-4 py-3">Pista</th>
                    <th className="px-4 py-3 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {filteredWords.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-900/50">
                      <td className="px-4 py-3 font-bold text-amber-300 whitespace-nowrap">
                        {item.word}
                      </td>
                      <td className="px-4 py-3 text-zinc-200">{item.translationHy}</td>
                      <td className="px-4 py-3 font-mono-num text-zinc-400">{item.level}</td>
                      <td className="px-4 py-3 text-zinc-400 text-xs max-w-md">
                        {item.hintEs}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => speakSpanish(item.word)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-amber-300 cursor-pointer"
                            title="Escuchar"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onJumpToWord(item)}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500/20 text-amber-200 border border-amber-500/40 hover:bg-amber-500 hover:text-zinc-950 cursor-pointer"
                          >
                            Cargar
                          </button>
                          {item.isCustom && (
                            <button
                              type="button"
                              onClick={() => onDeleteCustomWord(item.id)}
                              className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                              title="Eliminar palabra propia"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Grammar Answer Key */}
      {tab === 'GRAMMAR' && (
        <div className="rounded-2xl bg-zinc-950/90 border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto max-h-[540px]">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-900 text-xs text-zinc-400 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3">Tiempo</th>
                  <th className="px-4 py-3">Ejercicio</th>
                  <th className="px-4 py-3">Respuesta</th>
                  <th className="px-4 py-3">Armenio</th>
                  <th className="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {filteredGrammar.map((g) => (
                  <tr key={g.id} className="hover:bg-zinc-900/50">
                    <td className="px-4 py-3 text-xs font-semibold text-orange-400 whitespace-nowrap">
                      {g.tense}
                    </td>
                    <td className="px-4 py-3 text-zinc-200">
                      {g.sentenceTemplate}{' '}
                      <span className="text-zinc-400">({g.infinitive})</span>
                    </td>
                    <td className="px-4 py-3 font-bold text-amber-300 whitespace-nowrap">
                      {g.answer}
                    </td>
                    <td className="px-4 py-3 text-zinc-300 text-xs">{g.answerHy}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onJumpToGrammar(g)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500/20 text-amber-200 border border-amber-500/40 hover:bg-amber-500 hover:text-zinc-950 cursor-pointer whitespace-nowrap"
                      >
                        Jugar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Round History */}
      {tab === 'HISTORY' && (
        <div className="rounded-2xl bg-zinc-950/90 border border-zinc-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-2xl font-bold text-zinc-100">
              Historial de rondas jugadas
            </h3>
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-400 border border-zinc-800 hover:text-rose-300 hover:border-rose-500/40 cursor-pointer"
              >
                Limpiar historial
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="text-sm text-zinc-400 py-8 text-center">
              Todavía no hay rondas completadas. ¡Adivina tu primera palabra para empezar el historial!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-zinc-400 border-b border-zinc-800">
                  <tr>
                    <th className="py-2.5 pr-4">Palabra</th>
                    <th className="py-2.5 pr-4">Categoría</th>
                    <th className="py-2.5 pr-4">Ganador</th>
                    <th className="py-2.5 pr-4">Nivel</th>
                    <th className="py-2.5 text-right">Puntos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-4 font-bold text-amber-300">{h.word}</td>
                      <td className="py-2.5 pr-4 text-zinc-300">{h.category}</td>
                      <td className="py-2.5 pr-4 text-zinc-200">{h.winner}</td>
                      <td className="py-2.5 pr-4 font-mono-num text-zinc-400">{h.level}</td>
                      <td className="py-2.5 text-right font-mono-num font-bold text-orange-400">
                        +{h.pointsEarned}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
