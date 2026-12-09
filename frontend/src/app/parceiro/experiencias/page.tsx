import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { RoleGate } from "@/components/partner/role-gate";
import { buttonVariants } from "@/components/ui/button";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { ExperienceList } from "@/features/partner-listings/components/experience-list";

export const metadata: Metadata = { title: "Experiências" };

export default function PartnerExperiencesPage() {
  return (
    <RoleGate role="experience">
      <div className="flex flex-col gap-6">
        <IllustratedHeader
          variant="partner"
          title="Experiências"
          description="Passeios e atividades que você oferece. Cada experiência tem suas sessões, com vagas e horários próprios."
          actions={
            <Link href="/parceiro/experiencias/novo" className={buttonVariants({ variant: "primary" })}>
              <Plus aria-hidden="true" />
              Nova experiência
            </Link>
          }
        />
        <Suspense fallback={<GralhaLoader label="Carregando experiências…" />}>
          <ExperienceList />
        </Suspense>
      </div>
    </RoleGate>
  );
}
