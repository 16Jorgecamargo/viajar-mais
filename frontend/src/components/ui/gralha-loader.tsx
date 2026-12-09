import { GralhaFlight } from "@/components/art/gralha-flight";
import { cn } from "@/lib/cn";

interface GralhaLoaderProps {
  label?: string;
  className?: string;
  size?: "sm" | "md";
}

export function GralhaLoader({ label = "Carregando…", className, size = "md" }: GralhaLoaderProps) {
  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col items-center gap-3 py-8 text-center", className)}>
      <GralhaFlight className={size === "sm" ? "w-16" : "w-24"} />
      <span className="h-1.5 w-20 rounded-[50%] bg-forest-950/12 blur-[3px]" aria-hidden="true" />
      <p className="text-base font-medium text-ink-soft">{label}</p>
    </div>
  );
}
