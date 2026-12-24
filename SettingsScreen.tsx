import React, { useState } from "react";
import { soundEngine } from "../game/audio";
import { PlayerSettings } from "../game/types";
import {
  ArrowRight,
  Info,
  Keyboard,
  RotateCcw,
  Settings,
  Smartphone,
  Volume2,
  VolumeX,
} from "lucide-react";

interface SettingsScreenProps {
  settings: PlayerSettings;
  onUpdateSettings: (next: Partial<PlayerSettings>) => void;
  onResetAllData: () => void;
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  onResetAllData,
  onBack,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const toggle = (key: keyof PlayerSettings) => {
    const nextVal = !settings[key];
    onUpdateSettings({ [key]: nextVal });
    if (key === "soundEnabled") {
      soundEngine.setEnabled(Boolean(nextVal));
    }
    soundEngine.playClick();
  };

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
              <Settings className="w-5 h-5 text-amber-400" />
              تنظیمات بازی
            </h1>
            <p className="text-[11px] text-slate-400">
              شخصی‌سازی صدا، رفتار کیبورد فارسی و تجربه مسابقه‌ای
            </p>
          </div>
        </div>
      </header>

      <div className="flex-1 w-full max-w-2xl mx-auto p-4 sm:p-5 space-y-4">
        {/* Audio Section */}
        <div className="rounded-3xl glass-panel p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-black text-white flex items-center gap-2">
            {settings.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-amber-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
            صداگذاری و افکت‌ها
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-slate-100">صدای موتور، شتاب و افکت‌ها</div>
              <div className="text-xs text-slate-400">
                تولید صوت پویای موتور متناسب با سرعت ماشین، شمارش معکوس و پیروزی
              </div>
            </div>
            <button
              onClick={() => toggle("soundEnabled")}
              className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${
                settings.soundEnabled ? "bg-emerald-500" : "bg-slate-700"
              }`}
              aria-label="تغییر وضعیت صدا"
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  settings.soundEnabled ? "-translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/10">
            <div>
              <div className="text-sm font-bold text-slate-100">لرزش دوربین هنگام ترمز خطا</div>
              <div className="text-xs text-slate-400">
                تکان کوتاه تصویر در لحظه اشتباه تایپی برای حس واقعی‌تر ضربه ترمز
              </div>
            </div>
            <button
              onClick={() => toggle("cameraShake")}
              className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${
                settings.cameraShake ? "bg-emerald-500" : "bg-slate-700"
              }`}
              aria-label="تغییر وضعیت لرزش دوربین"
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  settings.cameraShake ? "-translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Persian Keyboard Section */}
        <div className="rounded-3xl glass-panel p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-black text-white flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-sky-400" />
            تنظیمات تایپ و کیبورد فارسی
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-slate-100">
                پذیرش فاصله معمولی به‌جای نیم‌فاصله (پیشنهادی)
              </div>
              <div className="text-xs text-slate-400">
                می‌توانید کلمات ترکیبی را با فاصله معمولی یا نیم‌فاصله تایپ کنید (مثلاً «آسمان ها» یا «می گذرد») و نیازی به چسباندن کلمات نیست.
              </div>
            </div>
            <button
              onClick={() => toggle("relaxedZwnj")}
              className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${
                settings.relaxedZwnj ? "bg-emerald-500" : "bg-slate-700"
              }`}
              aria-label="تغییر وضعیت تسهیل نیم‌فاصله"
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  settings.relaxedZwnj ? "-translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/10">
            <div>
              <div className="text-sm font-bold text-slate-100">
                یکسان‌سازی خودکار حروف عربی و فارسی (ی/ي و ک/ك)
              </div>
              <div className="text-xs text-slate-400">
                جلوگیری از خطای اشتباه به‌دلیل تفاوت کدگذاری کیبورد گوشی‌های مختلف اندرویدی
              </div>
            </div>
            <button
              onClick={() => toggle("normalizeArabicChars")}
              className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${
                settings.normalizeArabicChars ? "bg-emerald-500" : "bg-slate-700"
              }`}
              aria-label="تغییر وضعیت یکسان‌سازی حروف"
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  settings.normalizeArabicChars ? "-translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Android Offline / Info */}
        <div className="rounded-3xl glass-panel p-4 sm:p-5 space-y-2.5 text-xs text-slate-300 leading-relaxed">
          <div className="flex items-center gap-2 text-sm font-black text-white">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            سازگاری کامل آفلاین و کیبورد اصلی اندروید
          </div>
          <p>
            تمامی مراحل، خودروها، گاراژ سه‌بعدی، صداگذاری و هوش مصنوعی رقبا به‌صورت کاملاً محلی و{" "}
            <strong className="text-white">بدون نیاز به اینترنت</strong> اجرا می‌شوند و پیشرفت شما به‌طور خودکار در حافظه دستگاه ذخیره می‌گردد.
          </p>
          <p className="flex items-start gap-1.5 text-amber-200/90 pt-1">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            این بازی از کیبورد مصنوعی استفاده نمی‌کند و مستقیماً با کیبورد استاندارد فارسی گوشی شما مانند Gboard کار می‌کند.
          </p>
        </div>

        {/* Reset Data */}
        <div className="rounded-3xl border border-red-500/25 bg-red-950/15 p-4 sm:p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-red-200">بازنشانی کامل اطلاعات</div>
            <div className="text-xs text-red-300/75">
              پاک‌سازی سکه‌ها، خودروهای خریداری‌شده، رنگ‌ها، رینگ‌ها و تمام رکوردها
            </div>
          </div>
          <button
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-200 font-bold text-xs flex items-center gap-1.5 shrink-0 transition"
          >
            <RotateCcw className="w-4 h-4" /> بازنشانی
          </button>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-3xl bg-[#171b26] border border-red-500/40 p-5 text-center space-y-4">
            <h3 className="text-lg font-black text-white">مطمئن هستید؟</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              با تأیید این گزینه تمام پیشرفت، رکوردها، سکه‌ها و ماشین‌های خریداری‌شده حذف می‌شوند.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                  soundEngine.playClick();
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs transition"
              >
                بله، پاک شود
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-xs transition"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
