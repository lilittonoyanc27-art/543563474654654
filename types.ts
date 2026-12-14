export type DifficultyLevel = 'A1' | 'A2' | 'B1';

export type GameMode =
  | 'RAZ_VS_PROFESORA'
  | 'RAZ_VS_ORDENADOR'
  | 'INDIVIDUAL'
  | 'EQUIPO';

export type AppSection =
  | 'RULETA'
  | 'GRAMATICA'
  | 'COPA'
  | 'SECRETA'
  | 'PROFESORA';

export type WheelSectorType =
  | 'POINTS'
  | 'PREMIO_SORPRESA'
  | 'DOBLE'
  | 'PIERDES_TURNO'
  | 'COMODIN'
  | 'LETRA_GRATIS'
  | 'PISTA_ESPECIAL'
  | 'PENALTI'
  | 'GOL'
  | 'SUPERGOL';

export interface WheelSector {
  id: string;
  label: string;
  shortLabel: string;
  armenianLabel: string;
  type: WheelSectorType;
  points: number;
  color: string;
  textColor: string;
  descriptionEs: string;
  descriptionHy: string;
}

export interface CategoryInfo {
  id: string;
  nameEs: string;
  nameHy: string;
  group: 'deporte' | 'ocio' | 'viajes' | 'vida' | 'lengua' | 'especial';
}

export interface WordItem {
  id: string;
  word: string;
  categoryId: string;
  level: DifficultyLevel;
  definitionEs: string;
  definitionHy: string;
  translationHy: string;
  hintEs: string;
  hintHy: string;
  exampleEs: string;
  exampleHy: string;
  isCustom?: boolean;
  isPhrase?: boolean;
}

export type GrammarTense =
  | 'Pretérito indefinido'
  | 'Presente'
  | 'Pretérito perfecto'
  | 'Pretérito imperfecto'
  | 'Pretérito pluscuamperfecto'
  | 'Futuro simple'
  | 'Condicional simple';

export interface GrammarTask {
  id: string;
  tense: GrammarTense;
  level: DifficultyLevel;
  sentenceTemplate: string;
  infinitive: string;
  answer: string;
  answerHy: string;
  fullSentenceEs: string;
  fullSentenceHy: string;
  explanationEs: string;
  explanationHy: string;
  hintEs: string;
  hintHy: string;
}

export interface ConversationQuestion {
  questionEs: string;
  questionHy: string;
  shortStudentEs: string;
  shortStudentHy: string;
  detailedStudentEs: string;
  detailedStudentHy: string;
  teacherExampleEs: string;
  teacherExampleHy: string;
}

export interface PlayerState {
  id: string;
  name: string;
  isBot: boolean;
  score: number;
  goals: number;
  comodines: number;
  doubleNext: boolean;
  roundsWon: number;
}

export interface CopaStage {
  id: string;
  index: number;
  nameEs: string;
  nameHy: string;
  opponentName: string;
  wordsRequired: number;
  rewardMedalEs: string;
  rewardMedalHy: string;
  categoryPool: string[];
}

export interface CopaProgress {
  currentStageIndex: number;
  stageWordsSolved: number;
  totalGoals: number;
  penaltiesScored: number;
  penaltiesTaken: number;
  completedStages: string[];
  champion: boolean;
}

export interface RoundHistoryEntry {
  id: string;
  timestamp: number;
  word: string;
  category: string;
  mode: GameMode;
  section: 'RULETA' | 'GRAMATICA' | 'COPA' | 'SECRETA';
  winner: string;
  pointsEarned: number;
  level: DifficultyLevel;
}

export interface SecretChallenge {
  word: string;
  category: string;
  definitionEs: string;
  hintEs: string;
  translationHy: string;
  level: DifficultyLevel;
  creator: 'RAZ' | 'PROFESORA';
}
