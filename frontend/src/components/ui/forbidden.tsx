import Link from "next/link";
import { LinkOrAnchor } from "./link-or-anchor";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { buttonVariants } from "./button";
import { StateIllustration } from "./state-illustration";

interface ForbiddenProps {
  title?: string;
  description?: ReactNode;
  homeHref?: string;
  homeLabel?: string;
  className?: string;
}

export function Forbidden({
  title = "Esta trilha é reservada",
  description = "Sua conta não tem permissão para abrir esta área. Se você acha que deveria ter acesso, entre com outra conta ou fale com a equipe Viajar+.",
  homeHref = "/",
  homeLabel = "Voltar ao início",
  className,
}: ForbiddenProps) {
  return (
    <div className={cn("mx-auto flex max-w-lg flex-col items-center gap-5 py-12 text-center", className)}>
      <StateIllustration art="capybara" />
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[clamp(2rem,4vw,2.75rem)] text-forest-900">{title}</h1>
        <p className="text-[1.05rem] text-ink-soft">{description}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <LinkOrAnchor href={homeHref} className={buttonVariants({ variant: "primary" })}>
          {homeLabel}
        </LinkOrAnchor>
        <Link href="/entrar" className={buttonVariants({ variant: "paper" })}>
          Entrar com outra conta
        </Link>
      </div>
    </div>
  );
}
