"use client";

import { IllustratedHeader } from "@/components/art/illustrated-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/features/auth/session-context";

function greetingFor(hour: number): string {
  if (hour < 5) return "Boa noite";
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

export function AccountGreeting() {
  const { user, status } = useSession();
  const firstName = user?.name.split(" ")[0];
  const title =
    status === "authenticated" && firstName ? (
      <>
        {greetingFor(new Date().getHours())}, <span className="text-terracotta-700">{firstName}</span>
      </>
    ) : (
      <Skeleton className="h-11 w-72 max-w-full" />
    );
  return (
    <IllustratedHeader
      variant="account"
      title={title}
      description="Seu canto na Viajar+: acompanhe avisos, deixe o perfil em dia e planeje a próxima ida ao Paraná."
    />
  );
}
