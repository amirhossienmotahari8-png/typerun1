import React, { useEffect, useRef } from "react";
import { CAR_SPECS, getCarById, getPaintById, getTrackById } from "../game/data";
import { soundEngine } from "../game/audio";
import { formatNumberFa, toPersianDigits } from "../game/persian";
import { RaceCanvasEffects, renderRaceWorld } from "../game/raceRenderer";
import { PlayerSaveData, RacerState } from "../game/types";
import { CarPreviewCanvas } from "./CarPreviewCanvas";
import {
  BarChart3,
  Coins,
  Flag,
  Gauge,
  Play,
  Settings,
  ShoppingBag,
  Volume2,
  VolumeX,
  Wrench,
} from "lucide-react";

interface HomeScreenProps {
  save: PlayerSaveData;
  onStartAiRace: () => void;
  onStartSoloRace: () => void;
  onOpenGarage: () => void;
  onOpenShop: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  save,
  onStartAiRace,
  onStartSoloRace,
  onOpenGarage,
  onOpenShop,
  onOpenStats,
  onOpenSettings,
  onToggleSound,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeCfg = save.ownedCars[save.activeCarId];
  const activeCar = getCarById(save.activeCarId);
  const activePaint = getPaintById(activeCfg?.paintId ?? activeCar.defaultPaintId);
  const activeRim = activeCfg?.rimId ?? activeCar.defaultRimId;

  // Ambient live animated dusk highway background loop
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const track = getTrackById("hemmat");
    const effects = new RaceCanvasEffects();

    const showcaseRacers: RacerState[] = [
      {
        id: "bg1",
        name: "",
        isPlayer: false,
        carSpec: activeCar,
        paint: activePaint,
        rimId: activeRim,
        lane: 2,
        distance: 10,
        speed: 38,
        wheelAngle: 0,
        finished: false,
        finishTime: null,
        isBraking: false,
        boostTimer: 0.4,
        wpm: 45,
      },
      {
        id: "bg2",
        name: "",
        isPlayer: false,
        carSpec: CAR_SPECS[4],
        paint: getPaintById("gulf"),
        rimId: "carbon",
        lane: 0,
        distance: 22,
        speed: 44,
        wheelAngle: 0,
        finished: false,
        finishTime: null,
        isBraking: false,
        boostTimer: 0.2,
        wpm: 52,
      },
      {
        id: "bg3",
        name: "",
        isPlayer: false,
        carSpec: CAR_SPECS[5],
        paint: getPaintById("ruby"),
        rimId: "chrome",
        lane: 1,
        distance: 5,
        speed: 48,
        wheelAngle: 0,
        finished: false,
        finishTime: null,
        isBraking: false,
        boostTimer: 0.5,
        wpm: 60,
      },
    ];

    let rafId = 0;
    let last = performance.now();
    let cam = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tw = Math.max(100, Math.round(rect.width * dpr));
      const th = Math.max(100, Math.round(rect.height * dpr));
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cam += 28 * dt;
      for (const r of showcaseRacers) {
        r.distance += r.speed * dt;
        r.wheelAngle += r.speed * dt * 0.4;
        if (r.distance > cam + 58) r.distance = cam - 18;
        if (r.distance < cam - 22) r.distance = cam + 48;
      }

      renderRaceWorld(
        ctx,
        rect.width,
        rect.height,
        track,
        showcaseRacers,
        cam,
        effects,
        null,
        false,
        now / 1000
      );

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [activeCar, activePaint, activeRim]);

  const handleClick = (fn: () => void) => {
    soundEngine.unlock();
    soundEngine.playClick();
    fn();
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[#13161e]">
      {/* Live Animated Sunset & Mountain Highway Backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <canvas ref={bgCanvasRef} className="w-full h-full block opacity-95" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#101224]/45 via-[#141223]/22 to-[#0e111a]/82" />
      </div>

      {/* Top Telemetry Header */}
      <header className="relative z-10 flex items-center justify-between px-4 py-3 sm:px-6 max-w-4xl w-full mx-auto">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-950/75 border border-amber-500/40 backdrop-blur-md text-amber-300 font-black text-sm tabular-nums shadow-lg">
            <Coins className="w-4 h-4" />
            {formatNumberFa(save.coins)}
          </div>
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-950/75 border border-emerald-500/35 backdrop-blur-md text-emerald-300 font-bold text-xs tabular-nums">
            <Gauge className="w-4 h-4" />
            رکورد: {toPersianDigits(save.stats.bestWpm)} ک/د
          </div>
        </div>

        <button
          onClick={() => {
            soundEngine.unlock();
            onToggleSound();
          }}
          className="w-10 h-10 rounded-2xl bg-slate-950/75 border border-white/15 backdrop-blur-md flex items-center justify-center text-slate-200 hover:text-white hover:border-amber-400/50 transition"
          aria-label="قطع و وصل صدا"
        >
          {save.settings.soundEnabled ? (
            <Volume2 className="w-5 h-5 text-amber-400" />
          ) : (
            <VolumeX className="w-5 h-5 text-slate-400" />
          )}
        </button>
      </header>

      {/* Center Hero + Active Car Showcase + Navigation */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-4 max-w-lg w-full mx-auto gap-5">
        {/* Stylized Automotive Emblem Logo */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-bold backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            مسابقه تایپ فارسی با کیبورد واقعی اندروید
          </div>

          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white drop-shadow-[0_6px_22px_rgba(245,158,11,0.35)]">
            راننده{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-l from-amber-300 via-amber-400 to-orange-500">
              تایپی
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-100 font-semibold drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            هرچه دقیق‌تر و سریع‌تر تایپ کنی، پرشتاب‌تر از رقبا به خط پایان می‌رسی!
          </p>
        </div>

        {/* Active Vehicle Mini Card */}
        <button
          onClick={() => handleClick(onOpenGarage)}
          className="w-full rounded-3xl glass-panel-gold p-3 flex items-center justify-between gap-3 hover:border-amber-400/70 transition group text-right"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-28 h-14 rounded-2xl bg-slate-900/80 flex items-center justify-center overflow-hidden shrink-0 border border-white/10">
              <CarPreviewCanvas
                bodyStyle={activeCar.bodyStyle}
                paint={activePaint}
                rimId={activeRim}
                width={120}
                height={58}
                scale={0.72}
                animateSpin
              />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-amber-400">خودروی آماده مسابقه</div>
              <div className="text-base font-black text-white truncate">{activeCar.name}</div>
              <div className="text-[11px] text-slate-300 tabular-nums">
                {toPersianDigits(activeCar.maxSpeed)} کم/س • شتاب {toPersianDigits(activeCar.acceleration)}
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 text-[11px] font-extrabold shrink-0 group-hover:bg-amber-500 group-hover:text-slate-950 transition">
            تغییر
          </span>
        </button>

        {/* Primary Menu Buttons (All 6 required sections!) */}
        <div className="w-full space-y-2.5">
          {/* 1. Start Race */}
          <button
            onClick={() => handleClick(onStartAiRace)}
            className="btn-shimmer w-full py-4 rounded-2xl bg-gradient-to-l from-amber-500 via-amber-400 to-orange-500 hover:brightness-110 active:scale-[0.98] text-slate-950 font-black text-lg flex items-center justify-center gap-2.5 shadow-[0_12px_30px_-8px_rgba(245,158,11,0.55)] transition"
          >
            <Play className="w-6 h-6 fill-current" />
            <span>شروع مسابقه</span>
          </button>

          {/* 2. Solo Practice */}
          <button
            onClick={() => handleClick(onStartSoloRace)}
            className="w-full py-3.5 rounded-2xl glass-panel hover:bg-slate-800/90 hover:border-sky-400/50 active:scale-[0.98] text-white font-extrabold text-sm flex items-center justify-center gap-2 transition"
          >
            <Flag className="w-4 h-4 text-sky-400" />
            <span>مسابقه انفرادی (تمرین تایپ و رکورد)</span>
          </button>

          {/* 3-6 Grid */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              onClick={() => handleClick(onOpenGarage)}
              className="py-3.5 px-3 rounded-2xl glass-panel hover:bg-slate-800/90 hover:border-amber-400/45 active:scale-[0.98] flex flex-col items-center justify-center gap-1 transition"
            >
              <Wrench className="w-5 h-5 text-amber-400" />
              <span className="text-sm font-extrabold text-white">گاراژ</span>
              <span className="text-[10px] text-slate-400">رنگ، رینگ و نمای ۳۶۰°</span>
            </button>

            <button
              onClick={() => handleClick(onOpenShop)}
              className="py-3.5 px-3 rounded-2xl glass-panel hover:bg-slate-800/90 hover:border-emerald-400/45 active:scale-[0.98] flex flex-col items-center justify-center gap-1 transition"
            >
              <ShoppingBag className="w-5 h-5 text-emerald-400" />
              <span className="text-sm font-extrabold text-white">فروشگاه</span>
              <span className="text-[10px] text-slate-400 tabular-nums">
                {toPersianDigits(Object.keys(save.ownedCars).length)} از {toPersianDigits(CAR_SPECS.length)} خودرو
              </span>
            </button>

            <button
              onClick={() => handleClick(onOpenStats)}
              className="py-3.5 px-3 rounded-2xl glass-panel hover:bg-slate-800/90 hover:border-sky-400/45 active:scale-[0.98] flex flex-col items-center justify-center gap-1 transition"
            >
              <BarChart3 className="w-5 h-5 text-sky-400" />
              <span className="text-sm font-extrabold text-white">آمار و رکوردها</span>
              <span className="text-[10px] text-slate-400 tabular-nums">
                {toPersianDigits(save.stats.wins)} پیروزی
              </span>
            </button>

            <button
              onClick={() => handleClick(onOpenSettings)}
              className="py-3.5 px-3 rounded-2xl glass-panel hover:bg-slate-800/90 hover:border-slate-400/45 active:scale-[0.98] flex flex-col items-center justify-center gap-1 transition"
            >
              <Settings className="w-5 h-5 text-slate-300" />
              <span className="text-sm font-extrabold text-white">تنظیمات</span>
              <span className="text-[10px] text-slate-400">صدا و کیبورد فارسی</span>
            </button>
          </div>
        </div>
      </main>

      {/* Subtle Checkered Footer */}
      <footer className="relative z-10 pb-3 text-center">
        <div className="h-1 w-28 mx-auto rounded-full checkered-bar opacity-40 mb-2" />
        <p className="text-[10px] text-slate-400">
          کاملاً آفلاین • بهینه‌شده برای گوشی‌های اندروید و کیبورد Gboard
        </p>
      </footer>
    </div>
  );
};
