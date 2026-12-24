import React, { useState } from "react";
import { CAR_SPECS, getPaintById } from "../game/data";
import { soundEngine } from "../game/audio";
import { formatNumberFa, toPersianDigits } from "../game/persian";
import { CarSpec, PlayerSaveData } from "../game/types";
import { CarPreviewCanvas } from "./CarPreviewCanvas";
import {
  ArrowRight,
  Check,
  Coins,
  Eye,
  Gauge,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Zap,
} from "lucide-react";

interface ShopScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
  onBuyCar: (car: CarSpec) => boolean;
  onSelectActiveCar: (carId: string) => void;
  onInspectInGarage: (carId: string) => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  save,
  onBack,
  onBuyCar,
  onSelectActiveCar,
  onInspectInGarage,
}) => {
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2400);
  };

  return (
    <div className="min-h-screen bg-[#13161e] flex flex-col">
      {/* Header */}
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
            <h1 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
              فروشگاه خودروها
            </h1>
            <p className="text-[11px] text-slate-400 tabular-nums">
              بهترین رکورد سرعت تایپ شما:{" "}
              <strong className="text-amber-300">{toPersianDigits(save.stats.bestWpm)} کلمه/دقیقه</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 font-black text-sm tabular-nums">
          <Coins className="w-4 h-4" />
          {formatNumberFa(save.coins)}
        </div>
      </header>

      {notice && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-2xl bg-emerald-500 text-slate-950 font-black text-sm shadow-2xl animate-countdown-pop">
          {notice}
        </div>
      )}

      {/* Car Showroom Grid */}
      <div className="flex-1 w-full max-w-5xl mx-auto p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CAR_SPECS.map((car) => {
            const ownedCfg = save.ownedCars[car.id];
            const isOwned = Boolean(ownedCfg);
            const isActive = save.activeCarId === car.id;
            const meetsWpm = save.stats.bestWpm >= car.minWpm;
            const canAfford = save.coins >= car.price;
            const paint = getPaintById(ownedCfg?.paintId ?? car.defaultPaintId);
            const rim = ownedCfg?.rimId ?? car.defaultRimId;

            return (
              <div
                key={car.id}
                className={`rounded-3xl glass-panel overflow-hidden border transition flex flex-col ${
                  isActive
                    ? "border-emerald-400/60 ring-1 ring-emerald-400/20"
                    : !meetsWpm && !isOwned
                    ? "border-white/5 opacity-90"
                    : "border-white/10 hover:border-amber-400/45"
                }`}
              >
                {/* Car Showcase Header */}
                <div className="relative h-32 bg-gradient-to-b from-slate-800/80 to-slate-900/95 flex items-center justify-center overflow-hidden border-b border-white/10">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_65%,rgba(245,158,11,0.14),transparent_65%)]" />
                  <CarPreviewCanvas
                    bodyStyle={car.bodyStyle}
                    paint={paint}
                    rimId={rim}
                    width={250}
                    height={108}
                    scale={1.18}
                    animateSpin={isActive}
                  />

                  {/* Top Badges */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    {isActive && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black">
                        خودروی فعال
                      </span>
                    )}
                    {!isActive && isOwned && (
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-500/25 border border-sky-400/40 text-sky-200 text-[10px] font-bold">
                        موجود در گاراژ
                      </span>
                    )}
                    {!isOwned && !meetsWpm && (
                      <span className="px-2.5 py-0.5 rounded-full bg-red-500/25 border border-red-400/40 text-red-200 text-[10px] font-bold flex items-center gap-1">
                        <Lock className="w-3 h-3" /> قفل مهارت تایپ
                      </span>
                    )}
                  </div>

                  <div className="absolute top-3 left-3">
                    <button
                      onClick={() => onInspectInGarage(car.id)}
                      className="px-2.5 py-1 rounded-xl bg-black/50 hover:bg-black/75 border border-white/15 text-[10px] font-bold text-slate-200 flex items-center gap-1 transition"
                    >
                      <Eye className="w-3.5 h-3.5 text-amber-400" />
                      نمای ۳۶۰°
                    </button>
                  </div>
                </div>

                {/* Details */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-black text-white">{car.name}</h3>
                        <p className="text-xs text-slate-400">{car.subtitle}</p>
                      </div>
                      <div className="text-left shrink-0">
                        {isOwned ? (
                          <span className="text-xs font-extrabold text-emerald-400">خریداری‌شده</span>
                        ) : car.price === 0 ? (
                          <span className="text-sm font-black text-emerald-400">رایگان</span>
                        ) : (
                          <div className="flex items-center gap-1 text-amber-300 font-black text-base tabular-nums">
                            <Coins className="w-4 h-4" />
                            {formatNumberFa(car.price)}
                          </div>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">{car.description}</p>

                    {/* Specs Mini Grid */}
                    <div className="grid grid-cols-3 gap-2 mt-3">
                      <div className="rounded-xl bg-slate-900/70 border border-white/5 p-2 text-center">
                        <Gauge className="w-3.5 h-3.5 text-amber-400 mx-auto mb-0.5" />
                        <div className="text-xs font-black text-white tabular-nums">
                          {toPersianDigits(car.maxSpeed)}
                        </div>
                        <div className="text-[9px] text-slate-400">کم/س</div>
                      </div>
                      <div className="rounded-xl bg-slate-900/70 border border-white/5 p-2 text-center">
                        <Zap className="w-3.5 h-3.5 text-sky-400 mx-auto mb-0.5" />
                        <div className="text-xs font-black text-white tabular-nums">
                          {toPersianDigits(car.acceleration)}
                        </div>
                        <div className="text-[9px] text-slate-400">شتاب</div>
                      </div>
                      <div className="rounded-xl bg-slate-900/70 border border-white/5 p-2 text-center">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 mx-auto mb-0.5" />
                        <div className="text-xs font-black text-white tabular-nums">
                          {toPersianDigits(car.handling)}
                        </div>
                        <div className="text-[9px] text-slate-400">کنترل</div>
                      </div>
                    </div>
                  </div>

                  {/* WPM Gate + CTA */}
                  <div className="space-y-2">
                    {car.minWpm > 0 && !isOwned && (
                      <div
                        className={`text-[11px] font-bold px-2.5 py-1.5 rounded-xl flex items-center justify-between ${
                          meetsWpm
                            ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/25"
                            : "bg-red-500/10 text-red-300 border border-red-500/25"
                        }`}
                      >
                        <span>حداقل سرعت تایپ مورد نیاز:</span>
                        <span className="tabular-nums">
                          {toPersianDigits(car.minWpm)} کلمه/دقیقه {meetsWpm ? "✓" : ""}
                        </span>
                      </div>
                    )}

                    {isOwned ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            onSelectActiveCar(car.id);
                            soundEngine.playClick();
                            showNotice(`${car.name} به‌عنوان خودروی فعال انتخاب شد!`);
                          }}
                          disabled={isActive}
                          className={`flex-1 py-2.5 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                            isActive
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                              : "bg-amber-500 hover:bg-amber-400 text-slate-950"
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          {isActive ? "فعال" : "انتخاب برای مسابقه"}
                        </button>
                        <button
                          onClick={() => onInspectInGarage(car.id)}
                          className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition"
                        >
                          شخصی‌سازی
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          if (onBuyCar(car)) {
                            soundEngine.playCoin();
                            showNotice(`${car.name} خریداری و به گاراژ اضافه شد!`);
                          } else {
                            soundEngine.playError();
                          }
                        }}
                        disabled={!meetsWpm || !canAfford}
                        className={`w-full py-2.5 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                          meetsWpm && canAfford
                            ? "bg-gradient-to-l from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-lg"
                            : "bg-slate-800 border border-white/10 text-slate-400 cursor-not-allowed"
                        }`}
                      >
                        {!meetsWpm ? (
                          <>
                            <Lock className="w-4 h-4" /> نیازمند سرعت تایپ {toPersianDigits(car.minWpm)} ک/د
                          </>
                        ) : !canAfford ? (
                          <>
                            <Coins className="w-4 h-4" /> کسری: {formatNumberFa(car.price - save.coins)} سکه
                          </>
                        ) : (
                          <>
                            <Coins className="w-4 h-4" /> خرید با {formatNumberFa(car.price)} سکه
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
