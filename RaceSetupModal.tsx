import React from "react";
import { DIFFICULTY_SPECS, TRACK_SPECS, getCarById, getPaintById } from "../game/data";
import { formatNumberFa, toPersianDigits } from "../game/persian";
import { DifficultyId, PlayerSaveData, RaceMode, TrackId } from "../game/types";
import { CarPreviewCanvas } from "./CarPreviewCanvas";
import { Flag, Gauge, MapPin, Play, ShieldAlert, Trophy, X } from "lucide-react";

interface RaceSetupModalProps {
  mode: RaceMode;
  save: PlayerSaveData;
  selectedTrackId: TrackId;
  selectedDifficulty: DifficultyId;
  onSelectTrack: (id: TrackId) => void;
  onSelectDifficulty: (id: DifficultyId) => void;
  onClose: () => void;
  onStart: () => void;
  onOpenGarage: () => void;
}

export const RaceSetupModal: React.FC<RaceSetupModalProps> = ({
  mode,
  save,
  selectedTrackId,
  selectedDifficulty,
  onSelectTrack,
  onSelectDifficulty,
  onClose,
  onStart,
  onOpenGarage,
}) => {
  const activeCfg = save.ownedCars[save.activeCarId];
  const activeCar = getCarById(save.activeCarId);
  const activePaint = getPaintById(activeCfg?.paintId ?? activeCar.defaultPaintId);
  const diffOrder: DifficultyId[] = ["easy", "medium", "hard", "legend"];
  const selectedTrack = TRACK_SPECS.find((t) => t.id === selectedTrackId) ?? TRACK_SPECS[0];
  const diffSpec = DIFFICULTY_SPECS[selectedDifficulty];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-2xl bg-[#171b26] border border-white/10 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#13161e]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              {mode === "ai" ? <Trophy className="w-5 h-5" /> : <Flag className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {mode === "ai" ? "تنظیمات مسابقه رقابتی (هوش مصنوعی)" : "تنظیمات مسابقه انفرادی (تمرین تایپ)"}
              </h2>
              <p className="text-xs text-slate-400">
                {mode === "ai"
                  ? "رقابت زنده با ۳ راننده هوش مصنوعی آفلاین تا خط پایان"
                  : "تمرین آزاد و ثبت بهترین رکورد سرعت تایپ بدون فشار رقبا"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 transition"
            aria-label="بستن"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1">
          {/* Active Car Strip */}
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900/70 border border-white/10 p-3">
            <div className="flex items-center gap-3">
              <div className="w-24 h-12 rounded-xl bg-slate-800/70 flex items-center justify-center overflow-hidden shrink-0">
                <CarPreviewCanvas
                  bodyStyle={activeCar.bodyStyle}
                  paint={activePaint}
                  rimId={activeCfg?.rimId ?? activeCar.defaultRimId}
                  width={108}
                  height={52}
                  scale={0.62}
                />
              </div>
              <div>
                <div className="text-xs text-amber-400 font-semibold">خودروی فعال شما</div>
                <div className="text-sm font-bold text-white">{activeCar.name}</div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  سرعت: {toPersianDigits(activeCar.maxSpeed)} کم/س | شتاب: {toPersianDigits(activeCar.acceleration)}
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                onClose();
                onOpenGarage();
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/15 text-slate-200 transition shrink-0"
            >
              تغییر در گاراژ
            </button>
          </div>

          {/* Track Picker */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-amber-400" />
                انتخاب مسیر مسابقه
              </h3>
              <span className="text-[11px] text-slate-400 tabular-nums">
                طول: {formatNumberFa(selectedTrack.lengthMeters)} متر
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TRACK_SPECS.map((track) => {
                const isSelected = track.id === selectedTrackId;
                return (
                  <button
                    key={track.id}
                    onClick={() => onSelectTrack(track.id)}
                    className={`relative rounded-2xl p-3 text-right border transition overflow-hidden ${
                      isSelected
                        ? "border-amber-400 ring-2 ring-amber-400/25 bg-slate-800/90"
                        : "border-white/10 bg-slate-900/60 hover:bg-slate-800/60"
                    }`}
                  >
                    {/* Mini Sky Banner */}
                    <div
                      className="h-2.5 w-full rounded-full mb-2 opacity-90"
                      style={{
                        background: `linear-gradient(to left, ${track.skyTop}, ${track.skyMid}, ${track.skyHorizon})`,
                      }}
                    />
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-white">{track.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                          {track.description}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-amber-300 tabular-nums shrink-0">
                        +{formatNumberFa(track.baseReward)} سکه
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty Picker */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-emerald-400" />
                سطح دشواری متن فارسی {mode === "ai" ? "و هوش مصنوعی" : ""}
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {diffOrder.map((dId) => {
                const d = DIFFICULTY_SPECS[dId];
                const isSelected = selectedDifficulty === dId;
                return (
                  <button
                    key={dId}
                    onClick={() => onSelectDifficulty(dId)}
                    className={`rounded-2xl p-2.5 text-center border transition ${
                      isSelected
                        ? "border-amber-400 bg-amber-500/15 text-white ring-2 ring-amber-400/20"
                        : "border-white/10 bg-slate-900/60 text-slate-300 hover:bg-slate-800/70"
                    }`}
                  >
                    <div
                      className="text-sm font-extrabold"
                      style={{ color: isSelected ? "#fbbf24" : d.badgeColor }}
                    >
                      {d.name}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                      ضریب جایزه ×{toPersianDigits(d.rewardMultiplier)}
                    </div>
                    {mode === "ai" && (
                      <div className="text-[10px] text-slate-300/80 mt-0.5 tabular-nums">
                        رقبا: {toPersianDigits(d.aiMinWpm)}-{toPersianDigits(d.aiMaxWpm)} ک/د
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Honest hint about native keyboard */}
          <div className="flex items-start gap-2.5 rounded-2xl bg-sky-500/10 border border-sky-500/25 p-3 text-xs text-sky-200 leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div>
              با زدن دکمه شروع، کیبورد اصلی فارسی گوشی شما (مثل Gboard) باز می‌شود.
              برای بهترین سرعت و دقت، مطمئن شوید زبان کیبورد روی <strong className="text-white">فارسی</strong> است.
              پاداش تخمینی اول‌شدن:{" "}
              <strong className="text-amber-300 tabular-nums">
                {formatNumberFa(Math.round(selectedTrack.baseReward * diffSpec.rewardMultiplier * 1.6))} سکه
              </strong>
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="p-4 border-t border-white/10 bg-[#13161e] flex gap-3">
          <button
            onClick={onStart}
            className="btn-shimmer flex-1 py-3.5 rounded-2xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-base flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 active:scale-[0.98] transition"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{mode === "ai" ? "آغاز مسابقه" : "شروع تمرین انفرادی"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
