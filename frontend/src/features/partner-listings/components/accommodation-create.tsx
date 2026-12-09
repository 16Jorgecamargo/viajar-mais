"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { useCreateAccommodationMutation } from "../hooks";
import { AccommodationForm } from "./accommodation-form";
import { AccommodationBreadcrumb } from "./accommodation-editor";

export function AccommodationCreate() {
  const router = useRouter();
  const create = useCreateAccommodationMutation();
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="partner"
        breadcrumb={<AccommodationBreadcrumb name="Nova hospedagem" />}
        title="Nova hospedagem"
        description="Comece pelo estabelecimento. Ele fica como rascunho até você cadastrar as acomodações e enviar para análise."
      />
      <section className="paper-light max-w-4xl rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:p-6" aria-label="Dados do estabelecimento">
        <AccommodationForm
          submitLabel="Criar rascunho"
          pendingLabel="Criando…"
          pending={create.isPending}
          onSubmit={(values, handlers) =>
            create.mutate(values, {
              onSuccess: (created) => {
                toast.success("Rascunho criado. Agora cadastre as acomodações e as fotos.");
                router.replace(`/parceiro/hospedagens/${created.id}/acomodacoes`);
              },
              onError: handlers.onError,
            })
          }
        />
      </section>
    </div>
  );
}
