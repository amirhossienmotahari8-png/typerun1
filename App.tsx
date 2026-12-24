import { useCallback, useEffect, useState } from "react";
import { HomeScreen } from "./components/HomeScreen";
import { RaceSetupModal } from "./components/RaceSetupModal";
import { RaceScreen } from "./components/RaceScreen";
import { GarageScreen } from "./components/GarageScreen";
import { ShopScreen } from "./components/ShopScreen";
import { StatsScreen } from "./components/StatsScreen";
import { SettingsScreen } from "./components/SettingsScreen";
import { PAINT_COLORS, RIM_SPECS, getCarById } from "./game/data";
import { soundEngine } from "./game/audio";
import { loadSaveData, resetSaveData, saveGameData } from "./game/storage";
import {
  CarSpec,
  DifficultyId,
  PlayerSaveData,
  PlayerSettings,
  RaceMode,
  RaceResultSummary,
  RimId,
  ScreenId,
  TrackId,
} from "./game/types";

export function App() {
  const [save, setSave] = useState<PlayerSaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<ScreenId>("home");
  const [setupModalMode, setSetupModalMode] = useState<RaceMode | null>(null);
  const [activeRaceMode, setActiveRaceMode] = useState<RaceMode>("ai");
  const [selectedTrackId, setSelectedTrackId] = useState<TrackId>(
    save.settings.preferredTrackId
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyId>(
    save.settings.preferredDifficulty
  );
  const [raceInstanceKey, setRaceInstanceKey] = useState<number>(0);
  const [garageInitialCarId, setGarageInitialCarId] = useState<string | undefined>(
    undefined
  );

  // Sync audio enabled flag with persisted settings
  useEffect(() => {
    soundEngine.setEnabled(save.settings.soundEnabled);
  }, [save.settings.soundEnabled]);

  // Persist save automatically whenever state changes
  useEffect(() => {
    saveGameData(save);
  }, [save]);

  const updateSettings = useCallback((partial: Partial<PlayerSettings>) => {
    setSave((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setSave((prev) => {
      const nextSound = !prev.settings.soundEnabled;
      soundEngine.setEnabled(nextSound);
      if (nextSound) {
        soundEngine.playClick();
      }
      return {
        ...prev,
        settings: {
          ...prev.settings,
          soundEnabled: nextSound,
        },
      };
    });
  }, []);

  const handleStartRaceFromModal = useCallback(() => {
    if (!setupModalMode) return;
    setActiveRaceMode(setupModalMode);
    setSave((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        preferredTrackId: selectedTrackId,
        preferredDifficulty: selectedDifficulty,
      },
    }));
    setSetupModalMode(null);
    setRaceInstanceKey((k) => k + 1);
    setScreen("race");
  }, [selectedDifficulty, selectedTrackId, setupModalMode]);

  const handleFinishRace = useCallback((summary: RaceResultSummary) => {
    setSave((prev) => {
      const activeCar = getCarById(prev.activeCarId);
      const isWin = summary.mode === "ai" && summary.position === 1;
      const isPodium = summary.mode === "ai" && summary.position <= 3;

      const prevBestTrack = prev.stats.bestWpmByTrack[summary.track.id] ?? 0;

      const newHistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dateIso: new Date().toISOString(),
        mode: summary.mode,
        trackId: summary.track.id,
        difficulty: summary.difficulty.id,
        position: summary.position,
        totalRacers: summary.totalRacers,
        wpm: summary.wpm,
        accuracy: summary.accuracy,
        correctWords: summary.correctWords,
        errors: summary.errors,
        timeSeconds: summary.timeSeconds,
        coinsEarned: summary.totalCoins,
        carName: activeCar.name,
      };

      return {
        ...prev,
        coins: prev.coins + summary.totalCoins,
        stats: {
          totalRaces: prev.stats.totalRaces + 1,
          wins: prev.stats.wins + (isWin ? 1 : 0),
          podiums: prev.stats.podiums + (isPodium ? 1 : 0),
          soloRaces: prev.stats.soloRaces + (summary.mode === "solo" ? 1 : 0),
          bestWpm: Math.max(prev.stats.bestWpm, summary.wpm),
          bestAccuracy: Math.max(prev.stats.bestAccuracy, summary.accuracy),
          mostCorrectWords: Math.max(prev.stats.mostCorrectWords, summary.correctWords),
          bestRaceTime:
            summary.mode === "ai"
              ? prev.stats.bestRaceTime === null
                ? summary.timeSeconds
                : Math.min(prev.stats.bestRaceTime, summary.timeSeconds)
              : prev.stats.bestRaceTime,
          totalWordsTyped: prev.stats.totalWordsTyped + summary.correctWords,
          totalCoinsEarned: prev.stats.totalCoinsEarned + summary.totalCoins,
          bestWpmByTrack: {
            ...prev.stats.bestWpmByTrack,
            [summary.track.id]: Math.max(prevBestTrack, summary.wpm),
          },
        },
        history: [newHistoryEntry, ...prev.history].slice(0, 20),
      };
    });
  }, []);

  const handleSelectActiveCar = useCallback((carId: string) => {
    setSave((prev) => {
      if (!prev.ownedCars[carId]) return prev;
      return {
        ...prev,
        activeCarId: carId,
      };
    });
  }, []);

  const handleBuyCar = useCallback(
    (car: CarSpec): boolean => {
      let success = false;
      setSave((prev) => {
        if (prev.ownedCars[car.id]) return prev;
        if (prev.coins < car.price || prev.stats.bestWpm < car.minWpm) return prev;
        success = true;
        return {
          ...prev,
          coins: prev.coins - car.price,
          ownedCars: {
            ...prev.ownedCars,
            [car.id]: {
              carId: car.id,
              paintId: car.defaultPaintId,
              rimId: car.defaultRimId,
            },
          },
          activeCarId: car.id,
        };
      });
      // Synchronously check against current save too because React batches setters
      return (
        !save.ownedCars[car.id] &&
        save.coins >= car.price &&
        save.stats.bestWpm >= car.minWpm
      ) || success;
    },
    [save.coins, save.ownedCars, save.stats.bestWpm]
  );

  const handleApplyOrBuyPaint = useCallback(
    (carId: string, paintId: string): boolean => {
      const paint = PAINT_COLORS.find((p) => p.id === paintId);
      if (!paint) return false;
      const alreadyUnlocked = save.unlockedPaints.includes(paintId);
      if (!alreadyUnlocked && save.coins < paint.price) return false;

      setSave((prev) => {
        if (!prev.ownedCars[carId]) return prev;
        const unlocked = prev.unlockedPaints.includes(paintId);
        if (!unlocked && prev.coins < paint.price) return prev;
        return {
          ...prev,
          coins: unlocked ? prev.coins : prev.coins - paint.price,
          unlockedPaints: unlocked
            ? prev.unlockedPaints
            : [...prev.unlockedPaints, paintId],
          ownedCars: {
            ...prev.ownedCars,
            [carId]: {
              ...prev.ownedCars[carId],
              paintId,
            },
          },
        };
      });
      return true;
    },
    [save.coins, save.unlockedPaints]
  );

  const handleApplyOrBuyRim = useCallback(
    (carId: string, rimId: RimId): boolean => {
      const rim = RIM_SPECS.find((r) => r.id === rimId);
      if (!rim) return false;
      const alreadyUnlocked = save.unlockedRims.includes(rimId);
      if (!alreadyUnlocked && save.coins < rim.price) return false;

      setSave((prev) => {
        if (!prev.ownedCars[carId]) return prev;
        const unlocked = prev.unlockedRims.includes(rimId);
        if (!unlocked && prev.coins < rim.price) return prev;
        return {
          ...prev,
          coins: unlocked ? prev.coins : prev.coins - rim.price,
          unlockedRims: unlocked ? prev.unlockedRims : [...prev.unlockedRims, rimId],
          ownedCars: {
            ...prev.ownedCars,
            [carId]: {
              ...prev.ownedCars[carId],
              rimId,
            },
          },
        };
      });
      return true;
    },
    [save.coins, save.unlockedRims]
  );

  const handleResetAll = useCallback(() => {
    const fresh = resetSaveData();
    setSave(fresh);
    setSelectedTrackId(fresh.settings.preferredTrackId);
    setSelectedDifficulty(fresh.settings.preferredDifficulty);
  }, []);

  return (
    <div dir="rtl" className="min-h-screen bg-[#13161e] text-slate-100">
      {screen === "home" && (
        <HomeScreen
          save={save}
          onStartAiRace={() => setSetupModalMode("ai")}
          onStartSoloRace={() => setSetupModalMode("solo")}
          onOpenGarage={() => {
            setGarageInitialCarId(save.activeCarId);
            setScreen("garage");
          }}
          onOpenShop={() => setScreen("shop")}
          onOpenStats={() => setScreen("stats")}
          onOpenSettings={() => setScreen("settings")}
          onToggleSound={handleToggleSound}
        />
      )}

      {setupModalMode && (
        <RaceSetupModal
          mode={setupModalMode}
          save={save}
          selectedTrackId={selectedTrackId}
          selectedDifficulty={selectedDifficulty}
          onSelectTrack={setSelectedTrackId}
          onSelectDifficulty={setSelectedDifficulty}
          onClose={() => setSetupModalMode(null)}
          onStart={handleStartRaceFromModal}
          onOpenGarage={() => {
            setGarageInitialCarId(save.activeCarId);
            setScreen("garage");
          }}
        />
      )}

      {screen === "race" && (
        <RaceScreen
          key={raceInstanceKey}
          mode={activeRaceMode}
          trackId={selectedTrackId}
          difficulty={selectedDifficulty}
          save={save}
          onFinishRace={handleFinishRace}
          onExit={() => setScreen("home")}
          onOpenShop={() => setScreen("shop")}
          onRestart={() => setRaceInstanceKey((k) => k + 1)}
        />
      )}

      {screen === "garage" && (
        <GarageScreen
          save={save}
          initialCarId={garageInitialCarId}
          onBack={() => setScreen("home")}
          onSelectActiveCar={handleSelectActiveCar}
          onBuyCar={handleBuyCar}
          onApplyOrBuyPaint={handleApplyOrBuyPaint}
          onApplyOrBuyRim={handleApplyOrBuyRim}
        />
      )}

      {screen === "shop" && (
        <ShopScreen
          save={save}
          onBack={() => setScreen("home")}
          onBuyCar={handleBuyCar}
          onSelectActiveCar={handleSelectActiveCar}
          onInspectInGarage={(carId) => {
            setGarageInitialCarId(carId);
            setScreen("garage");
          }}
        />
      )}

      {screen === "stats" && (
        <StatsScreen save={save} onBack={() => setScreen("home")} />
      )}

      {screen === "settings" && (
        <SettingsScreen
          settings={save.settings}
          onUpdateSettings={updateSettings}
          onResetAllData={handleResetAll}
          onBack={() => setScreen("home")}
        />
      )}
    </div>
  );
}

export default App;
