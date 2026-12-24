export type ScreenId =
  | "home"
  | "race"
  | "garage"
  | "shop"
  | "stats"
  | "settings";

export type RaceMode = "ai" | "solo";

export type DifficultyId = "easy" | "medium" | "hard" | "legend";

export type TrackId = "hemmat" | "alborz" | "persiangulf" | "azadi";

export type RimId = "sport5" | "turbine" | "honeycomb" | "carbon" | "chrome";

export type CarBodyStyle =
  | "hatchback"
  | "sedan"
  | "coupe"
  | "muscle"
  | "supercar"
  | "hypercar";

export interface PaintColor {
  id: string;
  name: string;
  hex: string;
  highlight: string;
  dark: string;
  price: number; // 0 = free basic color
}

export interface RimSpec {
  id: RimId;
  name: string;
  description: string;
  price: number;
  spokes: number;
}

export interface CarSpec {
  id: string;
  name: string;
  subtitle: string;
  bodyStyle: CarBodyStyle;
  price: number;
  minWpm: number;
  maxSpeed: number; // km/h
  acceleration: number; // 0-100 rating
  handling: number; // error recovery / brake stability 0-100
  defaultPaintId: string;
  defaultRimId: RimId;
  description: string;
  badgeColor: string;
}

export interface OwnedCarConfig {
  carId: string;
  paintId: string;
  rimId: RimId;
}

export interface TrackSpec {
  id: TrackId;
  name: string;
  location: string;
  environment: "city-dusk" | "mountain-day" | "coastal" | "night-circuit";
  lengthMeters: number;
  baseReward: number;
  difficultyBias: DifficultyId;
  description: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  accentHex: string;
}

export interface DifficultySpec {
  id: DifficultyId;
  name: string;
  description: string;
  rewardMultiplier: number;
  aiMinWpm: number;
  aiMaxWpm: number;
  aiErrorRate: number;
  badgeColor: string;
}

export interface RacePassage {
  id: string;
  difficulty: DifficultyId;
  category: string;
  text: string;
}

export interface RivalProfile {
  id: string;
  name: string;
  carId: string;
  paintId: string;
  rimId: RimId;
  skillOffset: number; // multiplier around difficulty range
}

export interface RacerState {
  id: string;
  name: string;
  isPlayer: boolean;
  carSpec: CarSpec;
  paint: PaintColor;
  rimId: RimId;
  lane: number; // 0..3 (0 = top lane, 3 = bottom lane)
  distance: number; // meters traveled
  speed: number; // m/s (multiply by 3.6 for km/h)
  wheelAngle: number;
  finished: boolean;
  finishTime: number | null; // seconds
  isBraking: boolean;
  boostTimer: number;
  wpm: number;
  aiNextEventTime?: number;
  aiTargetWpm?: number;
  aiBurstFactor?: number;
}

export interface RaceHistoryEntry {
  id: string;
  dateIso: string;
  mode: RaceMode;
  trackId: TrackId;
  difficulty: DifficultyId;
  position: number;
  totalRacers: number;
  wpm: number;
  accuracy: number;
  correctWords: number;
  errors: number;
  timeSeconds: number;
  coinsEarned: number;
  carName: string;
}

export interface PlayerSettings {
  soundEnabled: boolean;
  relaxedZwnj: boolean; // Accept space instead of half-space ZWNJ
  normalizeArabicChars: boolean; // Normalize ي/ك to ی/ک
  cameraShake: boolean;
  preferredDifficulty: DifficultyId;
  preferredTrackId: TrackId;
}

export interface PlayerSaveData {
  coins: number;
  ownedCars: Record<string, OwnedCarConfig>;
  unlockedPaints: string[];
  unlockedRims: RimId[];
  activeCarId: string;
  stats: {
    totalRaces: number;
    wins: number;
    podiums: number;
    soloRaces: number;
    bestWpm: number;
    bestAccuracy: number;
    mostCorrectWords: number;
    bestRaceTime: number | null;
    totalWordsTyped: number;
    totalCoinsEarned: number;
    bestWpmByTrack: Partial<Record<TrackId, number>>;
  };
  history: RaceHistoryEntry[];
  settings: PlayerSettings;
}

export interface RaceResultSummary {
  mode: RaceMode;
  track: TrackSpec;
  difficulty: DifficultySpec;
  position: number;
  totalRacers: number;
  wpm: number;
  accuracy: number;
  correctWords: number;
  totalWords: number;
  errors: number;
  timeSeconds: number;
  baseCoins: number;
  positionBonus: number;
  accuracyBonus: number;
  recordBonus: number;
  totalCoins: number;
  isNewBestWpm: boolean;
  isNewBestTime: boolean;
  newlyUnlockedCars: CarSpec[];
  standings: {
    id: string;
    name: string;
    isPlayer: boolean;
    finishTime: number | null;
    distance: number;
    carName: string;
    paintHex: string;
  }[];
}
