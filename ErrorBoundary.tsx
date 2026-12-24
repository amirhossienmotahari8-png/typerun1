import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = { hasError: false, message: "" };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || "خطای غیرمنتظره در اجرای بازی رخ داد.",
    };
  }

  public componentDidCatch(error: Error): void {
    console.error("Game runtime error:", error);
  }

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#13161e] text-slate-100 flex items-center justify-center p-6"
        >
          <div className="max-w-sm w-full rounded-3xl bg-[#171b26] border border-red-500/40 p-6 text-center space-y-4">
            <h1 className="text-xl font-black text-red-400">خطا در بارگذاری بازی</h1>
            <p className="text-xs text-slate-300 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition"
            >
              بارگذاری مجدد
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
