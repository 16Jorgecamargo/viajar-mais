import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { artAssets } from "./assets";

export type WaveTone = "paper" | "cream" | "forest" | "deep" | "clay" | "moss" | "leaf";

interface ToneSpec {
  art: string;
  mask?: string;
  fill: string;
}

const tones: Record<WaveTone, ToneSpec> = {
  paper: {
    art: artAssets.wavePaper,
    mask: artAssets.maskPaper,
    fill: `url(${artAssets.paper}) 0 100% / 600px, var(--color-cream-100)`,
  },
  cream: {
    art: artAssets.wavePaper,
    mask: artAssets.maskPaper,
    fill: `url(${artAssets.paper}) 0 100% / 600px, var(--color-cream-200)`,
  },
  forest: {
    art: artAssets.waveForest,
    mask: artAssets.maskForest,
    fill: `url(${artAssets.relief}) 0 100% / 460px, var(--color-forest-900)`,
  },
  deep: {
    art: artAssets.waveForest,
    mask: artAssets.maskForest,
    fill: `url(${artAssets.relief}) 0 100% / 460px, var(--color-forest-950)`,
  },
  clay: {
    art: artAssets.waveClay,
    mask: artAssets.maskForest,
    fill: `url(${artAssets.relief}) 0 100% / 340px, #cf5a12`,
  },
  moss: { art: artAssets.waveMoss, fill: "#7c8c22" },
  leaf: { art: artAssets.waveLeaf, fill: "#2c6a39" },
};

interface PaperWaveProps {
  tone?: WaveTone;
  crest?: string;
  rise?: string;
  flip?: boolean;
  mirror?: boolean;
  shadow?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function PaperWave({ tone = "paper", crest = "clamp(34px, 5vw, 64px)", rise = "0px", flip, mirror, shadow = true, className, style }: PaperWaveProps) {
  const spec = tones[tone];
  const blend = tone === "paper" || tone === "cream" ? "normal" : "soft-light";
  const fillMask = spec.mask
    ? {
        WebkitMask: `url(${spec.mask}) 0 0 / 100% ${crest} no-repeat, linear-gradient(#000, #000) 0 calc(${crest} - 1px) / 100% 100% no-repeat`,
        mask: `url(${spec.mask}) 0 0 / 100% ${crest} no-repeat, linear-gradient(#000, #000) 0 calc(${crest} - 1px) / 100% 100% no-repeat`,
      }
    : {
        background: `linear-gradient(${spec.fill}, ${spec.fill}) 0 calc(${crest} - 1px) / 100% 100% no-repeat`,
      };
  const transforms = [flip ? "scaleY(-1)" : "", mirror ? "scaleX(-1)" : ""].filter(Boolean).join(" ");
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none relative w-full select-none", className)}
      style={{
        height: `calc(${crest} + ${rise})`,
        transform: transforms || undefined,
        filter: shadow ? "drop-shadow(0 -4px 5px rgb(40 26 6 / 0.28))" : undefined,
        ...style,
      }}
    >
      {spec.mask ? (
        <span className="absolute inset-0" style={{ background: spec.fill, backgroundBlendMode: blend, ...fillMask }} />
      ) : (
        <span className="absolute inset-0" style={fillMask} />
      )}
      <span
        className="absolute inset-x-0 top-0"
        style={{ height: `calc(${crest} + 1px)`, background: `url(${spec.art}) 0 0 / 100% 100% no-repeat` }}
      />
    </div>
  );
}

interface PaperWaveStackProps {
  layers: WaveTone[];
  crest?: string;
  step?: string;
  className?: string;
}

export function PaperWaveStack({ layers, crest = "clamp(34px, 5vw, 64px)", step = "clamp(10px, 1.6vw, 22px)", className }: PaperWaveStackProps) {
  const count = layers.length;
  return (
    <div aria-hidden="true" className={cn("pointer-events-none relative w-full", className)} style={{ height: `calc(${crest} + ${step} * ${count - 1})` }}>
      {layers.map((tone, index) => (
        <PaperWave
          key={`${tone}-${index}`}
          tone={tone}
          crest={crest}
          rise={`calc(${step} * ${count - 1 - index})`}
          mirror={index % 2 === 1}
          className="absolute inset-x-0 bottom-0"
          style={{ zIndex: index }}
        />
      ))}
    </div>
  );
}
