import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { fieldBase } from "./field-styles";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leading?: ReactNode;
  trailing?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ className, leading, trailing, type, ...props }, ref) {
  const control = (
    <input
      ref={ref}
      type={type ?? "text"}
      className={cn(fieldBase, "h-12", leading ? "pl-11" : null, trailing ? "pr-12" : null, className)}
      {...props}
    />
  );
  if (!leading && !trailing) return control;
  return (
    <div className="relative">
      {leading ? (
        <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-ink-muted [&_svg]:size-[1.1rem]">{leading}</span>
      ) : null}
      {control}
      {trailing ? <span className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</span> : null}
    </div>
  );
});
