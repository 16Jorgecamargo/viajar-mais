import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleGate } from "@/components/partner/role-gate";
import { EditorSkeleton } from "@/features/partner-listings/components/editor-states";
import { AccommodationEditor } from "@/features/partner-listings/components/accommodation-editor";

export const metadata: Metadata = { title: "Editar hospedagem" };

export default async function AccommodationEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <RoleGate role="lodging">
      <Suspense fallback={<EditorSkeleton />}>
        <AccommodationEditor id={id} />
      </Suspense>
    </RoleGate>
  );
}
