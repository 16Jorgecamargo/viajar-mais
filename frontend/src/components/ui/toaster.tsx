"use client";

import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Toaster as SonnerToaster } from "sonner";
import { Spinner } from "./spinner";

const narrowQuery = "(max-width: 639px)";

function subscribeNarrow(onChange: () => void) {
  const media = window.matchMedia(narrowQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function useNarrowViewport() {
  return useSyncExternalStore(subscribeNarrow, () => window.matchMedia(narrowQuery).matches, () => false);
}

export function Toaster() {
  const narrow = useNarrowViewport();
  return (
    <SonnerToaster
      position={narrow ? "top-center" : "bottom-right"}
      mobileOffset={{ top: 76, left: 16, right: 16 }}
      closeButton
      gap={10}
      icons={{
        success: <CircleCheck className="size-5 text-moss-700" aria-hidden="true" />,
        error: <CircleAlert className="size-5 text-danger-600" aria-hidden="true" />,
        warning: <TriangleAlert className="size-5 text-orange-600" aria-hidden="true" />,
        info: <Info className="size-5 text-petrol-700" aria-hidden="true" />,
        loading: <Spinner className="text-forest-900" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "paper-light group pointer-events-auto relative flex w-[min(24rem,calc(100vw-2rem))] items-start gap-3 rounded-field border border-cream-500 py-3.5 pl-4 pr-10 text-ink shadow-[var(--shadow-float),var(--shadow-bevel-paper)]",
          title: "font-semibold text-forest-900 leading-snug",
          description: "text-[0.95rem] text-ink-soft",
          icon: "mt-0.5 shrink-0",
          actionButton: "relief-clay ml-auto rounded-pill px-3 py-1 text-sm font-medium text-white",
          cancelButton: "rounded-pill px-3 py-1 text-sm font-medium text-ink-soft hover:bg-forest-900/8",
          closeButton:
            "absolute right-2 top-2 grid size-7 place-items-center rounded-full text-ink-muted hover:bg-forest-900/8 hover:text-forest-900 [&_svg]:size-3.5",
          error: "border-danger-600/40",
          success: "border-moss-600/40",
        },
      }}
    />
  );
}
