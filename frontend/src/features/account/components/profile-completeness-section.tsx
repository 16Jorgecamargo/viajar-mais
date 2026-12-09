"use client";

import { CircleCheck, CircleDashed } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { useInterestsQuery, useProfileQuery } from "@/features/users/hooks";
import { profileCompleteness, type ProfileCompleteness } from "@/features/users/profile-completeness";
import { cn } from "@/lib/cn";
import { OverviewSection } from "./overview-layout";

export function CompletenessMeter({ completeness, className }: { completeness: ProfileCompleteness; className?: string }) {
  const { percent } = completeness;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-display text-[2.4rem] leading-none text-forest-900">{percent}%</span>
        <span className="text-[0.95rem] text-ink-muted">{percent === 100 ? "Perfil completo" : "do perfil preenchido"}</span>
      </div>
      <div
        role="progressbar"
        aria-label="Perfil preenchido"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-3 overflow-hidden rounded-full border border-cream-500 bg-cream-300 shadow-[var(--shadow-inset-field)]"
      >
        <div className="relief-moss h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(percent, 4)}%` }} />
      </div>
    </div>
  );
}

export function CompletenessChecklist({ completeness }: { completeness: ProfileCompleteness }) {
  return (
    <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
      {completeness.steps.map((step) => (
        <li key={step.id} className={cn("flex items-center gap-2 text-[0.98rem]", step.done ? "text-ink-muted" : "font-medium text-forest-900")}>
          {step.done ? <CircleCheck aria-hidden="true" className="size-[1.1rem] text-moss-700" /> : <CircleDashed aria-hidden="true" className="size-[1.1rem] text-terracotta-600" />}
          <span className={step.done ? "line-through decoration-cream-600" : undefined}>{step.label}</span>
          <span className="sr-only">{step.done ? "preenchido" : "pendente"}</span>
        </li>
      ))}
    </ul>
  );
}

export function ProfileCompletenessSummary() {
  const profile = useProfileQuery();
  const interests = useInterestsQuery();
  if (profile.isPending) {
    return (
      <div className="flex flex-col gap-4" aria-hidden="true">
        <Skeleton className="h-10 w-28" />
        <Skeleton className="h-3 w-full rounded-full" />
        <SkeletonText lines={3} />
      </div>
    );
  }
  if (profile.isError) return <QueryError compact error={profile.error} onRetry={() => void profile.refetch()} retrying={profile.isFetching} />;
  const completeness = profileCompleteness(profile.data, interests.data);
  return (
    <div className="flex flex-1 flex-col gap-4">
      <CompletenessMeter completeness={completeness} />
      {completeness.missing.length > 0 ? (
        <>
          <CompletenessChecklist completeness={completeness} />
          <Link href="/conta/perfil" className={cn(buttonVariants({ variant: "paper", size: "sm" }), "mt-auto self-start")}>
            Completar perfil
          </Link>
        </>
      ) : (
        <p className="text-[0.98rem] text-ink-soft">Tudo preenchido. Assim fica mais fácil receber sugestões do seu jeito.</p>
      )}
    </div>
  );
}

export function ProfileCompletenessSection() {
  return (
    <OverviewSection id="profile-completeness" title="Seu perfil" action={{ href: "/conta/perfil", label: "Editar" }} span="third">
      <ProfileCompletenessSummary />
    </OverviewSection>
  );
}
