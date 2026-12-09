import Link from "next/link";
import { LinkOrAnchor } from "./link-or-anchor";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { buttonVariants } from "./button";
import { StateIllustration } from "./state-illustration";

interface NotFoundStateProps {
  title?: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function NotFoundState({
  title = "Essa trilha não existe",
  description = "O endereço pode ter mudado ou a página saiu do mapa. Volte ao início ou explore hospedagens e experiências pelo Paraná.",
  action,
  className,
}: NotFoundStateProps) {
  return (
    <div className={cn("mx-auto flex max-w-lg flex-col items-center gap-5 py-12 text-center", className)}>
      <StateIllustration art="compass" />
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[clamp(2rem,4vw,2.75rem)] text-forest-900">{title}</h1>
        <p className="text-[1.05rem] text-ink-soft">{description}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {action ?? (
          <>
            <LinkOrAnchor href="/" className={buttonVariants({ variant: "primary" })}>
              Voltar ao início
            </LinkOrAnchor>
            <Link href="/explorar" className={buttonVariants({ variant: "paper" })}>
              Explorar o Paraná
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
