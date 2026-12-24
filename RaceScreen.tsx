import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CAR_SPECS,
  DIFFICULTY_SPECS,
  RIVAL_PROFILES,
  getCarById,
  getPaintById,
  getPassageForRace,
  getTrackById,
} from "../game/data";
import { soundEngine } from "../game/audio";
import {
  compareWordInput,
  describeExpectedChar,
  formatNumberFa,
  formatTimeFa,
  hasHalfSpace,
  toPersianDigits,
  tokenizePassage,
  visualizeHalfSpace,
} from "../game/persian";
import { RaceCanvasEffects, getHorizonY, renderRaceWorld } from "../game/raceRenderer";
import {
  DifficultyId,
  PlayerSaveData,
  RaceMode,
  RaceResultSummary,
  RacerState,
  TrackId,
} from "../game/types";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Coins,
  Flag,
  Gauge,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trophy,
  Home,
} from "lucide-react";

interface RaceScreenProps {
  mode: RaceMode;
  trackId: TrackId;
  difficulty: DifficultyId;
  save: PlayerSaveData;
  onFinishRace: (summary: RaceResultSummary) => void;
  onExit: () => void;
  onOpenShop: () => void;
  onRestart: () => void;
}

type RacePhase = "countdown" | "racing" | "gliding" | "finished";

export const RaceScreen: React.FC<RaceScreenProps> = ({
  mode,
  trackId,
  difficulty,
  save,
  onFinishRace,
  onExit,
  onOpenShop,
  onRestart,
}) => {
  const track = useMemo(() => getTrackById(trackId), [trackId]);
  const diffSpec = useMemo(() => DIFFICULTY_SPECS[difficulty], [difficulty]);
  const passage = useMemo(() => getPassageForRace(difficulty), [difficulty]);
  const targetWords = useMemo(() => tokenizePassage(passage.text), [passage.text]);

  const activeCfg = save.ownedCars[save.activeCarId];
  const playerCar = useMemo(() => getCarById(save.activeCarId), [save.activeCarId]);
  const playerPaint = useMemo(
    () => getPaintById(activeCfg?.paintId ?? playerCar.defaultPaintId),
    [activeCfg?.paintId, playerCar.defaultPaintId]
  );
  const playerRim = activeCfg?.rimId ?? playerCar.defaultRimId;

  // Refs for smooth 60fps simulation without React re-render bottlenecks
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const effectsRef = useRef<RaceCanvasEffects>(new RaceCanvasEffects());
  const racersRef = useRef<RacerState[]>([]);
  const phaseRef = useRef<RacePhase>("countdown");
  const isPausedRef = useRef<boolean>(false);
  const raceElapsedRef = useRef<number>(0);
  const cameraDistRef = useRef<number>(0);
  const resultSubmittedRef = useRef<boolean>(false);

  // Typing telemetry refs (single source of truth for physics + final stats)
  const wordIndexRef = useRef<number>(0);
  const correctCharsRef = useRef<number>(0);
  const totalKeystrokesRef = useRef<number>(0);
  const errorCountRef = useRef<number>(0);
  const comboRef = useRef<number>(0);
  const prevMatchedInWordRef = useRef<number>(0);
  const hadErrorInWordRef = useRef<boolean>(false);
  const glideTargetSpeedRef = useRef<number>(0);
  const lastFeedbackTimeRef = useRef<number>(0);

  // React UI state (updated smoothly at readable intervals)
  const [phase, setPhase] = useState<RacePhase>("countdown");
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [wordIndex, setWordIndex] = useState<number>(0);
  const [typedValue, setTypedValue] = useState<string>("");
  const [hasErrorFlash, setHasErrorFlash] = useState<boolean>(false);
  const [floatingNotice, setFloatingNotice] = useState<{
    id: number;
    text: string;
    tone: "good" | "bad" | "boost";
  } | null>(null);
  const [hud, setHud] = useState({
    speedKmh: 0,
    wpm: 0,
    accuracy: 100,
    position: 1,
    totalRacers: mode === "ai" ? 4 : 1,
    progressPct: 0,
    elapsed: 0,
    combo: 0,
    errors: 0,
    correctWords: 0,
    racerMarkers: [] as { id: string; isPlayer: boolean; pct: number; color: string }[],
  });
  const [resultSummary, setResultSummary] = useState<RaceResultSummary | null>(null);
  const [viewportH, setViewportH] = useState<number>(
    typeof window !== "undefined" ? window.visualViewport?.height ?? window.innerHeight : 720
  );

  // Handle Android Gboard soft keyboard viewport resizing smoothly!
  useEffect(() => {
    const updateViewport = () => {
      const h = window.visualViewport?.height ?? window.innerHeight;
      setViewportH(Math.round(h));
    };
    updateViewport();
    window.visualViewport?.addEventListener("resize", updateViewport);
    window.addEventListener("resize", updateViewport);
    return () => {
      window.visualViewport?.removeEventListener("resize", updateViewport);
      window.removeEventListener("resize", updateViewport);
    };
  }, []);

  const showFloatingNotice = useCallback((text: string, tone: "good" | "bad" | "boost") => {
    const now = performance.now();
    if (now - lastFeedbackTimeRef.current < 150 && tone === "good") return;
    lastFeedbackTimeRef.current = now;
    setFloatingNotice({ id: now, text, tone });
  }, []);

  const focusInput = useCallback(() => {
    if (phaseRef.current === "finished" || isPausedRef.current) return;
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  // Initialize racers array (Player + optional 3 diverse AI rivals)
  useEffect(() => {
    const list: RacerState[] = [];
    const playerLane = mode === "ai" ? 1 : 1;

    list.push({
      id: "player",
      name: "شما",
      isPlayer: true,
      carSpec: playerCar,
      paint: playerPaint,
      rimId: playerRim,
      lane: playerLane,
      distance: 0,
      speed: 0,
      wheelAngle: 0,
      finished: false,
      finishTime: null,
      isBraking: false,
      boostTimer: 0,
      wpm: 0,
    });

    if (mode === "ai") {
      const shuffled = [...RIVAL_PROFILES].sort(() => Math.random() - 0.5).slice(0, 3);
      const otherLanes = [0, 2, 3];
      shuffled.forEach((prof, idx) => {
        const car = getCarById(prof.carId);
        const paint = getPaintById(prof.paintId);
        const baseTargetWpm =
          diffSpec.aiMinWpm + Math.random() * (diffSpec.aiMaxWpm - diffSpec.aiMinWpm);
        list.push({
          id: prof.id,
          name: prof.name,
          isPlayer: false,
          carSpec: car,
          paint,
          rimId: prof.rimId,
          lane: otherLanes[idx],
          distance: 0,
          speed: 0,
          wheelAngle: 0,
          finished: false,
          finishTime: null,
          isBraking: false,
          boostTimer: 0,
          wpm: baseTargetWpm * prof.skillOffset,
          aiTargetWpm: baseTargetWpm * prof.skillOffset,
          aiNextEventTime: 1.5 + Math.random() * 2.5,
          aiBurstFactor: 0.9 + Math.random() * 0.25,
        });
      });
    }

    racersRef.current = list;
    effectsRef.current.reset();
    cameraDistRef.current = 0;
    raceElapsedRef.current = 0;
    resultSubmittedRef.current = false;
  }, [diffSpec.aiMaxWpm, diffSpec.aiMinWpm, mode, playerCar, playerPaint, playerRim]);

  // Countdown sequence (3 -> 2 -> 1 -> GO!)
  useEffect(() => {
    soundEngine.setEnabled(save.settings.soundEnabled);
    soundEngine.unlock();
    soundEngine.startEngine();

    let count = 3;
    setCountdownNum(3);
    soundEngine.playCountdownBeep(false);

    const timer = window.setInterval(() => {
      if (isPausedRef.current) return;
      count -= 1;
      if (count > 0) {
        setCountdownNum(count);
        soundEngine.playCountdownBeep(false);
      } else if (count === 0) {
        setCountdownNum(0);
        soundEngine.playCountdownBeep(true);
        phaseRef.current = "racing";
        setPhase("racing");
        // Focus real Android keyboard immediately upon race start!
        setTimeout(() => {
          inputRef.current?.focus({ preventScroll: true });
        }, 60);
      } else {
        setCountdownNum(-1);
        window.clearInterval(timer);
      }
    }, 850);

    return () => {
      window.clearInterval(timer);
      soundEngine.stopEngine();
    };
  }, [save.settings.soundEnabled]);

  // Calculate final live stats & finish race!
  const finalizeRace = useCallback(
    (finalTime: number) => {
      if (resultSubmittedRef.current) return;
      resultSubmittedRef.current = true;
      phaseRef.current = "finished";
      setPhase("finished");
      soundEngine.stopEngine();

      const racers = racersRef.current;
      const player = racers.find((r) => r.isPlayer)!;
      player.finished = true;
      player.finishTime = finalTime;

      const sorted = [...racers].sort((a, b) => {
        if (a.finished && b.finished) {
          return (a.finishTime ?? 9999) - (b.finishTime ?? 9999);
        }
        if (a.finished) return -1;
        if (b.finished) return 1;
        return b.distance - a.distance;
      });

      const position = sorted.findIndex((r) => r.isPlayer) + 1;
      const mins = Math.max(0.05, finalTime / 60);
      const wpm = Math.round(correctCharsRef.current / 5 / mins);
      const accuracy =
        totalKeystrokesRef.current > 0
          ? Math.max(
              0,
              Math.min(
                100,
                Math.round(
                  ((totalKeystrokesRef.current - errorCountRef.current) /
                    totalKeystrokesRef.current) *
                    100
                )
              )
            )
          : 100;

      // Coin rewards calculation
      const baseCoins = Math.round(track.baseReward * diffSpec.rewardMultiplier);
      const posMult =
        mode === "solo" ? 0.65 : position === 1 ? 0.6 : position === 2 ? 0.35 : position === 3 ? 0.15 : 0;
      const positionBonus = Math.round(baseCoins * posMult);
      const accuracyBonus = accuracy >= 96 ? Math.round(baseCoins * 0.25) : accuracy >= 90 ? Math.round(baseCoins * 0.12) : 0;
      const isNewBestWpm = wpm > save.stats.bestWpm;
      const isNewBestTime =
        mode === "ai" &&
        (save.stats.bestRaceTime === null || finalTime < save.stats.bestRaceTime);
      const recordBonus = isNewBestWpm ? 150 : 0;
      const totalCoins = baseCoins + positionBonus + accuracyBonus + recordBonus;

      // Check newly unlocked cars via WPM gate
      const prevBest = save.stats.bestWpm;
      const newlyUnlockedCars = CAR_SPECS.filter(
        (c) => !save.ownedCars[c.id] && c.minWpm > prevBest && c.minWpm <= wpm
      );

      if (mode === "solo" || position <= 2) {
        soundEngine.playVictory();
        const canvas = canvasRef.current;
        if (canvas) {
          effectsRef.current.spawnFinishConfetti(canvas.clientWidth || 400, canvas.clientHeight || 220);
        }
      } else {
        soundEngine.playDefeat();
      }

      const summary: RaceResultSummary = {
        mode,
        track,
        difficulty: diffSpec,
        position,
        totalRacers: racers.length,
        wpm,
        accuracy,
        correctWords: wordIndexRef.current,
        totalWords: targetWords.length,
        errors: errorCountRef.current,
        timeSeconds: finalTime,
        baseCoins,
        positionBonus,
        accuracyBonus,
        recordBonus,
        totalCoins,
        isNewBestWpm,
        isNewBestTime,
        newlyUnlockedCars,
        standings: sorted.map((r) => ({
          id: r.id,
          name: r.isPlayer ? "شما" : r.name,
          isPlayer: r.isPlayer,
          finishTime: r.finishTime,
          distance: r.distance,
          carName: r.carSpec.name,
          paintHex: r.paint.hex,
        })),
      };

      setResultSummary(summary);
      onFinishRace(summary);
    },
    [diffSpec, mode, onFinishRace, save.ownedCars, save.stats.bestRaceTime, save.stats.bestWpm, targetWords.length, track]
  );

  // Main 60fps Game Simulation + Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;
    let dustTimer = 0;

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      // Responsive crisp HiDPI canvas sizing
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(100, Math.round(rect.width * dpr));
      const targetH = Math.max(80, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const width = rect.width;
      const height = rect.height;

      const racers = racersRef.current;
      const player = racers.find((r) => r.isPlayer);

      if (!isPausedRef.current && player) {
        const curPhase = phaseRef.current;
        if (curPhase === "racing" || curPhase === "gliding") {
          raceElapsedRef.current += dt;
        }

        // Player Physics (STRICTLY NO auto-move during "racing" phase!)
        if (curPhase === "racing") {
          const maxSpeedMs = player.carSpec.maxSpeed / 3.6;
          // Responsive deceleration decays car smoothly to a full stop (0 km/h) when player stops typing!
          const speedRatio = player.speed / Math.max(1, maxSpeedMs);
          const speedDrop = player.isBraking ? 44 : 18 + speedRatio * 28;
          player.speed = Math.max(0, player.speed - speedDrop * dt);

          // Clear boost flash gradually
          if (player.boostTimer > 0) {
            player.boostTimer = Math.max(0, player.boostTimer - dt);
          }

          // Anchor physical road progress closely to passage typing progress so players truly race the full text!
          const estPassageWords = Math.max(10, passage.text.length / 5);
          const expectedMetersPerWord = track.lengthMeters / estPassageWords;
          const typedFraction = Math.min(
            1,
            correctCharsRef.current / Math.max(1, passage.text.length)
          );
          const progressAnchorDist = typedFraction * track.lengthMeters * 0.96;

          // Combine momentum advance (never auto-cruising past a small lead ahead of actual typing!)
          const speedToWorldFactor = Math.max(0.18, Math.min(0.65, expectedMetersPerWord / 34));
          const maxAllowedLead = progressAnchorDist + expectedMetersPerWord * 1.15;
          const nextDist = player.distance + player.speed * speedToWorldFactor * dt;
          player.distance = Math.min(
            track.lengthMeters - 0.5,
            Math.max(player.distance, Math.min(maxAllowedLead, nextDist))
          );

          // Keep subtle rubber-free pull only when behind actual typed characters (so fast typers feel every keystroke!)
          if (player.distance < progressAnchorDist) {
            player.distance += (progressAnchorDist - player.distance) * Math.min(1, dt * 4.5);
          }

          player.wheelAngle += player.speed * dt * 0.44;

          // Dust & sparks emission based on real movement
          dustTimer += dt;
          if (player.speed > 5 && dustTimer > 0.06) {
            dustTimer = 0;
            const playerScreenX = Math.max(82, Math.min(width * 0.28, 220)) + (player.distance - cameraDistRef.current) * Math.max(12, Math.min(20, width * 0.025));
            const hY = getHorizonY(height);
            const laneH = (height - (hY + 8)) / 4;
            const laneY = hY + 8 + laneH * player.lane + laneH * 0.72;
            effectsRef.current.spawnDust(playerScreenX - 28, laneY, speedRatio);
            if (player.boostTimer > 0) {
              effectsRef.current.spawnBoostSparks(playerScreenX - 38, laneY - 6);
            }
          }
        } else if (curPhase === "gliding") {
          // After player finishes typing the entire passage:
          // Car moves smoothly to the finish line at speed proportional to player's final performance!
          const targetMs = glideTargetSpeedRef.current;
          player.speed += (targetMs - player.speed) * Math.min(1, dt * 4);
          player.distance += Math.max(14, player.speed * 0.42) * dt;
          player.wheelAngle += player.speed * dt * 0.44;
          player.boostTimer = 0.25;

          if (player.distance >= track.lengthMeters) {
            player.distance = track.lengthMeters;
            finalizeRace(raceElapsedRef.current);
          }
        }

        // AI Rivals Physics (realistic bursts, micro-pauses, occasional errors)
        if (curPhase === "racing" || curPhase === "gliding") {
          for (const r of racers) {
            if (r.isPlayer || r.finished) continue;

            // Update fluctuating AI rhythm every few seconds
            if (raceElapsedRef.current >= (r.aiNextEventTime ?? 2)) {
              r.aiNextEventTime = raceElapsedRef.current + 1.4 + Math.random() * 2.2;
              const didMistake = Math.random() < diffSpec.aiErrorRate;
              if (didMistake) {
                r.aiBurstFactor = 0.42;
                r.isBraking = true;
                setTimeout(() => {
                  r.isBraking = false;
                }, 420);
              } else {
                r.aiBurstFactor = 0.85 + Math.random() * 0.34;
                r.boostTimer = Math.random() < 0.28 ? 0.55 : 0;
              }
            }

            if (r.boostTimer > 0) r.boostTimer = Math.max(0, r.boostTimer - dt);

            // Convert AI WPM realistically to m/s scaled to track length vs average passage word count
            const passageChars = Math.max(80, passage.text.length);
            const estWords = passageChars / 5;
            const metersPerWord = track.lengthMeters / estWords;
            const effectiveWpm = (r.aiTargetWpm ?? 30) * (r.aiBurstFactor ?? 1);
            const targetAiSpeedMs = (effectiveWpm / 60) * metersPerWord * 0.96;

            const maxAiMs = r.carSpec.maxSpeed / 3.6;
            const clampedTarget = Math.min(maxAiMs, Math.max(4, targetAiSpeedMs));
            r.speed += (clampedTarget - r.speed) * Math.min(1, dt * 1.9);
            r.distance += r.speed * dt;
            r.wheelAngle += r.speed * dt * 0.42;
            r.wpm = effectiveWpm;

            if (r.distance >= track.lengthMeters) {
              r.distance = track.lengthMeters;
              r.finished = true;
              r.finishTime = raceElapsedRef.current;
            }
          }
        }

        // Smooth camera tracking with slight speed lead
        const camLead = curPhase === "racing" || curPhase === "gliding" ? Math.min(6, player.speed * 0.14) : 0;
        const targetCam = Math.max(0, player.distance - camLead);
        cameraDistRef.current += (targetCam - cameraDistRef.current) * Math.min(1, dt * 7);

        // Update procedural engine audio RPM dynamically!
        if (curPhase === "racing" || curPhase === "gliding") {
          soundEngine.updateEngine(player.speed * 3.6, player.carSpec.maxSpeed, player.isBraking);
        } else if (curPhase === "countdown") {
          soundEngine.updateEngine(0, player.carSpec.maxSpeed, false);
        }

        effectsRef.current.update(dt);
      }

      // Render frame
      renderRaceWorld(
        ctx,
        width,
        height,
        track,
        racers,
        cameraDistRef.current,
        effectsRef.current,
        countdownNum >= 0 ? countdownNum : null,
        save.settings.cameraShake,
        now / 1000
      );

      // Update React HUD smoothly (~10 Hz)
      hudTimer += dt;
      if (hudTimer >= 0.09 && player) {
        hudTimer = 0;
        const sorted = [...racers].sort((a, b) => {
          if (a.finished && b.finished) return (a.finishTime ?? 0) - (b.finishTime ?? 0);
          if (a.finished) return -1;
          if (b.finished) return 1;
          return b.distance - a.distance;
        });
        const pos = sorted.findIndex((r) => r.isPlayer) + 1;
        const elapsed = raceElapsedRef.current;
        const mins = Math.max(0.08, elapsed / 60);
        const liveWpm =
          elapsed < 0.8 ? 0 : Math.round(correctCharsRef.current / 5 / mins);
        const acc =
          totalKeystrokesRef.current > 0
            ? Math.max(
                0,
                Math.min(
                  100,
                  Math.round(
                    ((totalKeystrokesRef.current - errorCountRef.current) /
                      totalKeystrokesRef.current) *
                      100
                  )
                )
              )
            : 100;

        setHud({
          speedKmh: Math.round(player.speed * 3.6),
          wpm: liveWpm,
          accuracy: acc,
          position: pos,
          totalRacers: racers.length,
          progressPct: Math.min(100, (player.distance / track.lengthMeters) * 100),
          elapsed,
          combo: comboRef.current,
          errors: errorCountRef.current,
          correctWords: wordIndexRef.current,
          racerMarkers: racers.map((r) => ({
            id: r.id,
            isPlayer: r.isPlayer,
            pct: Math.min(100, (r.distance / track.lengthMeters) * 100),
            color: r.isPlayer ? "#fbbf24" : r.paint.hex,
          })),
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [countdownNum, diffSpec.aiErrorRate, finalizeRace, passage.text.length, save.settings.cameraShake, track]);

  // Trigger positive kinetic acceleration impulse on correct typing!
  const applyCorrectTypingImpulse = useCallback(
    (isWordComplete: boolean) => {
      const player = racersRef.current.find((r) => r.isPlayer);
      if (!player || phaseRef.current !== "racing") return;

      const maxSpeedMs = player.carSpec.maxSpeed / 3.6;
      const accelStatFactor = 0.72 + (player.carSpec.acceleration / 100) * 0.65;
      const comboBonus = Math.min(0.45, comboRef.current * 0.015);

      // Punchy acceleration impulse on every correct Persian character!
      const baseThrust = (isWordComplete ? 18.5 : 9.2) * accelStatFactor * (1 + comboBonus);
      player.speed = Math.min(maxSpeedMs, player.speed + baseThrust);
      player.isBraking = false;

      if (isWordComplete) {
        player.boostTimer = 0.42;
        soundEngine.playWordBoost();
      } else {
        soundEngine.playCorrectKey(comboRef.current);
      }
    },
    [targetWords.length, track.lengthMeters]
  );

  // Trigger immediate brake stutter penalty on wrong character!
  const applyErrorBrakePenalty = useCallback(() => {
    const player = racersRef.current.find((r) => r.isPlayer);
    if (!player || phaseRef.current !== "racing") return;

    // Better car handling softens error slowdown slightly
    const penaltyRatio = 0.66 + (player.carSpec.handling / 100) * 0.16;
    player.speed = Math.max(0, player.speed * penaltyRatio - 2.2);
    player.isBraking = true;
    player.boostTimer = 0;
    comboRef.current = 0;

    setHasErrorFlash(true);
    window.setTimeout(() => {
      setHasErrorFlash(false);
      if (player) player.isBraking = false;
    }, 260);

    soundEngine.playError();
    showFloatingNotice("ترمز! اشتباه تایپی", "bad");

    if (save.settings.cameraShake) {
      effectsRef.current.triggerShake(4.8, 0.16);
    }

    const canvas = canvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const playerAnchorX = Math.max(82, Math.min(rect.width * 0.28, 220));
      const hY = getHorizonY(rect.height);
      const laneH = (rect.height - (hY + 8)) / 4;
      const laneY = hY + 8 + laneH * player.lane + laneH * 0.72;
      effectsRef.current.spawnBrakeSmoke(playerAnchorX - 18, laneY);
    }
  }, [save.settings.cameraShake, showFloatingNotice]);

  // Core Persian Gboard / Native Input Handler
  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (phaseRef.current !== "racing" || isPausedRef.current) return;
      const raw = e.target.value;

      // Prevent pasting large chunks of text to keep gameplay 100% fair
      if (raw.length - typedValue.length > 6) {
        return;
      }

      const currentTarget = targetWords[wordIndexRef.current];
      if (!currentTarget) return;

      const isFinalWord = wordIndexRef.current === targetWords.length - 1;
      const cmpSettings = {
        normalizeArabicChars: save.settings.normalizeArabicChars,
        relaxedZwnj: save.settings.relaxedZwnj,
      };
      const rawNoLeading = raw.replace(/\u00A0/g, " ").replace(/^\s+/, "");
      const endsWithSpace = / $/.test(rawNoLeading);
      const trimmed = rawNoLeading.trimEnd();

      // First compare the full input WITH any space so a normal space inside compound words
      // like "آسمان ها" (target "آسمان‌ها") or "می گذرد" (target "می‌گذرد") is accepted seamlessly!
      const fullCmp = compareWordInput(rawNoLeading, currentTarget, cmpSettings);
      const trimmedCmp = endsWithSpace
        ? compareWordInput(trimmed, currentTarget, cmpSettings)
        : fullCmp;

      // Case 1: Player finished the entire word and hit trailing space (or matched final word exactly)
      if ((endsWithSpace && trimmedCmp.isExact) || (isFinalWord && fullCmp.isExact)) {
        const gained = Math.max(0, fullCmp.normalizedTarget.length - prevMatchedInWordRef.current);
        correctCharsRef.current += gained + 1; // +1 for trailing word separator
        totalKeystrokesRef.current += gained + 1;
        comboRef.current += 2;
        prevMatchedInWordRef.current = 0;
        hadErrorInWordRef.current = false;

        applyCorrectTypingImpulse(true);
        if (comboRef.current >= 8 && comboRef.current % 6 === 0) {
          showFloatingNotice(`شتاب عالی! ×${toPersianDigits(comboRef.current)}`, "boost");
        }

        const nextIdx = wordIndexRef.current + 1;
        wordIndexRef.current = nextIdx;
        setWordIndex(nextIdx);
        setTypedValue("");

        if (nextIdx >= targetWords.length) {
          const player = racersRef.current.find((r) => r.isPlayer);
          const elapsed = Math.max(1, raceElapsedRef.current);
          const finalWpm = correctCharsRef.current / 5 / (elapsed / 60);
          const acc =
            totalKeystrokesRef.current > 0
              ? (totalKeystrokesRef.current - errorCountRef.current) / totalKeystrokesRef.current
              : 1;

          if (player && player.distance < track.lengthMeters) {
            const perfSpeedMs = Math.max(
              14,
              Math.min(player.carSpec.maxSpeed / 3.6, (finalWpm / 28) * 34 * (0.65 + acc * 0.45))
            );
            glideTargetSpeedRef.current = perfSpeedMs;
            phaseRef.current = "gliding";
            setPhase("gliding");
            showFloatingNotice("متن کامل شد! حرکت نهایی تا خط پایان", "boost");
          } else {
            finalizeRace(elapsed);
          }
        }
        return;
      }

      // Case 2: Trailing space is a VALID half-space position inside a compound word (e.g. "آسمان " or "می ")
      if (endsWithSpace && fullCmp.isPrefix && !fullCmp.isExact) {
        setTypedValue(rawNoLeading);
        hadErrorInWordRef.current = false;
        if (fullCmp.matchedCount > prevMatchedInWordRef.current) {
          const newlyCorrect = fullCmp.matchedCount - prevMatchedInWordRef.current;
          correctCharsRef.current += newlyCorrect;
          totalKeystrokesRef.current += newlyCorrect;
          comboRef.current += newlyCorrect;
          prevMatchedInWordRef.current = fullCmp.matchedCount;
          applyCorrectTypingImpulse(false);
        }
        return;
      }

      // Case 3: Genuine premature space before finishing word -> error brake stutter
      if (endsWithSpace && !trimmedCmp.isExact) {
        totalKeystrokesRef.current += 1;
        errorCountRef.current += 1;
        applyErrorBrakePenalty();
        setTypedValue(trimmed);
        return;
      }

      // Case 4: Live character-by-character typing check
      setTypedValue(rawNoLeading);

      if (fullCmp.isPrefix) {
        hadErrorInWordRef.current = false;
        if (fullCmp.matchedCount > prevMatchedInWordRef.current) {
          const newlyCorrect = fullCmp.matchedCount - prevMatchedInWordRef.current;
          correctCharsRef.current += newlyCorrect;
          totalKeystrokesRef.current += newlyCorrect;
          comboRef.current += newlyCorrect;
          prevMatchedInWordRef.current = fullCmp.matchedCount;
          applyCorrectTypingImpulse(false);
        } else {
          prevMatchedInWordRef.current = fullCmp.matchedCount;
        }
      } else {
        if (rawNoLeading.length >= typedValue.length) {
          totalKeystrokesRef.current += 1;
          errorCountRef.current += 1;
          if (!hadErrorInWordRef.current) {
            hadErrorInWordRef.current = true;
          }
          applyErrorBrakePenalty();
        }
      }
    },
    [
      applyCorrectTypingImpulse,
      applyErrorBrakePenalty,
      finalizeRace,
      save.settings.normalizeArabicChars,
      save.settings.relaxedZwnj,
      showFloatingNotice,
      targetWords,
      track.lengthMeters,
      typedValue.length,
    ]
  );

  // Current active word visual comparison
  const activeTarget = targetWords[wordIndex] ?? "";
  const activeCompare = useMemo(
    () =>
      compareWordInput(typedValue, activeTarget, {
        normalizeArabicChars: save.settings.normalizeArabicChars,
        relaxedZwnj: save.settings.relaxedZwnj,
      }),
    [activeTarget, save.settings.normalizeArabicChars, save.settings.relaxedZwnj, typedValue]
  );

  const togglePause = () => {
    if (phase === "finished") return;
    const next = !isPaused;
    isPausedRef.current = next;
    setIsPaused(next);
    if (next) {
      soundEngine.stopEngine();
    } else {
      soundEngine.startEngine();
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 80);
    }
  };

  // Detect compact mobile keyboard open mode (viewport height shrinks when Gboard slides up!)
  const isCompactKeyboard = viewportH < 540;
  const completedPreview = targetWords.slice(Math.max(0, wordIndex - 3), wordIndex);
  const upcomingPreview = targetWords.slice(wordIndex + 1, wordIndex + (isCompactKeyboard ? 6 : 9));

  return (
    <div
      style={{ height: `${viewportH}px` }}
      className="fixed inset-x-0 top-0 z-30 flex flex-col bg-[#13161e] overflow-hidden select-none"
    >
      {/* 1. COMPACT TOP BAR (Position, Progress Track, Pause) */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-1.5 bg-[#13161e]/95 border-b border-white/10 z-20">
        <button
          onClick={togglePause}
          className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center text-slate-200 transition shrink-0"
          aria-label="توقف"
        >
          <Pause className="w-4 h-4" />
        </button>

        {/* Live Progress Track with Rival Markers */}
        <div className="flex-1 max-w-md mx-1">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-300 mb-0.5">
            <span className="text-amber-400 truncate max-w-[140px]">{track.name}</span>
            <span className="tabular-nums text-slate-300">
              {toPersianDigits(Math.round(hud.progressPct))}٪
            </span>
          </div>
          <div className="relative h-2.5 rounded-full bg-slate-800 border border-white/10 overflow-visible">
            <div
              className="h-full rounded-full bg-gradient-to-l from-amber-400 to-orange-500 transition-all duration-150"
              style={{ width: `${hud.progressPct}%` }}
            />
            {/* Finish Checkered Cap */}
            <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-2.5 h-3.5 checkered-bar rounded-sm border border-white/40" />
            {/* Car Markers along Progress Bar */}
            {hud.racerMarkers.map((m) => (
              <div
                key={m.id}
                style={{
                  right: `${Math.min(98, Math.max(0, m.pct))}%`,
                  backgroundColor: m.color,
                }}
                className={`absolute top-1/2 -translate-y-1/2 translate-x-1/2 rounded-full transition-all duration-150 ${
                  m.isPlayer
                    ? "w-3.5 h-3.5 ring-2 ring-white shadow-md z-10"
                    : "w-2.5 h-2.5 border border-black/50 opacity-90"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Live Rank Badge */}
        <div className="shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/35">
          <Trophy className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-xs font-extrabold text-amber-300 tabular-nums">
            {mode === "ai"
              ? `${toPersianDigits(hud.position)} از ${toPersianDigits(hud.totalRacers)}`
              : "انفرادی"}
          </span>
        </div>
      </div>

      {/* 2. LIVE 60FPS RACE CANVAS (adapts height automatically above Gboard!) */}
      <div
        onClick={focusInput}
        className={`relative w-full shrink-0 cursor-text overflow-hidden bg-slate-900 ${
          isCompactKeyboard ? "h-[35%] min-h-[128px]" : "flex-1 min-h-[180px] max-h-[48vh]"
        }`}
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Big Dramatic Countdown Overlay */}
        {phase === "countdown" && countdownNum > 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              key={countdownNum}
              className="animate-countdown-pop text-7xl sm:text-8xl font-black text-amber-400 drop-shadow-[0_6px_24px_rgba(0,0,0,0.9)]"
            >
              {toPersianDigits(countdownNum)}
            </div>
          </div>
        )}
        {countdownNum === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="animate-countdown-pop px-7 py-2 rounded-2xl bg-emerald-500/90 text-slate-950 font-black text-3xl sm:text-4xl shadow-2xl">
              حرکت!
            </div>
          </div>
        )}

        {/* Floating Performance Feedback */}
        {floatingNotice && (
          <div
            key={floatingNotice.id}
            className={`animate-float-up pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-extrabold shadow-lg border ${
              floatingNotice.tone === "bad"
                ? "bg-red-500/90 text-white border-red-300"
                : "bg-emerald-500/90 text-slate-950 border-emerald-200"
            }`}
          >
            {floatingNotice.text}
          </div>
        )}

        {/* Time & Combo Corner Badges */}
        <div className="absolute bottom-2 left-2 flex items-center gap-1.5 pointer-events-none">
          <div className="px-2 py-0.5 rounded-lg bg-black/55 backdrop-blur-sm text-[11px] font-bold text-white tabular-nums border border-white/10">
            {formatTimeFa(hud.elapsed)}
          </div>
          {hud.combo >= 4 && (
            <div className="px-2 py-0.5 rounded-lg bg-sky-500/85 text-[11px] font-black text-slate-950 tabular-nums shadow">
              کومبو ×{toPersianDigits(hud.combo)}
            </div>
          )}
        </div>

        {/* Speedometer Floating Corner Badge */}
        <div className="absolute bottom-2 right-2 px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-sm border border-white/15 flex items-baseline gap-1 pointer-events-none">
          <span
            className={`text-lg font-black tabular-nums leading-none ${
              hud.speedKmh >= 190
                ? "text-amber-300"
                : hud.speedKmh === 0
                ? "text-slate-400"
                : "text-emerald-300"
            }`}
          >
            {toPersianDigits(hud.speedKmh)}
          </span>
          <span className="text-[10px] font-bold text-slate-300">کم/س</span>
        </div>
      </div>

      {/* 3. LIVE TELEMETRY STRIP */}
      <div className="shrink-0 grid grid-cols-4 divide-x divide-x-reverse divide-white/10 bg-[#171b26] border-y border-white/10 py-1.5">
        <div className="flex flex-col items-center justify-center px-1">
          <span className="text-[9px] text-slate-400 font-semibold flex items-center gap-1">
            <Gauge className="w-3 h-3 text-amber-400" /> سرعت تایپ
          </span>
          <span className="text-sm font-black text-amber-300 tabular-nums">
            {toPersianDigits(hud.wpm)} <span className="text-[9px] font-semibold">ک/د</span>
          </span>
        </div>
        <div className="flex flex-col items-center justify-center px-1">
          <span className="text-[9px] text-slate-400 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" /> دقت
          </span>
          <span
            className={`text-sm font-black tabular-nums ${
              hud.accuracy >= 95
                ? "text-emerald-300"
                : hud.accuracy >= 85
                ? "text-amber-300"
                : "text-red-300"
            }`}
          >
            {toPersianDigits(hud.accuracy)}٪
          </span>
        </div>
        <div className="flex flex-col items-center justify-center px-1">
          <span className="text-[9px] text-slate-400 font-semibold flex items-center gap-1">
            <Flag className="w-3 h-3 text-sky-400" /> کلمات
          </span>
          <span className="text-sm font-black text-sky-300 tabular-nums">
            {toPersianDigits(hud.correctWords)}/{toPersianDigits(targetWords.length)}
          </span>
        </div>
        <div className="flex flex-col items-center justify-center px-1">
          <span className="text-[9px] text-slate-400 font-semibold flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-red-400" /> اشتباه
          </span>
          <span className="text-sm font-black text-red-300 tabular-nums">
            {toPersianDigits(hud.errors)}
          </span>
        </div>
      </div>

      {/* 4. PERSIAN TYPING CONSOLE (Designed for 100% Native Android Gboard!) */}
      <div
        onClick={focusInput}
        className={`flex-1 flex flex-col justify-between bg-[#13161e] px-3 ${
          isCompactKeyboard ? "py-2" : "py-3 sm:py-4"
        } overflow-hidden cursor-text`}
      >
        {phase === "gliding" ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-2">
            <Sparkles className="w-10 h-10 text-amber-400 animate-bounce" />
            <div className="text-lg font-black text-white">متن کامل شد!</div>
            <div className="text-xs text-emerald-300">
              ماشین با شتاب متناسب با عملکرد شما تا خط پایان پیش می‌رود...
            </div>
          </div>
        ) : (
          <>
            {/* Flowing RTL Passage Context Strip */}
            <div
              className={`rounded-2xl border bg-slate-900/75 px-3 ${
                isCompactKeyboard ? "py-2" : "py-3 sm:py-4"
              } transition-colors ${
                hasErrorFlash
                  ? "border-red-500 animate-shake-x bg-red-950/30"
                  : "border-white/10"
              }`}
            >
              {/* Completed & Upcoming Words Flow (Never breaks Persian ligatures!) */}
              <div
                className={`flex items-center gap-2 overflow-hidden whitespace-nowrap mb-2 ${
                  isCompactKeyboard ? "text-xs" : "text-sm sm:text-base"
                }`}
              >
                {completedPreview.map((w, i) => (
                  <span
                    key={`done-${wordIndex - completedPreview.length + i}`}
                    className="text-emerald-400/75 font-medium shrink-0"
                  >
                    {w}
                  </span>
                ))}

                {/* Active Word Badge in the Flow */}
                <span
                  className={`px-2.5 py-0.5 rounded-xl font-extrabold shrink-0 border ${
                    hasErrorFlash || (!activeCompare.isPrefix && typedValue.length > 0)
                      ? "bg-red-500/20 text-red-200 border-red-400"
                      : "bg-amber-500/20 text-amber-200 border-amber-400/70 animate-pulse-border"
                  }`}
                >
                  {activeTarget}
                </span>

                {upcomingPreview.map((w, i) => (
                  <span
                    key={`up-${wordIndex + 1 + i}`}
                    className="text-slate-300/80 font-medium shrink-0"
                  >
                    {w}
                  </span>
                ))}
              </div>

              {/* Dedicated Active Word Card + Live Native Input Mirror */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-white/10">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-bold text-slate-400">کلمه فعلی:</span>
                  <span
                    className={`font-black tracking-normal text-white ${
                      isCompactKeyboard ? "text-xl" : "text-2xl sm:text-3xl"
                    }`}
                  >
                    {!save.settings.relaxedZwnj && hasHalfSpace(activeTarget)
                      ? visualizeHalfSpace(activeTarget)
                      : activeTarget}
                  </span>
                  {hasHalfSpace(activeTarget) && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md border text-[10px] font-bold ${
                        save.settings.relaxedZwnj
                          ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-300"
                          : "bg-sky-500/20 border-sky-400/40 text-sky-300"
                      }`}
                    >
                      {save.settings.relaxedZwnj ? "فاصله معمولی مجاز است" : "دارای نیم‌فاصله"}
                    </span>
                  )}
                </div>

                {/* Live character feedback indicator */}
                {typedValue.length > 0 && (
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    {activeCompare.isPrefix ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        صحیح تا این‌جا ✓
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/40">
                        اشتباه! «
                        {describeExpectedChar(
                          activeCompare.normalizedTarget[activeCompare.firstErrorIndex],
                          save.settings.relaxedZwnj
                        )}
                        » مورد انتظار است
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Real Embedded Native Persian Input (Opens Gboard automatically!) */}
            <div className="mt-2 shrink-0">
              <div className="relative">
                <input
                  ref={inputRef}
                  type="text"
                  dir="rtl"
                  lang="fa"
                  inputMode="text"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  disabled={phase !== "racing" || isPaused}
                  value={typedValue}
                  onChange={handleInputChange}
                  placeholder={
                    phase === "countdown"
                      ? "آماده باش..."
                      : "اینجا تایپ کنید (پس از هر کلمه فاصله بزنید)..."
                  }
                  className={`w-full rounded-2xl border-2 px-4 pl-10 font-bold text-white placeholder:text-slate-500 focus:outline-none transition ${
                    isCompactKeyboard ? "py-2.5 text-base" : "py-3.5 text-lg sm:text-xl"
                  } ${
                    hasErrorFlash || (!activeCompare.isPrefix && typedValue.length > 0)
                      ? "bg-red-950/40 border-red-500 ring-2 ring-red-500/25"
                      : "bg-[#1a1f2c] border-amber-500/70 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25"
                  }`}
                />
                <Keyboard className="w-5 h-5 text-amber-400/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {!isCompactKeyboard && (
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 px-1">
                  <span>برای حرکت ماشین باید پیوسته و درست تایپ کنید؛ حرکت خودکار وجود ندارد.</span>
                  <span className="text-amber-300 font-semibold">
                    {save.settings.relaxedZwnj ? "فاصله به‌جای نیم‌فاصله: روشن" : "نیم‌فاصله دقیق"}
                  </span>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* PAUSE OVERLAY */}
      {isPaused && phase !== "finished" && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-3xl glass-panel-gold p-6 text-center space-y-4">
            <h3 className="text-xl font-black text-white">توقف مسابقه</h3>
            <p className="text-xs text-slate-300">
              مسابقه و تایمر متوقف شده‌اند. هر زمان آماده بودید ادامه دهید.
            </p>
            <div className="space-y-2.5 pt-2">
              <button
                onClick={togglePause}
                className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black flex items-center justify-center gap-2 transition"
              >
                <Play className="w-5 h-5 fill-current" /> ادامه مسابقه
              </button>
              <button
                onClick={onRestart}
                className="w-full py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-bold flex items-center justify-center gap-2 transition"
              >
                <RotateCcw className="w-4 h-4" /> شروع مجدد
              </button>
              <button
                onClick={onExit}
                className="w-full py-2.5 rounded-2xl bg-red-500/15 hover:bg-red-500/25 text-red-300 font-bold flex items-center justify-center gap-2 transition"
              >
                <Home className="w-4 h-4" /> بازگشت به منوی اصلی
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POST-RACE RESULTS MODAL */}
      {phase === "finished" && resultSummary && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-[#171b26] border border-amber-500/40 shadow-2xl overflow-hidden my-auto">
            {/* Podium Banner */}
            <div
              className={`px-5 py-5 text-center border-b border-white/10 ${
                resultSummary.mode === "solo" || resultSummary.position === 1
                  ? "bg-gradient-to-b from-amber-500/25 to-transparent"
                  : resultSummary.position <= 3
                  ? "bg-gradient-to-b from-emerald-500/20 to-transparent"
                  : "bg-gradient-to-b from-slate-700/30 to-transparent"
              }`}
            >
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-400/50 mb-2 shadow-lg">
                <Trophy
                  className={`w-9 h-9 ${
                    resultSummary.position === 1
                      ? "text-amber-300"
                      : resultSummary.position === 2
                      ? "text-slate-200"
                      : resultSummary.position === 3
                      ? "text-orange-400"
                      : "text-slate-400"
                  }`}
                />
              </div>
              <h2 className="text-2xl font-black text-white">
                {resultSummary.mode === "solo"
                  ? "پایان تمرین انفرادی!"
                  : resultSummary.position === 1
                  ? "قهرمان مسابقه شدید!"
                  : `مقام ${toPersianDigits(resultSummary.position)} از ${toPersianDigits(
                      resultSummary.totalRacers
                    )}`}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {resultSummary.track.name} • سطح {resultSummary.difficulty.name}
              </p>

              {/* New Record Badges */}
              {(resultSummary.isNewBestWpm || resultSummary.isNewBestTime) && (
                <div className="flex items-center justify-center gap-2 mt-2.5 flex-wrap">
                  {resultSummary.isNewBestWpm && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[11px] font-black flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" /> رکورد جدید سرعت تایپ!
                    </span>
                  )}
                  {resultSummary.isNewBestTime && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[11px] font-black">
                      بهترین زمان مسابقه!
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {/* Telemetry Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-2.5 text-center">
                  <div className="text-[10px] text-slate-400">سرعت تایپ</div>
                  <div className="text-lg font-black text-amber-300 tabular-nums">
                    {toPersianDigits(resultSummary.wpm)}
                  </div>
                  <div className="text-[10px] text-slate-400">کلمه/دقیقه</div>
                </div>
                <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-2.5 text-center">
                  <div className="text-[10px] text-slate-400">دقت تایپ</div>
                  <div className="text-lg font-black text-emerald-300 tabular-nums">
                    {toPersianDigits(resultSummary.accuracy)}٪
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {toPersianDigits(resultSummary.errors)} اشتباه
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-2.5 text-center">
                  <div className="text-[10px] text-slate-400">زمان</div>
                  <div className="text-lg font-black text-sky-300 tabular-nums">
                    {formatTimeFa(resultSummary.timeSeconds)}
                  </div>
                  <div className="text-[10px] text-slate-400">ثانیه</div>
                </div>
                <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-2.5 text-center">
                  <div className="text-[10px] text-slate-400">کلمات صحیح</div>
                  <div className="text-lg font-black text-white tabular-nums">
                    {toPersianDigits(resultSummary.correctWords)}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    از {toPersianDigits(resultSummary.totalWords)}
                  </div>
                </div>
              </div>

              {/* Coins Earned Breakdown */}
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-300">
                    <Coins className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-amber-200">پاداش مسابقه</div>
                    <div className="text-[11px] text-slate-300 tabular-nums">
                      پایه: {formatNumberFa(resultSummary.baseCoins)}
                      {resultSummary.positionBonus > 0
                        ? ` + مقام: ${formatNumberFa(resultSummary.positionBonus)}`
                        : ""}
                      {resultSummary.accuracyBonus > 0
                        ? ` + دقت: ${formatNumberFa(resultSummary.accuracyBonus)}`
                        : ""}
                      {resultSummary.recordBonus > 0
                        ? ` + رکورد: ${formatNumberFa(resultSummary.recordBonus)}`
                        : ""}
                    </div>
                  </div>
                </div>
                <div className="text-xl font-black text-amber-300 tabular-nums">
                  +{formatNumberFa(resultSummary.totalCoins)}
                </div>
              </div>

              {/* Newly Unlocked WPM Cars */}
              {resultSummary.newlyUnlockedCars.length > 0 && (
                <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-3 flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-emerald-200">
                    خودروی جدید در فروشگاه باز شد:{" "}
                    <strong className="text-white">
                      {resultSummary.newlyUnlockedCars.map((c) => c.name).join("، ")}
                    </strong>
                  </div>
                  <button
                    onClick={onOpenShop}
                    className="px-3 py-1 rounded-xl bg-emerald-500 text-slate-950 font-black text-[11px] shrink-0"
                  >
                    مشاهده
                  </button>
                </div>
              )}

              {/* Standings Table (for AI Races) */}
              {resultSummary.mode === "ai" && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-400">جدول رده‌بندی مسابقه</div>
                  {resultSummary.standings.map((s, idx) => (
                    <div
                      key={s.id}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs ${
                        s.isPlayer
                          ? "bg-amber-500/15 border-amber-400/50 text-white font-bold"
                          : "bg-slate-900/60 border-white/5 text-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[11px] font-black tabular-nums">
                          {toPersianDigits(idx + 1)}
                        </span>
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: s.paintHex }}
                        />
                        <span>{s.name}</span>
                        <span className="text-[10px] text-slate-400 hidden sm:inline">
                          ({s.carName})
                        </span>
                      </div>
                      <span className="tabular-nums text-[11px]">
                        {s.finishTime !== null
                          ? formatTimeFa(s.finishTime)
                          : `${formatNumberFa(s.distance)} متر`}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                <button
                  onClick={onRestart}
                  className="col-span-2 sm:col-span-1 py-3 rounded-2xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm flex items-center justify-center gap-1.5 shadow-lg transition"
                >
                  <RotateCcw className="w-4 h-4" /> مسابقه دوباره
                </button>
                <button
                  onClick={onOpenShop}
                  className="py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-bold text-sm flex items-center justify-center gap-1.5 transition"
                >
                  <ShoppingBag className="w-4 h-4 text-amber-400" /> فروشگاه
                </button>
                <button
                  onClick={onExit}
                  className="py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-slate-200 font-bold text-sm flex items-center justify-center gap-1.5 transition"
                >
                  <Home className="w-4 h-4" /> منوی اصلی
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
