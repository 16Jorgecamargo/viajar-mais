"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import { Dialog as SheetPrimitive } from "radix-ui";
import { forwardRef, type ComponentPropsWithoutRef, type ComponentRef } from "react";
import { cn } from "@/lib/cn";
import { DialogOverlay } from "./dialog";

export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;
export const SheetClose = SheetPrimitive.Close;
export const SheetTitle = SheetPrimitive.Title;
export const SheetDescription = SheetPrimitive.Description;

const sheetVariants = cva("fixed z-50 flex flex-col shadow-[var(--shadow-float)] outline-none", {
  variants: {
    side: {
      left: "inset-y-0 left-0 w-[min(22rem,88vw)] rounded-r-sheet data-[state=closed]:[animation:sheet-out-left_200ms_ease-in] data-[state=open]:[animation:sheet-in-left_320ms_var(--ease-paper)]",
      right: "inset-y-0 right-0 w-[min(26rem,92vw)] rounded-l-sheet data-[state=closed]:[animation:sheet-out-right_200ms_ease-in] data-[state=open]:[animation:sheet-in-right_320ms_var(--ease-paper)]",
      bottom: "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-sheet data-[state=closed]:[animation:sheet-out-bottom_200ms_ease-in] data-[state=open]:[animation:sheet-in-bottom_320ms_var(--ease-paper)]",
    },
    tone: {
      paper: "paper-light text-ink",
      forest: "relief-forest text-ink-on-dark",
    },
  },
  defaultVariants: { side: "right", tone: "paper" },
});

interface SheetContentProps extends ComponentPropsWithoutRef<typeof SheetPrimitive.Content>, VariantProps<typeof sheetVariants> {
  closeLabel?: string;
}

export const SheetContent = forwardRef<ComponentRef<typeof SheetPrimitive.Content>, SheetContentProps>(function SheetContent(
  { side, tone, className, children, closeLabel = "Fechar", ...props },
  ref,
) {
  return (
    <SheetPrimitive.Portal>
      <DialogOverlay />
      <SheetPrimitive.Content
        ref={ref}
        data-surface={tone === "forest" ? "dark" : undefined}
        className={cn(sheetVariants({ side, tone }), className)}
        {...props}
      >
        {children}
        <SheetPrimitive.Close
          className={cn(
            "absolute right-3 top-3 z-20 inline-flex size-11 items-center justify-center rounded-full transition-colors",
            tone === "forest" ? "text-cream-200 hover:bg-cream-200/12" : "text-ink-muted hover:bg-forest-900/8 hover:text-forest-900",
          )}
        >
          <X aria-hidden="true" className="size-5" />
          <span className="sr-only">{closeLabel}</span>
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
});
