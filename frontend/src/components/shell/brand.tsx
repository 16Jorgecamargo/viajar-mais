import { LinkOrAnchor } from "@/components/ui/link-or-anchor";
import { artAssets } from "@/components/art/assets";
import { cn } from "@/lib/cn";

interface BrandProps {
  href?: string;
  tone?: "light" | "dark";
  tagline?: string;
  className?: string;
}

export function Brand({ href = "/", tone = "light", tagline, className }: BrandProps) {
  return (
    <LinkOrAnchor href={href} className={cn("group inline-flex items-center gap-2.5 rounded-sm", className)} aria-label="Viajar+, página inicial">
      <img
        src={artAssets.brandTree}
        alt=""
        aria-hidden="true"
        width={272}
        height={146}
        className="h-8 w-auto drop-shadow-[0_2px_2px_rgb(90_40_0/0.3)] transition-transform duration-300 group-hover:-rotate-3"
      />
      <span className="flex flex-col leading-none">
        <span className={cn("font-display text-[1.6rem] leading-none", tone === "dark" ? "text-cream-200" : "text-forest-900")}>Viajar+</span>
        {tagline ? (
          <span className={cn("mt-1 text-[0.78rem] font-medium", tone === "dark" ? "text-ink-on-dark-muted" : "text-ink-muted")}>{tagline}</span>
        ) : null}
      </span>
    </LinkOrAnchor>
  );
}
