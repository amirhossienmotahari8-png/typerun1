import { CAR_SPECS, PAINT_COLORS, RIM_SPECS } from "./data";
import { PlayerSaveData, PlayerSettings, RimId } from "./types";

const STORAGE_KEY = "ranande_taipi_save_v1";

export function createDefaultSave(): PlayerSaveData {
  const starterCar = CAR_SPECS[0];
  return {
    coins: 500, // Small welcome bonus so player can explore customization early
    ownedCars: {
      [starterCar.id]: {
        carId: starterCar.id,
        paintId: starterCar.defaultPaintId,
        rimId: starterCar.defaultRimId,
      },
    },
    unlockedPaints: PAINT_COLORS.filter((p) => p.price === 0).map((p) => p.id),
    unlockedRims: RIM_SPECS.filter((r) => r.price === 0).map((r) => r.id) as RimId[],
    activeCarId: starterCar.id,
    stats: {
      totalRaces: 0,
      wins: 0,
      podiums: 0,
      soloRaces: 0,
      bestWpm: 0,
      bestAccuracy: 0,
      mostCorrectWords: 0,
      bestRaceTime: null,
      totalWordsTyped: 0,
      totalCoinsEarned: 0,
      bestWpmByTrack: {},
    },
    history: [],
    settings: {
      soundEnabled: true,
      relaxedZwnj: true,
      normalizeArabicChars: true,
      cameraShake: true,
      preferredDifficulty: "easy",
      preferredTrackId: "hemmat",
    },
  };
}

export function loadSaveData(): PlayerSaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    const defaults = createDefaultSave();

    const mergedSettings: PlayerSettings = {
      ...defaults.settings,
      ...(parsed.settings ?? {}),
    };

    return {
      coins: typeof parsed.coins === "number" ? Math.max(0, parsed.coins) : defaults.coins,
      ownedCars:
        parsed.ownedCars && Object.keys(parsed.ownedCars).length > 0
          ? parsed.ownedCars
          : defaults.ownedCars,
      unlockedPaints: Array.isArray(parsed.unlockedPaints)
        ? Array.from(new Set([...defaults.unlockedPaints, ...parsed.unlockedPaints]))
        : defaults.unlockedPaints,
      unlockedRims: Array.isArray(parsed.unlockedRims)
        ? (Array.from(new Set([...defaults.unlockedRims, ...parsed.unlockedRims])) as RimId[])
        : defaults.unlockedRims,
      activeCarId:
        parsed.activeCarId && parsed.ownedCars?.[parsed.activeCarId]
          ? parsed.activeCarId
          : defaults.activeCarId,
      stats: {
        ...defaults.stats,
        ...(parsed.stats ?? {}),
        bestWpmByTrack: {
          ...(parsed.stats?.bestWpmByTrack ?? {}),
        },
      },
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 20) : [],
      settings: mergedSettings,
    };
  } catch {
    return createDefaultSave();
  }
}

export function saveGameData(data: PlayerSaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetSaveData(): PlayerSaveData {
  const fresh = createDefaultSave();
  saveGameData(fresh);
  return fresh;
}
