import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export interface StepperStep {
  id: string;
  label: string;
  description?: string;
}

interface StepperProps {
  steps: StepperStep[];
  current: number;
  className?: string;
  label?: string;
}

export function Stepper({ steps, current, className, label = "Etapas" }: StepperProps) {
  return (
    <nav aria-label={label} className={className}>
      <ol className="flex w-full items-start">
        {steps.map((step, index) => {
          const done = index < current;
          const active = index === current;
          const last = index === steps.length - 1;
          return (
            <li key={step.id} aria-current={active ? "step" : undefined} className={cn("relative flex flex-1 flex-col items-center text-center", last && "flex-none sm:flex-1")}>
              {!last ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-[calc(50%+1.4rem)] right-[calc(-50%+1.4rem)] top-[1.05rem] h-0 border-t-[3px] border-dashed",
                    done ? "border-moss-600" : "border-cream-500",
                  )}
                />
              ) : null}
              <span
                className={cn(
                  "relative z-10 grid size-[2.2rem] place-items-center rounded-full border-2 text-[0.95rem] font-semibold transition-colors",
                  done && "relief-moss border-moss-700 text-white",
                  active && "relief-clay border-terracotta-700 text-white shadow-[0_0_0_4px_rgb(201_71_12/0.18)]",
                  !done && !active && "border-cream-600/60 bg-cream-50 text-ink-muted",
                )}
              >
                {done ? <Check aria-hidden="true" strokeWidth={3} className="size-4" /> : index + 1}
              </span>
              <span className={cn("mt-2 max-w-[11rem] px-1 text-[0.92rem] font-semibold leading-tight", active ? "text-forest-900" : "text-ink-muted", !active && "max-sm:sr-only")}>
                {step.label}
                {done ? <span className="sr-only"> (concluída)</span> : null}
              </span>
              {step.description ? <span className="mt-0.5 hidden max-w-[11rem] text-[0.85rem] text-ink-muted sm:block">{step.description}</span> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
