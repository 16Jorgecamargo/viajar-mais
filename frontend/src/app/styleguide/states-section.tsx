"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Forbidden } from "@/components/ui/forbidden";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { NotFoundState } from "@/components/ui/not-found-state";
import { Spinner } from "@/components/ui/spinner";
import { GuideSection } from "./section";

export function StatesSection() {
  const [retrying, setRetrying] = useState(false);
  return (
    <GuideSection id="estados" title="Estados de tela" description="Vazio, erro, carregando, acesso negado e página inexistente, cada um com ilustração própria e uma ação clara.">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="paper-light rounded-sheet border border-cream-500">
          <EmptyState
            title="Nenhum favorito ainda"
            description="Toque no coração de uma hospedagem ou experiência para guardar aqui."
            action={<Button variant="secondary">Explorar hospedagens</Button>}
          />
        </div>
        <div className="paper-light rounded-sheet border border-cream-500">
          <ErrorState
            onRetry={() => {
              setRetrying(true);
              window.setTimeout(() => setRetrying(false), 1200);
            }}
            retrying={retrying}
          />
        </div>
        <div className="paper-light rounded-sheet border border-cream-500">
          <EmptyState art="araucaria" title="Nenhum resultado para esses filtros" description="Tente outras datas ou remova algum filtro." action={<Button variant="paper">Limpar filtros</Button>} />
        </div>
        <div className="paper-light flex flex-col items-center justify-center gap-6 rounded-sheet border border-cream-500">
          <GralhaLoader label="Procurando hospedagens…" />
          <div className="flex items-center gap-3 pb-8 text-ink-soft">
            <Spinner label="Carregando" />
            Spinner para ações pequenas
          </div>
        </div>
        <div className="paper-light rounded-sheet border border-cream-500 px-4">
          <Forbidden />
        </div>
        <div className="paper-light rounded-sheet border border-cream-500 px-4">
          <NotFoundState />
        </div>
      </div>
    </GuideSection>
  );
}
