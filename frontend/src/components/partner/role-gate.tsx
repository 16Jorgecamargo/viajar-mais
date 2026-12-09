"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { usePartnerAccess } from "./use-partner-access";

interface RoleGateProps {
  role: "lodging" | "experience";
  children: ReactNode;
}

const copy = {
  lodging: {
    title: "Sua parceria não inclui hospedagens",
    description: "Esta seção é para quem administra pousadas, hotéis, chalés e casas. Para incluir hospedagens na sua parceria, fale com a equipe Viajar+.",
  },
  experience: {
    title: "Sua parceria não inclui experiências",
    description: "Esta seção é para quem oferece passeios e atividades. Para incluir experiências na sua parceria, fale com a equipe Viajar+.",
  },
};

export function RoleGate({ role, children }: RoleGateProps) {
  const access = usePartnerAccess();
  if (access[role]) return <>{children}</>;
  return (
    <div className="paper-light rounded-sheet border border-cream-500/80 shadow-[var(--shadow-paper)]">
      <EmptyState
        art="capybara"
        title={copy[role].title}
        description={copy[role].description}
        action={
          <Link href="/parceiro" className={buttonVariants({ variant: "secondary" })}>
            Voltar à visão geral
          </Link>
        }
      />
    </div>
  );
}
