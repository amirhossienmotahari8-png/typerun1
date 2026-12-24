import React from "react";
import { DIFFICULTY_SPECS, TRACK_SPECS, getTrackById } from "../game/data";
import { formatNumberFa, formatTimeFa, toPersianDigits } from "../game/persian";
import { PlayerSaveData } from "../game/types";
import {
  ArrowRight,
  Award,
  BarChart3,
  Clock,
  Coins,
  Flag,
  Gauge,
  History,
  Trophy,
} from "lucide-react";

interface StatsScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
}

export const StatsScreen: React.FC<StatsScreenProps> = ({ save, onBack }) => {
  const { stats, history } = save;
  const aiRaces = Math.max(0, stats.totalRaces - stats.soloRaces);
  const winRate = aiRaces > 0 ? Math.round((stats.wins / aiRaces) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#13161e] flex flex-col">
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
              <BarChart3 className="w-5 h-5 text-amber-400" />
              آمار و رکوردهای رانندگی
            </h1>
            <p className="text-[11px] text-slate-400">
              گزارش دقیق پیشرفت تایپ فارسی و عملکرد مسابقه‌ای شما
            </p>
          </div>
        </div>
      </header>

      <div className="flex-1 w-full max-w-4xl mx-auto p-4 sm:p-5 space-y-5">
        {/* Highlight Record KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-3xl glass-panel-gold p-4 text-center">
            <Gauge className="w-6 h-6 text-amber-400 mx-auto mb-1.5" />
            <div className="text-[11px] text-slate-300 font-semibold">بهترین سرعت تایپ</div>
            <div className="text-2xl sm:text-3xl font-black text-amber-300 tabular-nums mt-0.5">
              {toPersianDigits(stats.bestWpm)}
            </div>
            <div className="text-[10px] text-slate-400">کلمه در دقیقه</div>
          </div>

          <div className="rounded-3xl glass-panel p-4 text-center">
            <Trophy className="w-6 h-6 text-emerald-400 mx-auto mb-1.5" />
            <div className="text-[11px] text-slate-300 font-semibold">تعداد پیروزی‌ها</div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-300 tabular-nums mt-0.5">
              {toPersianDigits(stats.wins)}
            </div>
            <div className="text-[10px] text-slate-400 tabular-nums">
              نرخ برد: {toPersianDigits(winRate)}٪
            </div>
          </div>

          <div className="rounded-3xl glass-panel p-4 text-center">
            <Award className="w-6 h-6 text-sky-400 mx-auto mb-1.5" />
            <div className="text-[11px] text-slate-300 font-semibold">بیشترین کلمات صحیح</div>
            <div className="text-2xl sm:text-3xl font-black text-sky-300 tabular-nums mt-0.5">
              {toPersianDigits(stats.mostCorrectWords)}
            </div>
            <div className="text-[10px] text-slate-400">در یک مسابقه</div>
          </div>

          <div className="rounded-3xl glass-panel p-4 text-center">
            <Clock className="w-6 h-6 text-orange-400 mx-auto mb-1.5" />
            <div className="text-[11px] text-slate-300 font-semibold">بهترین زمان مسابقه</div>
            <div className="text-2xl sm:text-3xl font-black text-orange-300 tabular-nums mt-0.5">
              {stats.bestRaceTime !== null ? formatTimeFa(stats.bestRaceTime) : "—"}
            </div>
            <div className="text-[10px] text-slate-400">دقیقه / ثانیه</div>
          </div>
        </div>

        {/* Secondary Career Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">کل مسابقات</span>
            <span className="text-sm font-black text-white tabular-nums">
              {toPersianDigits(stats.totalRaces)}
            </span>
          </div>
          <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">بالاترین دقت</span>
            <span className="text-sm font-black text-emerald-300 tabular-nums">
              {toPersianDigits(stats.bestAccuracy)}٪
            </span>
          </div>
          <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">کلمات تایپ‌شده</span>
            <span className="text-sm font-black text-sky-300 tabular-nums">
              {formatNumberFa(stats.totalWordsTyped)}
            </span>
          </div>
          <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-3 flex items-center justify-between">
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-amber-400" /> کل سکه‌ها
            </span>
            <span className="text-sm font-black text-amber-300 tabular-nums">
              {formatNumberFa(stats.totalCoinsEarned)}
            </span>
          </div>
        </div>

        {/* Track Records */}
        <div className="rounded-3xl glass-panel p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-black text-white flex items-center gap-2">
            <Flag className="w-4 h-4 text-amber-400" />
            رکورد سرعت تایپ به تفکیک مسیر
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {TRACK_SPECS.map((t) => {
              const best = stats.bestWpmByTrack[t.id] ?? 0;
              return (
                <div
                  key={t.id}
                  className="rounded-2xl bg-slate-900/70 border border-white/10 p-3 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-extrabold text-white">{t.name}</div>
                    <div className="text-[10px] text-slate-400">{t.location}</div>
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-black text-amber-300 tabular-nums">
                      {best > 0 ? `${toPersianDigits(best)} ک/د` : "ثبت نشده"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent History Table */}
        <div className="rounded-3xl glass-panel p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-black text-white flex items-center gap-2">
            <History className="w-4 h-4 text-sky-400" />
            تاریخچه آخرین مسابقات
          </h2>
          {history.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              هنوز هیچ مسابقه‌ای ثبت نشده است. اولین مسابقه خود را آغاز کنید!
            </div>
          ) : (
            <div className="space-y-2">
              {history.map((item) => {
                const tr = getTrackById(item.trackId);
                const diff = DIFFICULTY_SPECS[item.difficulty];
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-slate-900/70 border border-white/5 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`px-2 py-1 rounded-lg text-[10px] font-black tabular-nums ${
                          item.mode === "solo"
                            ? "bg-sky-500/20 text-sky-300"
                            : item.position === 1
                            ? "bg-amber-500/25 text-amber-300"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {item.mode === "solo"
                          ? "انفرادی"
                          : `مقام ${toPersianDigits(item.position)}`}
                      </span>
                      <div>
                        <div className="font-bold text-white">{tr.name}</div>
                        <div className="text-[10px] text-slate-400">
                          {item.carName} • سطح {diff.name}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 tabular-nums">
                      <span className="text-amber-300 font-bold">
                        {toPersianDigits(item.wpm)} ک/د
                      </span>
                      <span className="text-emerald-300 font-bold">
                        {toPersianDigits(item.accuracy)}٪
                      </span>
                      <span className="text-slate-300">{formatTimeFa(item.timeSeconds)}</span>
                      <span className="text-amber-200 font-black">
                        +{formatNumberFa(item.coinsEarned)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
