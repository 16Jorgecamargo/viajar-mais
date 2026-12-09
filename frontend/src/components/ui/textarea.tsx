import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { fieldBase } from "./field-styles";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, rows, ...props },
  ref,
) {
  return <textarea ref={ref} rows={rows ?? 4} className={cn(fieldBase, "min-h-28 resize-y py-3 leading-relaxed", className)} {...props} />;
});
