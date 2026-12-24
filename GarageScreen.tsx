import React, { useEffect, useRef, useState } from "react";
import { CAR_SPECS, PAINT_COLORS, RIM_SPECS, getPaintById } from "../game/data";
import { soundEngine } from "../game/audio";
import { renderGarageTurntable } from "../game/car3dRenderer";
import { formatNumberFa, toPersianDigits } from "../game/persian";
import { CarSpec, PlayerSaveData, RimId } from "../game/types";
import {
  ArrowRight,
  Check,
  Coins,
  Disc3,
  Gauge,
  Lock,
  Palette,
  Rotate3d,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

interface GarageScreenProps {
  save: PlayerSaveData;
  initialCarId?: string;
  onBack: () => void;
  onSelectActiveCar: (carId: string) => void;
  onBuyCar: (car: CarSpec) => boolean;
  onApplyOrBuyPaint: (carId: string, paintId: string) => boolean;
  onApplyOrBuyRim: (carId: string, rimId: RimId) => boolean;
}

export const GarageScreen: React.FC<GarageScreenProps> = ({
  save,
  initialCarId,
  onBack,
  onSelectActiveCar,
  onBuyCar,
  onApplyOrBuyPaint,
  onApplyOrBuyRim,
}) => {
  const [selectedCarId, setSelectedCarId] = useState<string>(
    initialCarId ?? save.activeCarId
  );
  const [customTab, setCustomTab] = useState<"paint" | "rim">("paint");
  const [previewPaintId, setPreviewPaintId] = useState<string | null>(null);
  const [previewRimId, setPreviewRimId] = useState<RimId | null>(null);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [toast, setToast] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const yawRef = useRef<number>(0.62); // classic 3/4 showroom angle
  const targetYawRef = useRef<number | null>(null);
  const dragStartRef = useRef<{ x: number; yaw: number } | null>(null);
  const wheelSpinRef = useRef<number>(0);

  const selectedCar = CAR_SPECS.find((c) => c.id === selectedCarId) ?? CAR_SPECS[0];
  const ownedCfg = save.ownedCars[selectedCar.id];
  const isOwned = Boolean(ownedCfg);
  const isActive = save.activeCarId === selectedCar.id;
  const meetsWpm = save.stats.bestWpm >= selectedCar.minWpm;
  const canAffordCar = save.coins >= selectedCar.price;

  const activePaintId =
    previewPaintId ?? ownedCfg?.paintId ?? selectedCar.defaultPaintId;
  const activeRimId: RimId =
    previewRimId ?? ownedCfg?.rimId ?? selectedCar.defaultRimId;
  const activePaint = getPaintById(activePaintId);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  // Switch preview reset when selecting another car
  const handleSelectCarCard = (carId: string) => {
    soundEngine.playClick();
    setSelectedCarId(carId);
    setPreviewPaintId(null);
    setPreviewRimId(null);
  };

  // 3D Showroom Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tw = Math.max(120, Math.round(rect.width * dpr));
      const th = Math.max(120, Math.round(rect.height * dpr));
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (targetYawRef.current !== null && !dragStartRef.current) {
        const diff = targetYawRef.current - yawRef.current;
        yawRef.current += diff * Math.min(1, dt * 8);
        if (Math.abs(diff) < 0.01) {
          yawRef.current = targetYawRef.current;
          targetYawRef.current = null;
        }
      } else if (autoRotate && !dragStartRef.current) {
        yawRef.current += dt * 0.34;
      }

      // Spin wheels subtly so rim designs gleam in studio light
      wheelSpinRef.current += dt * (customTab === "rim" ? 1.8 : 0.45);

      renderGarageTurntable(
        ctx,
        rect.width,
        rect.height,
        selectedCar.bodyStyle,
        activePaint,
        activeRimId,
        yawRef.current,
        0.24,
        wheelSpinRef.current
      );

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [activePaint, activeRimId, autoRotate, customTab, selectedCar.bodyStyle]);

  // Pointer drag handlers for 360° touch rotation
  const onPointerDown = (e: React.PointerEvent) => {
    setAutoRotate(false);
    targetYawRef.current = null;
    dragStartRef.current = { x: e.clientX, yaw: yawRef.current };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    yawRef.current = dragStartRef.current.yaw + dx * 0.011;
  };

  const onPointerUp = () => {
    dragStartRef.current = null;
  };

  const setViewAngle = (angle: number) => {
    soundEngine.playClick();
    setAutoRotate(false);
    targetYawRef.current = angle;
  };

  return (
    <div className="min-h-screen bg-[#13161e] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-[#13161e]/90 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center text-white transition"
            aria-label="بازگشت"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base sm:text-lg font-black text-white">گاراژ و نمایشگاه سه‌بعدی</h1>
            <p className="text-[11px] text-slate-400">
              خودرو را با انگشت بچرخانید، رنگ و رینگ دلخواه خود را بسازید
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 font-black text-sm tabular-nums">
          <Coins className="w-4 h-4" />
          {formatNumberFa(save.coins)}
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 w-full max-w-5xl mx-auto p-3 sm:p-5 space-y-4">
        {/* 3D Interactive Turntable Box */}
        <div className="relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-[#0f121b]">
          <canvas
            ref={canvasRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className="w-full h-[250px] sm:h-[330px] block touch-none cursor-grab active:cursor-grabbing"
          />

          {/* Top Left Car Title Badge */}
          <div className="absolute top-3 right-3 pointer-events-none">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-sm border border-white/10 text-[10px] font-bold text-amber-300 mb-1">
              {selectedCar.subtitle}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white drop-shadow">
              {selectedCar.name}
            </h2>
          </div>

          {/* 360 Hint Badge */}
          <div className="absolute top-3 left-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm border border-white/15 text-[10px] font-bold text-slate-200 pointer-events-none">
            <Rotate3d className="w-3.5 h-3.5 text-amber-400" />
            چرخش ۳۶۰° لمسی
          </div>

          {/* Angle Preset Buttons */}
          <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { label: "سه‌رخ", yaw: 0.62 },
                { label: "جانبی", yaw: 0 },
                { label: "جلو", yaw: -1.55 },
                { label: "عقب", yaw: 1.55 },
              ].map((btn) => (
                <button
                  key={btn.label}
                  onClick={() => setViewAngle(btn.yaw)}
                  className="px-2.5 py-1 rounded-lg bg-black/55 hover:bg-black/75 border border-white/15 text-[11px] font-bold text-slate-200 transition backdrop-blur-sm"
                >
                  {btn.label}
                </button>
              ))}
              <button
                onClick={() => setAutoRotate((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition backdrop-blur-sm ${
                  autoRotate
                    ? "bg-amber-500/25 border-amber-400/60 text-amber-200"
                    : "bg-black/55 border-white/15 text-slate-300"
                }`}
              >
                {autoRotate ? "چرخش خودکار ✓" : "چرخش خودکار"}
              </button>
            </div>

            {isActive && (
              <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500 text-slate-950 font-black text-xs shadow">
                <Check className="w-3.5 h-3.5" /> خودروی فعال مسابقه
              </span>
            )}
          </div>

          {toast && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-2 rounded-2xl bg-emerald-500 text-slate-950 font-black text-sm shadow-2xl animate-countdown-pop">
              {toast}
            </div>
          )}
        </div>

        {/* Specs + Buy / Equip Action Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Technical Specs Card */}
          <div className="lg:col-span-5 rounded-3xl glass-panel p-4 sm:p-5 space-y-4">
            <p className="text-xs text-slate-300 leading-relaxed">{selectedCar.description}</p>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5 text-amber-400" /> حداکثر سرعت
                  </span>
                  <span className="font-black text-amber-300 tabular-nums">
                    {toPersianDigits(selectedCar.maxSpeed)} کم/س
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-amber-400 to-orange-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, (selectedCar.maxSpeed / 365) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-sky-400" /> شتاب و پاسخ تایپ
                  </span>
                  <span className="font-black text-sky-300 tabular-nums">
                    {toPersianDigits(selectedCar.acceleration)} از ۱۰۰
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-sky-400 to-cyan-500 transition-all duration-300"
                    style={{ width: `${selectedCar.acceleration}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> کنترل هنگام خطا
                  </span>
                  <span className="font-black text-emerald-300 tabular-nums">
                    {toPersianDigits(selectedCar.handling)} از ۱۰۰
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-teal-500 transition-all duration-300"
                    style={{ width: `${selectedCar.handling}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Required WPM Info */}
            {selectedCar.minWpm > 0 && (
              <div
                className={`rounded-2xl p-2.5 border text-xs flex items-center justify-between ${
                  meetsWpm
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
                    : "bg-red-500/10 border-red-500/30 text-red-200"
                }`}
              >
                <span className="flex items-center gap-1.5 font-bold">
                  {meetsWpm ? (
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Lock className="w-4 h-4 text-red-400" />
                  )}
                  حداقل سرعت تایپ مورد نیاز:
                </span>
                <span className="font-black tabular-nums">
                  {toPersianDigits(selectedCar.minWpm)} کلمه/دقیقه
                  {!meetsWpm && ` (رکورد شما: ${toPersianDigits(save.stats.bestWpm)})`}
                </span>
              </div>
            )}

            {/* Main Action Button */}
            {isOwned ? (
              <button
                onClick={() => {
                  onSelectActiveCar(selectedCar.id);
                  soundEngine.playClick();
                  showToast("این خودرو برای مسابقه انتخاب شد!");
                }}
                disabled={isActive}
                className={`w-full py-3 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition ${
                  isActive
                    ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 cursor-default"
                    : "bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-lg"
                }`}
              >
                <Check className="w-4 h-4" />
                {isActive ? "خودروی فعال فعلی" : "انتخاب برای مسابقه"}
              </button>
            ) : (
              <button
                onClick={() => {
                  if (onBuyCar(selectedCar)) {
                    soundEngine.playCoin();
                    showToast(`${selectedCar.name} با موفقیت خریداری شد!`);
                  } else {
                    soundEngine.playError();
                  }
                }}
                disabled={!meetsWpm || !canAffordCar}
                className={`w-full py-3 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition ${
                  meetsWpm && canAffordCar
                    ? "bg-gradient-to-l from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-lg"
                    : "bg-slate-800 border border-white/10 text-slate-400 cursor-not-allowed"
                }`}
              >
                {!meetsWpm ? (
                  <>
                    <Lock className="w-4 h-4" /> نیاز به رکورد {toPersianDigits(selectedCar.minWpm)} کلمه/دقیقه
                  </>
                ) : !canAffordCar ? (
                  <>
                    <Coins className="w-4 h-4" /> سکه کافی نیست ({formatNumberFa(selectedCar.price)} سکه)
                  </>
                ) : (
                  <>
                    <Coins className="w-4 h-4" /> خرید خودرو — {formatNumberFa(selectedCar.price)} سکه
                  </>
                )}
              </button>
            )}
          </div>

          {/* Paint & Rims Customization Panel */}
          <div className="lg:col-span-7 rounded-3xl glass-panel p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2 p-1 rounded-2xl bg-slate-900/80 border border-white/10">
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setCustomTab("paint");
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                  customTab === "paint"
                    ? "bg-amber-500 text-slate-950 shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Palette className="w-4 h-4" /> رنگ‌آمیزی بدنه
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setCustomTab("rim");
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                  customTab === "rim"
                    ? "bg-amber-500 text-slate-950 shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Disc3 className="w-4 h-4" /> انتخاب رینگ اسپرت
              </button>
            </div>

            {customTab === "paint" ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PAINT_COLORS.map((p) => {
                  const unlocked = save.unlockedPaints.includes(p.id);
                  const equipped = isOwned && ownedCfg?.paintId === p.id;
                  const isPreview = activePaintId === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        setPreviewPaintId(p.id);
                        if (!isOwned) return;
                        if (onApplyOrBuyPaint(selectedCar.id, p.id)) {
                          if (!unlocked) {
                            soundEngine.playCoin();
                            showToast(`رنگ ${p.name} خریداری و اعمال شد!`);
                          } else {
                            soundEngine.playClick();
                            showToast(`رنگ ${p.name} اعمال شد.`);
                          }
                        } else {
                          soundEngine.playError();
                          showToast("سکه کافی برای خرید این رنگ ندارید.");
                        }
                      }}
                      className={`rounded-2xl p-2.5 border text-center transition ${
                        isPreview
                          ? "border-amber-400 bg-slate-800/90 ring-2 ring-amber-400/25"
                          : "border-white/10 bg-slate-900/60 hover:bg-slate-800/60"
                      }`}
                    >
                      <div
                        className="h-9 w-full rounded-xl mb-2 border border-white/20 shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${p.highlight}, ${p.hex} 52%, ${p.dark})`,
                        }}
                      />
                      <div className="text-xs font-bold text-white">{p.name}</div>
                      <div className="text-[10px] mt-0.5 font-bold tabular-nums">
                        {equipped ? (
                          <span className="text-emerald-400">اعمال‌شده ✓</span>
                        ) : unlocked ? (
                          <span className="text-slate-300">باز است</span>
                        ) : (
                          <span className="text-amber-300">{formatNumberFa(p.price)} سکه</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {RIM_SPECS.map((rim) => {
                  const unlocked = save.unlockedRims.includes(rim.id);
                  const equipped = isOwned && ownedCfg?.rimId === rim.id;
                  const isPreview = activeRimId === rim.id;
                  return (
                    <button
                      key={rim.id}
                      onClick={() => {
                        setPreviewRimId(rim.id);
                        if (!isOwned) return;
                        if (onApplyOrBuyRim(selectedCar.id, rim.id)) {
                          if (!unlocked) {
                            soundEngine.playCoin();
                            showToast(`رینگ ${rim.name} خریداری و نصب شد!`);
                          } else {
                            soundEngine.playClick();
                            showToast(`رینگ ${rim.name} نصب شد.`);
                          }
                        } else {
                          soundEngine.playError();
                          showToast("سکه کافی برای خرید این رینگ ندارید.");
                        }
                      }}
                      className={`rounded-2xl p-3 border text-right flex items-center justify-between gap-2 transition ${
                        isPreview
                          ? "border-amber-400 bg-slate-800/90 ring-2 ring-amber-400/25"
                          : "border-white/10 bg-slate-900/60 hover:bg-slate-800/60"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-full bg-slate-950 border-2 border-slate-400 flex items-center justify-center shrink-0">
                          <Disc3 className="w-6 h-6 text-slate-200" />
                        </div>
                        <div>
                          <div className="text-xs font-extrabold text-white">{rim.name}</div>
                          <div className="text-[10px] text-slate-400">{rim.description}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold shrink-0 tabular-nums">
                        {equipped ? (
                          <span className="text-emerald-400">نصب‌شده ✓</span>
                        ) : unlocked ? (
                          <span className="text-slate-300">باز است</span>
                        ) : (
                          <span className="text-amber-300">{formatNumberFa(rim.price)} سکه</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {!isOwned && (
              <div className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/25 rounded-xl p-2 text-center">
                در حال پیش‌نمایش ظاهری روی این خودرو هستید. برای ذخیره شخصی‌سازی، ابتدا خودرو را خریداری کنید.
              </div>
            )}
          </div>
        </div>

        {/* All Cars Carousel Strip */}
        <div>
          <h3 className="text-xs font-bold text-slate-400 mb-2">
            مجموعه خودروها (برای بررسی یا تغییر سریع انتخاب کنید)
          </h3>
          <div className="flex gap-2.5 overflow-x-auto pb-2">
            {CAR_SPECS.map((car) => {
              const owned = Boolean(save.ownedCars[car.id]);
              const active = save.activeCarId === car.id;
              const selected = selectedCarId === car.id;
              return (
                <button
                  key={car.id}
                  onClick={() => handleSelectCarCard(car.id)}
                  className={`min-w-[148px] shrink-0 rounded-2xl p-3 border text-right transition ${
                    selected
                      ? "border-amber-400 bg-slate-800/95 ring-2 ring-amber-400/25"
                      : "border-white/10 bg-slate-900/70 hover:bg-slate-800/60"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                      {toPersianDigits(car.maxSpeed)} کم/س
                    </span>
                    {active ? (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-black">
                        فعال
                      </span>
                    ) : owned ? (
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[9px] font-bold">
                        موجود
                      </span>
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                    )}
                  </div>
                  <div className="text-xs font-black text-white truncate">{car.name}</div>
                  <div className="text-[10px] text-amber-300 mt-0.5 tabular-nums font-bold">
                    {owned ? "خریداری‌شده" : `${formatNumberFa(car.price)} سکه`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
