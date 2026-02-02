"use client";

import type { Step } from "@/types";

const steps: { key: Step; label: string; number: number }[] = [
  { key: "upload", label: "Upload Data", number: 1 },
  { key: "member_vs_member", label: "Member vs Member", number: 2 },
  { key: "client_vs_member", label: "Client vs Member", number: 3 },
  { key: "export", label: "Export Results", number: 4 },
];

export default function Header({
  currentStep,
  onStepClick,
}: {
  currentStep: Step;
  onStepClick: (step: Step) => void;
}) {
  const currentIdx = steps.findIndex((s) => s.key === currentStep);

  return (
    <header className="bg-brand-violet-dark text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Duplicate Contact Detection
            </h1>
            <p className="text-sm text-white/60 mt-0.5">
              AI-powered duplicate resolution for legal industry databases
            </p>
          </div>
          <div className="flex items-center gap-2 bg-brand-violet/50 px-4 py-2 rounded-lg">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-sm text-white/80">Detection Engine Active</span>
          </div>
        </div>

        {/* Step indicator */}
        <nav className="flex items-center gap-1">
          {steps.map((step, idx) => {
            const isActive = step.key === currentStep;
            const isCompleted = idx < currentIdx;
            const isClickable = idx <= currentIdx;

            return (
              <button
                key={step.key}
                onClick={() => isClickable && onStepClick(step.key)}
                disabled={!isClickable}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
                  ${
                    isActive
                      ? "bg-brand-red text-white shadow-md"
                      : isCompleted
                      ? "bg-brand-violet-light text-white/90 hover:bg-brand-violet cursor-pointer"
                      : "bg-brand-violet text-white/40 cursor-not-allowed"
                  }
                `}
              >
                <span
                  className={`
                    w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                    ${
                      isActive
                        ? "bg-white text-brand-red"
                        : isCompleted
                        ? "bg-white/20 text-white"
                        : "bg-white/10 text-white/40"
                    }
                  `}
                >
                  {isCompleted ? "\u2713" : step.number}
                </span>
                {step.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
