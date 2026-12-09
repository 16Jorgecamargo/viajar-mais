"use client";

import type { Region } from "@viajar/contracts";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";

export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 1157;
const mapArt = "/assets/images/journey/state-map.webp";

export interface MapPin {
  slug: string;
  name: string;
  regionCode: string;
  x: number;
  y: number;
  href: string;
}

interface RegionMapProps {
  regions: Region[];
  selected?: string;
  onSelect: (code: string | undefined) => void;
  pins?: MapPin[];
  label?: string;
  className?: string;
  showCaption?: boolean;
}

export function RegionMap({ regions, selected, onSelect, pins = [], label = "Mapa das regiões turísticas do Paraná", className, showCaption = true }: RegionMapProps) {
  const [hovered, setHovered] = useState<string | undefined>();
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const focusCode = hovered ?? selected;
  const focusRegion = regions.find((region) => region.code === focusCode);
  const ordered = [...regions].sort((a, b) => Number(a.code === focusCode) - Number(b.code === focusCode));

  function toggle(code: string) {
    onSelect(selected === code ? undefined : code);
  }

  function handleKey(event: KeyboardEvent<SVGPathElement>, code: string) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggle(code);
    }
  }

  return (
    <figure className={cn("relative", className)}>
      <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="group" aria-label={label} className="block h-auto w-full overflow-visible">
        <image href={mapArt} x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} preserveAspectRatio="xMidYMid meet" />
        {selected ? (
          <path
            d={regions.filter((region) => region.code !== selected).map((region) => region.outlinePath).join(" ")}
            fill="#2b1a06"
            fillOpacity={0.32}
            fillRule="nonzero"
            pointerEvents="none"
            className="transition-opacity duration-300"
          />
        ) : null}
        {ordered.map((region) => {
          const active = region.code === selected;
          const lit = region.code === focusCode;
          return (
            <path
              key={region.code}
              d={region.outlinePath}
              role="button"
              tabIndex={0}
              aria-pressed={active}
              aria-label={`${region.name}: ${region.destinationCount} ${region.destinationCount === 1 ? "destino" : "destinos"}`}
              onClick={() => toggle(region.code)}
              onKeyDown={(event) => handleKey(event, region.code)}
              onMouseEnter={() => setHovered(region.code)}
              onMouseLeave={() => setHovered(undefined)}
              onFocus={() => setHovered(region.code)}
              onBlur={() => setHovered(undefined)}
              fill={lit && !active ? "#fff6e4" : "transparent"}
              fillOpacity={lit && !active ? 0.26 : 0}
              stroke={lit || active ? "#fbe6c8" : "transparent"}
              strokeWidth={lit || active ? 7 : 0}
              strokeLinejoin="round"
              className="cursor-pointer outline-none transition-[fill-opacity,stroke-width] duration-200 focus-visible:[stroke:#0f5a66] focus-visible:[stroke-width:9]"
              style={{ filter: active ? "drop-shadow(0 6px 8px rgb(40 24 4 / 0.45))" : undefined }}
            />
          );
        })}
        {pins.map((pin) => {
          const dim = selected && pin.regionCode !== selected;
          return (
            <a
              key={pin.slug}
              href={pin.href}
              aria-label={`Ver destino ${pin.name}`}
              onClick={(event) => {
                event.preventDefault();
                router.push(pin.href);
              }}
              className="group/pin outline-none"
              style={{ opacity: dim ? 0.35 : 1, transition: "opacity 200ms" }}
            >
              <circle cx={pin.x} cy={pin.y} r={34} fill="transparent" />
              <circle cx={pin.x} cy={pin.y + 5} r={17} fill="#2b1a06" fillOpacity={0.25} />
              <circle cx={pin.x} cy={pin.y} r={17} fill="#c9470c" stroke="#fbe6c8" strokeWidth={6} className="transition-[r] duration-150 group-hover/pin:[r:23] group-focus-visible/pin:[r:23]" />
              <title>{pin.name}</title>
            </a>
          );
        })}
      </svg>
      {showCaption ? (
        <figcaption className="pointer-events-none absolute left-2 top-2 sm:left-4 sm:top-4" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={focusRegion?.code ?? "none"}
              initial={reduceMotion ? false : { opacity: 0, y: -6, rotate: -2 }}
              animate={{ opacity: 1, y: 0, rotate: -1.5 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="paper-light inline-flex flex-col rounded-sm border border-cream-500 px-3 py-2 shadow-[var(--shadow-paper)]"
            >
              {focusRegion ? (
                <>
                  <span className="font-serif text-[1.05rem] font-bold leading-tight text-forest-900">{focusRegion.name}</span>
                  <span className="text-[0.85rem] text-ink-muted">
                    {focusRegion.destinationCount} {focusRegion.destinationCount === 1 ? "destino" : "destinos"}
                    {focusRegion.code === selected ? " · selecionada" : ""}
                  </span>
                </>
              ) : (
                <span className="text-[0.92rem] font-medium text-ink-soft">Toque numa região para filtrar</span>
              )}
            </motion.span>
          </AnimatePresence>
        </figcaption>
      ) : null}
    </figure>
  );
}
