import { artAssets } from "@/components/art/assets";
import { cn } from "@/lib/cn";

export type StateArt = "gralha" | "capybara" | "train" | "araucaria" | "compass" | "map" | "falls";

const artSources: Record<StateArt, { src: string; className: string }> = {
  gralha: { src: artAssets.gralha, className: "w-32 sm:w-36" },
  capybara: { src: artAssets.capybara, className: "w-44 sm:w-52" },
  train: { src: artAssets.landmarkTrain, className: "w-48 sm:w-56" },
  araucaria: { src: artAssets.landmarkAraucaria, className: "w-44 sm:w-52" },
  compass: { src: artAssets.compass, className: "w-28 sm:w-32" },
  map: { src: artAssets.map, className: "w-56 sm:w-64" },
  falls: { src: artAssets.landmarkFalls, className: "w-40 sm:w-44" },
};

export function StateIllustration({ art, className }: { art: StateArt; className?: string }) {
  const spec = artSources[art];
  return (
    <div aria-hidden="true" className={cn("relative grid place-items-end justify-items-center", className)}>
      <span className="absolute bottom-0 h-5 w-[70%] rounded-[50%] bg-forest-950/12 blur-[6px]" />
      <img src={spec.src} alt="" draggable={false} className={cn("relative select-none drop-shadow-[0_8px_10px_rgb(48_30_8/0.25)]", spec.className)} />
    </div>
  );
}
