import type { ReactNode } from "react";

interface AuthCardProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCard({ title, description, children, footer }: AuthCardProps) {
  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[clamp(2.1rem,4vw,2.9rem)] leading-[1.02] text-forest-900">{title}</h1>
        {description ? <p className="text-[1.05rem] text-ink-soft">{description}</p> : null}
      </div>
      <div className="paper-light rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:p-7">{children}</div>
      {footer ? <div className="text-center text-[1rem] text-ink-soft">{footer}</div> : null}
    </div>
  );
}
