"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { useCreateExperienceMutation } from "../hooks";
import { ExperienceBreadcrumb } from "./experience-editor";
import { ExperienceForm } from "./experience-form";

export function ExperienceCreate() {
  const router = useRouter();
  const create = useCreateExperienceMutation();
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="partner"
        breadcrumb={<ExperienceBreadcrumb name="Nova experiência" />}
        title="Nova experiência"
        description="Descreva o passeio. Ele fica como rascunho até você enviar para análise; as sessões podem ser criadas a qualquer momento."
      />
      <section className="paper-light max-w-4xl rounded-sheet border border-cream-500/80 p-5 shadow-[var(--shadow-paper)] sm:p-6" aria-label="Dados da experiência">
        <ExperienceForm
          submitLabel="Criar rascunho"
          pendingLabel="Criando…"
          pending={create.isPending}
          onSubmit={(values, handlers) =>
            create.mutate(values, {
              onSuccess: (created) => {
                toast.success("Rascunho criado. Agora adicione fotos e crie as sessões.");
                router.replace(`/parceiro/experiencias/${created.id}?aba=fotos`);
              },
              onError: handlers.onError,
            })
          }
        />
      </section>
    </div>
  );
}
