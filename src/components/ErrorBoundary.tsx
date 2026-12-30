import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || "Unexpected application error",
    };
  }

  componentDidCatch(error: Error) {
    console.error("Kurd Fit ErrorBoundary caught:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center bg-[#f6fbf8] p-6 text-[#063b2b]"
        >
          <div className="max-w-md w-full rounded-[2rem] bg-white p-8 shadow-xl border border-[#059669]/20 space-y-4 text-center">
            <h1 className="font-display-kf text-2xl font-black">هەڵەیەک ڕوویدا</h1>
            <p className="text-sm text-[#4d6f62] break-words">
              {this.state.message.slice(0, 240)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-full bg-[#059669] px-6 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              دووبارە بارکردنەوە
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
