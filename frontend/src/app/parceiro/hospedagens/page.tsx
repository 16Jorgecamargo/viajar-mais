import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { RoleGate } from "@/components/partner/role-gate";
import { buttonVariants } from "@/components/ui/button";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { AccommodationList } from "@/features/partner-listings/components/accommodation-list";

export const metadata: Metadata = { title: "Hospedagens" };

export default function PartnerAccommodationsPage() {
  return (
    <RoleGate role="lodging">
      <div className="flex flex-col gap-6">
        <IllustratedHeader
          variant="partner"
          title="Hospedagens"
          description="Seus estabelecimentos, do rascunho à publicação. Cada um reúne os tipos de acomodação, as fotos e as regras da casa."
          actions={
            <Link href="/parceiro/hospedagens/novo" className={buttonVariants({ variant: "primary" })}>
              <Plus aria-hidden="true" />
              Nova hospedagem
            </Link>
          }
        />
        <Suspense fallback={<GralhaLoader label="Carregando hospedagens…" />}>
          <AccommodationList />
        </Suspense>
      </div>
    </RoleGate>
  );
}
