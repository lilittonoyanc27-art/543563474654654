import React, { useState } from 'react';
import { Trophy, Award, Target, RotateCcw, Play, CheckCircle2, Shield } from 'lucide-react';
import { CopaProgress } from './types';
import { COPA_STAGES } from './grammarAndConvData';
import { ClickToTranslate } from './ClickToTranslate';
import { soundEngine, speakSpanish } from './audioAndUtils';

const TROPHY_IMG = '/src/assets/images/copa_raz_trophy_1797237257202.jpg';

interface PenaltyShootoutModalProps {
  open: boolean;
  titleEs: string;
  subtitleEs: string;
  shooterName: string;
  onFinish: (scored: boolean) => void;
}

const TARGET_ZONES = [
  { id: 'tl', label: 'Escuadra izq.', x: -120, y: -110 },
  { id: 'tc', label: 'Centro alto', x: 0, y: -115 },
  { id: 'tr', label: 'Escuadra der.', x: 120, y: -110 },
  { id: 'bl', label: 'Abajo izq.', x: -115, y: -45 },
  { id: 'bc', label: 'Centro raso', x: 0, y: -45 },
  { id: 'br', label: 'Abajo der.', x: 115, y: -45 },
];

export const PenaltyShootoutModal: React.FC<PenaltyShootoutModalProps> = ({
  open,
  titleEs,
  subtitleEs,
  shooterName,
  onFinish,
}) => {
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [keeperZone, setKeeperZone] = useState<string | null>(null);
  const [result, setResult] = useState<'GOAL' | 'SAVED' | null>(null);

  if (!open) return null;

  const handleShoot = (zoneId: string) => {
    if (selectedZone !== null) return;
    soundEngine.playPenaltyKick();
    setSelectedZone(zoneId);

    // Keeper guesses randomly among 6 zones (so Raz has ~83% chance to score for fun!)
    const randomKeeper = TARGET_ZONES[Math.floor(Math.random() * TARGET_ZONES.length)].id;
    setKeeperZone(randomKeeper);

    const scored = zoneId !== randomKeeper;
    window.setTimeout(() => {
      setResult(scored ? 'GOAL' : 'SAVED');
      if (scored) {
        soundEngine.playGoal();
        speakSpanish('¡Golazo de Raz!');
      } else {
        soundEngine.playMiss();
        speakSpanish('¡Buen intento, capitán!');
      }
    }, 440);
  };

  const handleClose = () => {
    const scored = result === 'GOAL';
    setSelectedZone(null);
    setKeeperZone(null);
    setResult(null);
    onFinish(scored);
  };

  const activeZoneObj = TARGET_ZONES.find((z) => z.id === selectedZone);
  const keeperZoneObj = TARGET_ZONES.find((z) => z.id === keeperZone);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-zinc-950 border-2 border-amber-500/60 p-5 sm:p-7 shadow-[0_25px_70px_rgba(0,0,0,0.9)]">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-semibold text-orange-400 uppercase tracking-wider">
              {shooterName} · Punto de penalti
            </p>
            <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-amber-300 mt-0.5">
              <ClickToTranslate spanish={titleEs} inline />
            </h3>
            <div className="text-sm text-zinc-300 mt-1">
              <ClickToTranslate spanish={subtitleEs} />
            </div>
          </div>
          <Target className="w-9 h-9 text-orange-400 shrink-0" />
        </div>

        {/* Interactive Stadium Goal Pitch */}
        <div className="relative rounded-xl overflow-hidden bg-gradient-to-b from-zinc-900 via-emerald-950/60 to-emerald-900/40 border border-zinc-700 p-4 sm:p-6">
          {/* Goal Frame */}
          <div className="relative mx-auto max-w-lg border-t-[6px] border-x-[6px] border-zinc-100 rounded-t-lg bg-zinc-950/60 p-3 grid grid-cols-3 gap-2.5">
            {TARGET_ZONES.map((zone) => {
              const isPicked = selectedZone === zone.id;
              const isKeeperHere = keeperZone === zone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  disabled={selectedZone !== null}
                  onClick={() => handleShoot(zone.id)}
                  className={`relative h-20 sm:h-24 rounded-lg border border-dashed flex flex-col items-center justify-center text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    isPicked && result === 'GOAL'
                      ? 'bg-amber-500/35 border-amber-300 text-amber-100'
                      : isPicked && result === 'SAVED'
                      ? 'bg-rose-500/30 border-rose-400 text-rose-200'
                      : 'bg-zinc-900/50 border-zinc-600/70 text-zinc-300 hover:bg-orange-500/20 hover:border-amber-400 hover:text-amber-200'
                  }`}
                >
                  <span>{zone.label}</span>
                  {isKeeperHere && (
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-orange-300">
                      <Shield className="w-3.5 h-3.5" /> Portero
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Goalkeeper & Ball Pitch Area */}
          <div className="relative h-28 flex items-end justify-center pt-6">
            {/* Goalkeeper silhouette */}
            <div
              className="absolute top-3 transition-transform duration-300 text-xs font-bold text-zinc-200 bg-zinc-800/90 border border-zinc-600 px-3 py-1 rounded-md"
              style={{
                transform: keeperZoneObj
                  ? `translate(${keeperZoneObj.x * 0.7}px, ${keeperZoneObj.y * 0.15}px)`
                  : 'translate(0px, 0px)',
              }}
            >
              PORTERO
            </div>

            {/* Football */}
            <div
              className={`w-11 h-11 rounded-full bg-gradient-to-br from-white via-zinc-200 to-zinc-400 border-2 border-zinc-900 shadow-lg flex items-center justify-center text-zinc-950 font-display font-extrabold text-sm ${
                activeZoneObj ? 'animate-ball-shoot' : ''
              }`}
              style={
                activeZoneObj
                  ? ({
                      '--ball-x': `${activeZoneObj.x}px`,
                      '--ball-y': `${activeZoneObj.y - 35}px`,
                    } as React.CSSProperties)
                  : undefined
              }
            >
              7
            </div>
          </div>
        </div>

        {/* Result Banner */}
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            {result === null && (
              <ClickToTranslate
                spanish="Elige una zona de la portería para lanzar tu disparo."
                className="text-sm text-zinc-300"
              />
            )}
            {result === 'GOAL' && (
              <div className="space-y-1">
                <p className="font-display text-3xl font-extrabold text-amber-400">
                  <ClickToTranslate spanish="¡GOOOOOL!" inline />
                </p>
                <p className="text-sm text-emerald-300">
                  ¡Disparo imparable por la escuadra! +500 puntos y +1 gol.
                </p>
              </div>
            )}
            {result === 'SAVED' && (
              <div className="space-y-1">
                <p className="font-display text-2xl font-bold text-orange-300">
                  <ClickToTranslate
                    spanish="¡Paró el portero! ¡Buen intento, capitán!"
                    inline
                  />
                </p>
                <p className="text-sm text-zinc-300">
                  ¡Sigue jugando! En la próxima ocasión marcarás seguro.
                </p>
              </div>
            )}
          </div>

          {result !== null && (
            <button
              type="button"
              onClick={handleClose}
              className="px-6 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950 hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              Continuar partido
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface CopaRazViewProps {
  progress: CopaProgress;
  onPlayCopaRound: () => void;
  onPracticePenalty: () => void;
  onResetCopa: () => void;
}

export const CopaRazView: React.FC<CopaRazViewProps> = ({
  progress,
  onPlayCopaRound,
  onPracticePenalty,
  onResetCopa,
}) => {
  const currentStage = COPA_STAGES[Math.min(progress.currentStageIndex, COPA_STAGES.length - 1)];

  return (
    <div className="space-y-6">
      {/* Header Banner with Trophy & Football Scoreboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-2xl bg-zinc-950/90 border border-amber-500/40 p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-400 font-semibold">
              <span>TORNEO OFICIAL</span>
              <span aria-hidden="true">·</span>
              <span>6 ETAPAS</span>
              <span aria-hidden="true">·</span>
              <span>CADA PALABRA = OPORTUNIDAD DE GOL</span>
            </div>
            <h2 className="font-display text-4xl sm:text-5xl font-extrabold text-zinc-50 mt-2 tracking-wide">
              <ClickToTranslate spanish="La Copa RAZ 7" inline />
            </h2>
            <p className="text-zinc-300 text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
              <ClickToTranslate
                spanish="Supera las seis fases del campeonato adivinando palabras en español y lanzando penaltis decisivos hasta levantar la Copa RAZ 7."
                armenian="Անցիր առաջնության վեց փուլերը՝ գուշակելով իսպաներեն բառեր և կատարելով վճռորոշ տասնմեկմետրանոցներ, մինչև բարձրացնես ՌԱԶ 7 Գավաթը։"
              />
            </p>
          </div>

          {/* Football Broadcast Scoreboard */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 border-t border-zinc-800">
            <div>
              <p className="text-xs text-zinc-400">Fase actual</p>
              <p className="font-display text-2xl font-bold text-amber-400 mt-0.5">
                {progress.champion ? 'Campeón' : currentStage.nameEs}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Goles marcados</p>
              <p className="font-mono-num text-2xl font-bold text-zinc-50 mt-0.5">
                {progress.totalGoals}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Penaltis anotados</p>
              <p className="font-mono-num text-2xl font-bold text-orange-400 mt-0.5">
                {progress.penaltiesScored}/{progress.penaltiesTaken}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Medallas ganadas</p>
              <p className="font-mono-num text-2xl font-bold text-yellow-300 mt-0.5">
                {progress.completedStages.length}/6
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onPlayCopaRound}
              className="px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 text-zinc-950 hover:brightness-110 transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {progress.champion
                  ? 'Jugar partido de exhibición'
                  : `Jugar: ${currentStage.nameEs} (${progress.stageWordsSolved}/${currentStage.wordsRequired})`}
              </span>
            </button>

            <button
              type="button"
              onClick={onPracticePenalty}
              className="px-5 py-3 rounded-xl font-semibold text-sm bg-zinc-900 text-amber-200 border border-amber-500/45 hover:bg-amber-500/15 transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Target className="w-4 h-4 text-orange-400" />
              <span>Tanda de penaltis</span>
            </button>

            <button
              type="button"
              onClick={onResetCopa}
              className="px-4 py-3 rounded-xl font-medium text-sm bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-zinc-200 hover:border-zinc-600 transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reiniciar torneo</span>
            </button>
          </div>
        </div>

        {/* Golden Trophy Card */}
        <div className="lg:col-span-4 rounded-2xl overflow-hidden bg-zinc-950 border border-amber-500/40 relative min-h-[260px] flex flex-col justify-end">
          <img
            src={TROPHY_IMG}
            alt="Trofeo dorado de La Copa RAZ 7"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent" />
          <div className="relative z-10 p-5">
            {progress.champion ? (
              <>
                <p className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                  Ceremonia de premiación
                </p>
                <p className="font-display text-3xl font-extrabold text-yellow-300 mt-0.5">
                  <ClickToTranslate spanish="¡CAMPEÓN DE LA COPA RAZ 7!" inline />
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-amber-400">Premio de la Gran Final</p>
                <p className="font-display text-2xl font-bold text-zinc-50 mt-0.5">
                  Trofeo de Oro RAZ 7
                </p>
                <p className="text-xs text-zinc-300 mt-1">
                  Próximo rival: {currentStage.opponentName}
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 6 Tournament Stages Progression */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {COPA_STAGES.map((stage) => {
          const isCompleted = progress.completedStages.includes(stage.id);
          const isCurrent = !progress.champion && progress.currentStageIndex === stage.index;
          const isLocked = !isCompleted && !isCurrent && progress.currentStageIndex < stage.index;

          return (
            <div
              key={stage.id}
              className={`rounded-xl p-5 border transition-all ${
                isCurrent
                  ? 'bg-zinc-900/95 border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.18)]'
                  : isCompleted
                  ? 'bg-zinc-950/90 border-emerald-500/45'
                  : 'bg-zinc-950/70 border-zinc-800/90 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono-num text-zinc-400">Etapa 0{stage.index + 1}</span>
                {isCompleted ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completada
                  </span>
                ) : isCurrent ? (
                  <span className="text-amber-400 font-semibold">En juego</span>
                ) : (
                  <span className="text-zinc-500">{isLocked ? 'Próxima' : 'Lista'}</span>
                )}
              </div>

              <h3 className="font-display text-2xl font-bold text-zinc-100 mt-1.5">
                <ClickToTranslate spanish={stage.nameEs} armenian={stage.nameHy} inline />
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Rival: <span className="text-zinc-200 font-medium">{stage.opponentName}</span>
              </p>

              <div className="mt-4 pt-3 border-t border-zinc-800/90 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  {stage.index === 5 ? <Trophy className="w-4 h-4" /> : <Award className="w-4 h-4" />}
                  <ClickToTranslate
                    spanish={stage.rewardMedalEs}
                    armenian={stage.rewardMedalHy}
                    inline
                  />
                </span>
                <span className="font-mono-num text-zinc-400">
                  {isCompleted
                    ? `${stage.wordsRequired}/${stage.wordsRequired}`
                    : isCurrent
                    ? `${progress.stageWordsSolved}/${stage.wordsRequired}`
                    : `0/${stage.wordsRequired}`}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Grand Final Award Ceremony Banner */}
      {progress.champion && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-yellow-500/20 border-2 border-amber-400 p-6 text-center">
          <Trophy className="w-12 h-12 text-amber-300 mx-auto mb-2" />
          <h3 className="font-display text-4xl font-extrabold text-amber-300">
            ¡CEREMONIA DE PREMIACIÓN — CAMPEÓN ABSOLUTO!
          </h3>
          <p className="text-zinc-200 mt-2 max-w-2xl mx-auto text-sm sm:text-base">
            <ClickToTranslate
              spanish="¡Enhorabuena, Raz! Has conquistado las seis fases de La Copa RAZ 7, has ganado todas las medallas y has demostrado un español de campeón."
              armenian="Շնորհավո՛ր, Ռա՛զ։ Դու հաղթահարեցիր ՌԱԶ 7 Գավաթի բոլոր վեց փուլերը, նվաճեցիր բոլոր մեդալները և ցույց տվեցիր չեմպիոնական իսպաներեն։"
            />
          </p>
        </div>
      )}
    </div>
  );
};
