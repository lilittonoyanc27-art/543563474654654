import { CopaProgress, RoundHistoryEntry, WordItem } from './types';

export const SPANISH_ALPHABET = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I',
  'J', 'K', 'L', 'M', 'N', 'Ñ', 'O', 'P', 'Q',
  'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
] as const;

export const SPANISH_VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export const FRIENDLY_MISS_MESSAGES = [
  '¡Buen intento!',
  '¡Sigue jugando!',
  '¡Casi lo tienes!',
  '¡Prueba con otra letra!',
  '¡Vamos, capitán!',
];

export function getRandomFriendlyMessage(): string {
  return FRIENDLY_MISS_MESSAGES[Math.floor(Math.random() * FRIENDLY_MISS_MESSAGES.length)];
}

/**
 * Normalizes Spanish accented vowels (Á, É, Í, Ó, Ú, Ü) to their base vowel
 * while preserving Ñ as a distinct 27th Spanish letter.
 */
export function normalizeSpanishLetter(char: string): string {
  const upper = char.toUpperCase();
  if (upper === 'Ñ') return 'Ñ';
  switch (upper) {
    case 'Á':
      return 'A';
    case 'É':
      return 'E';
    case 'Í':
      return 'I';
    case 'Ó':
      return 'O';
    case 'Ú':
    case 'Ü':
      return 'U';
    default:
      return upper;
  }
}

export function isSpanishLetter(char: string): boolean {
  const norm = normalizeSpanishLetter(char);
  return /^[A-ZÑ]$/.test(norm);
}

export function normalizeFullGuess(text: string): string {
  return text
    .trim()
    .split('')
    .map((ch) => normalizeSpanishLetter(ch))
    .join('')
    .replace(/[^A-ZÑ0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getUniqueTargetLetters(phrase: string): string[] {
  const set = new Set<string>();
  for (const ch of phrase) {
    if (isSpanishLetter(ch)) {
      set.add(normalizeSpanishLetter(ch));
    }
  }
  return Array.from(set);
}

export function countLetterOccurrences(phrase: string, baseLetter: string): number {
  const target = normalizeSpanishLetter(baseLetter);
  let count = 0;
  for (const ch of phrase) {
    if (isSpanishLetter(ch) && normalizeSpanishLetter(ch) === target) {
      count += 1;
    }
  }
  return count;
}

export function isWordSolved(phrase: string, revealedLetters: Set<string>): boolean {
  const needed = getUniqueTargetLetters(phrase);
  if (needed.length === 0) return false;
  return needed.every((l) => revealedLetters.has(l));
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Web Speech API for Spanish pronunciation
export function speakSpanish(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-ES';
    utterance.rate = 0.94;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const spanishVoice =
      voices.find((v) => v.lang.toLowerCase() === 'es-es') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('es'));
    if (spanishVoice) {
      utterance.voice = spanishVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis failures gracefully
  }
}

// Web Audio API Sound Effects & Optional Background TV-Show Music
class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private musicEnabled = false;
  private musicInterval: number | null = null;
  private musicStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (enabled) {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playTick(): void {
    if (!this.sfxEnabled) return;
    this.playTone(920, 0.035, 'square', 0.045);
    this.playTone(340, 0.03, 'triangle', 0.04);
  }

  public playLetterReveal(count = 1): void {
    if (!this.sfxEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const hits = Math.min(Math.max(count, 1), 4);
    for (let i = 0; i < hits; i += 1) {
      this.playTone(notes[i], 0.18, 'triangle', 0.11, i * 0.075);
      this.playTone(notes[i] * 2, 0.12, 'sine', 0.04, i * 0.075);
    }
  }

  public playMiss(): void {
    if (!this.sfxEnabled) return;
    this.playTone(280, 0.14, 'sine', 0.07, 0);
    this.playTone(230, 0.2, 'sine', 0.06, 0.11);
  }

  public playBonus(): void {
    if (!this.sfxEnabled) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => this.playTone(n, 0.16, 'triangle', 0.09, idx * 0.06));
  }

  public playGoal(): void {
    if (!this.sfxEnabled) return;
    // Stadium brass horn + celebratory triad
    this.playTone(261.63, 0.35, 'sawtooth', 0.07, 0);
    this.playTone(329.63, 0.35, 'sawtooth', 0.07, 0.06);
    this.playTone(392.0, 0.45, 'sawtooth', 0.08, 0.12);
    this.playTone(523.25, 0.55, 'triangle', 0.12, 0.18);
    this.playApplause(0.7);
  }

  public playPenaltyKick(): void {
    if (!this.sfxEnabled) return;
    this.playTone(130, 0.09, 'sine', 0.14, 0);
    this.playTone(85, 0.08, 'triangle', 0.12, 0.02);
  }

  public playVictory(): void {
    if (!this.sfxEnabled) return;
    const fanfare = [
      { f: 523.25, d: 0.16, t: 0 },
      { f: 659.25, d: 0.16, t: 0.12 },
      { f: 783.99, d: 0.18, t: 0.24 },
      { f: 1046.5, d: 0.42, t: 0.36 },
      { f: 783.99, d: 0.16, t: 0.54 },
      { f: 1046.5, d: 0.55, t: 0.68 },
    ];
    fanfare.forEach((n) => {
      this.playTone(n.f, n.d, 'triangle', 0.11, n.t);
      this.playTone(n.f / 2, n.d, 'sawtooth', 0.04, n.t);
    });
    this.playApplause(1.2);
  }

  public playApplause(durationSec = 0.9): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const sampleRate = ctx.sampleRate;
      const length = Math.floor(sampleRate * durationSec);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        const env = Math.sin((Math.PI * i) / length);
        const burst = 0.65 + 0.35 * Math.sin(i / 420);
        data[i] = (Math.random() * 2 - 1) * env * burst * 0.25;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 0.8;

      const gain = ctx.createGain();
      gain.gain.value = 0.16;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    } catch {
      // Ignore audio errors
    }
  }

  private startMusicLoop(): void {
    this.stopMusicLoop();
    const bassLine = [130.81, 130.81, 164.81, 196.0, 174.61, 174.61, 196.0, 146.83];
    const leadLine = [523.25, 0, 659.25, 587.33, 523.25, 0, 783.99, 659.25];
    this.musicInterval = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const idx = this.musicStep % bassLine.length;
      this.playTone(bassLine[idx], 0.22, 'triangle', 0.032, 0);
      if (leadLine[idx] > 0) {
        this.playTone(leadLine[idx], 0.18, 'sine', 0.022, 0.02);
      }
      this.musicStep += 1;
    }, 340);
  }

  private stopMusicLoop(): void {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const soundEngine = new SoundEngine();

// localStorage persistence
const STORAGE_KEYS = {
  HISTORY: 'raz7_ruleta_history_v1',
  CUSTOM_WORDS: 'raz7_ruleta_custom_words_v1',
  COPA: 'raz7_ruleta_copa_v1',
  BEST_SCORE: 'raz7_ruleta_best_score_v1',
};

export const DEFAULT_COPA_PROGRESS: CopaProgress = {
  currentStageIndex: 0,
  stageWordsSolved: 0,
  totalGoals: 0,
  penaltiesScored: 0,
  penaltiesTaken: 0,
  completedStages: [],
  champion: false,
};

export function loadHistory(): RoundHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(entries: RoundHistoryEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(entries.slice(0, 80)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomWords(): WordItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_WORDS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomWords(words: WordItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_WORDS, JSON.stringify(words));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCopaProgress(): CopaProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.COPA);
    if (!raw) return DEFAULT_COPA_PROGRESS;
    return { ...DEFAULT_COPA_PROGRESS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_COPA_PROGRESS;
  }
}

export function saveCopaProgress(progress: CopaProgress): void {
  try {
    localStorage.setItem(STORAGE_KEYS.COPA, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadBestScore(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BEST_SCORE);
    return raw ? Number(raw) || 0 : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): void {
  try {
    const current = loadBestScore();
    if (score > current) {
      localStorage.setItem(STORAGE_KEYS.BEST_SCORE, String(score));
    }
  } catch {
    // Ignore
  }
}
