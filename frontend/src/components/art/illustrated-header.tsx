import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { artAssets } from "./assets";
import { GralhaFlight } from "./gralha-flight";
import { PaperWave } from "./paper-wave";
import { SceneLayer } from "./scene-layer";

type HeaderVariant = "public" | "account" | "partner" | "admin";
type HeaderScene = "mata" | "falls" | "range";

interface IllustratedHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumb?: ReactNode;
  variant?: HeaderVariant;
  scene?: HeaderScene;
  showBird?: boolean;
  className?: string;
  children?: ReactNode;
}

const sceneArt: Record<HeaderScene, string> = {
  mata: artAssets.vistaMata,
  falls: artAssets.vistaFalls,
  range: artAssets.duskRange,
};

function HeaderText({
  title,
  description,
  actions,
  breadcrumb,
  tone,
  compact,
}: Pick<IllustratedHeaderProps, "title" | "description" | "actions" | "breadcrumb"> & { tone: "light" | "dark"; compact?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      {breadcrumb ? <div className={cn("text-[0.95rem]", tone === "dark" ? "text-ink-on-dark-muted" : "text-ink-muted")}>{breadcrumb}</div> : null}
      <h1 className={cn("font-display leading-[1.02]", compact ? "text-[clamp(1.85rem,3vw,2.6rem)]" : "text-[clamp(2rem,4.2vw,3.4rem)]", tone === "dark" ? "text-cream-200" : "text-forest-900")}>{title}</h1>
      {description ? (
        <p className={cn("max-w-[56ch] text-[1.08rem] leading-relaxed", tone === "dark" ? "text-ink-on-dark-muted" : "text-ink-soft")}>{description}</p>
      ) : null}
      {actions ? <div className="mt-2 flex flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  );
}

export function IllustratedHeader({
  title,
  description,
  actions,
  breadcrumb,
  variant = "public",
  scene = "mata",
  showBird = true,
  className,
  children,
}: IllustratedHeaderProps) {
  if (variant === "admin") {
    return (
      <header data-surface="dark" className={cn("relief-forest relative isolate overflow-hidden rounded-sheet", className)}>
        <img src={artAssets.duskRange} alt="" aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] w-full object-cover object-bottom opacity-25 mix-blend-luminosity" />
        <div className="relative px-6 py-7 sm:px-9 sm:py-9">
          <HeaderText title={title} description={description} actions={actions} breadcrumb={breadcrumb} tone="dark" compact />
          {children}
        </div>
      </header>
    );
  }

  if (variant === "partner") {
    return (
      <header className={cn("relative isolate overflow-hidden rounded-sheet border border-cream-500/70 bg-cream-50/70", className)}>
        <div className="relative h-16 overflow-hidden sm:h-20" aria-hidden="true">
          <div className="absolute inset-0 bg-gradient-to-b from-orange-100 to-cream-200" />
          <img src={artAssets.duskRange} alt="" className="absolute inset-x-0 bottom-0 h-full w-full object-cover object-[50%_85%]" />
          <PaperWave tone="cream" crest="22px" className="absolute inset-x-0 -bottom-px" />
        </div>
        <div className="relative px-6 pb-7 pt-3 sm:px-9">
          <HeaderText title={title} description={description} actions={actions} breadcrumb={breadcrumb} tone="light" compact />
          {children}
        </div>
      </header>
    );
  }

  if (variant === "account") {
    return (
      <header className={cn("relative isolate overflow-hidden rounded-sheet", className)}>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-orange-100 via-cream-200 to-cream-200" aria-hidden="true" />
        <img
          src={artAssets.duskRange}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-5 left-1/2 -z-10 h-auto w-full min-w-[44rem] max-w-none -translate-x-1/2 [mask-image:linear-gradient(180deg,transparent,#000_45%)]"
        />
        <img
          src={artAssets.landmarkAraucaria}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 bottom-4 -z-10 hidden w-56 drop-shadow-[0_8px_10px_rgb(48_30_8/0.3)] md:block lg:w-64"
        />
        {showBird ? <GralhaFlight className="absolute right-[18%] top-5 hidden w-20 md:block lg:right-[20%]" /> : null}
        <div className="relative px-6 pb-[clamp(6.5rem,11vw,9rem)] pt-7 sm:px-9">
          <div className="max-w-[60%] max-md:max-w-none">
            <HeaderText title={title} description={description} actions={actions} breadcrumb={breadcrumb} tone="light" compact />
          </div>
          {children}
        </div>
        <PaperWave tone="paper" crest="40px" className="absolute inset-x-0 -bottom-px" />
      </header>
    );
  }

  return (
    <header className={cn("relative isolate overflow-hidden", className)}>
      <div className="absolute inset-0 -z-20 bg-gradient-to-b from-[#f9d7ac] via-orange-100 to-cream-200" aria-hidden="true" />
      <SceneLayer src={artAssets.cloud} drift="cloud" className="-z-10 left-[52%] top-6 w-40 opacity-70 sm:w-52" />
      <SceneLayer src={artAssets.cloud} drift="cloud" duration={80} delay={4} className="-z-10 left-[4%] top-3 hidden w-36 opacity-50 md:block" />
      <img
        src={artAssets.duskRange}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-6 left-1/2 -z-10 h-auto w-full min-w-[56rem] max-w-none -translate-x-1/2"
      />
      <img
        src={sceneArt[scene]}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-8 right-0 -z-10 hidden h-[86%] w-auto max-w-[52%] object-contain object-right-bottom drop-shadow-[0_10px_14px_rgb(20_30_10/0.35)] [mask-image:linear-gradient(90deg,transparent,#000_16%)] md:block"
      />
      {showBird ? <GralhaFlight className="absolute right-[9%] top-8 hidden w-24 lg:block" /> : null}
      <div className="mx-auto max-w-7xl px-5 pb-[clamp(10rem,15vw,13.5rem)] pt-10 sm:px-8 md:pt-14">
        <div className="max-w-xl">
          <HeaderText title={title} description={description} actions={actions} breadcrumb={breadcrumb} tone="light" />
        </div>
        {children}
      </div>
      <PaperWave tone="cream" className="absolute inset-x-0 -bottom-px" />
    </header>
  );
}
