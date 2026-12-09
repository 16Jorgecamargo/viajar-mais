import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleGate } from "@/components/partner/role-gate";
import { EditorSkeleton } from "@/features/partner-listings/components/editor-states";
import { ExperienceEditor } from "@/features/partner-listings/components/experience-editor";

export const metadata: Metadata = { title: "Editar experiência" };

export default async function ExperienceEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <RoleGate role="experience">
      <Suspense fallback={<EditorSkeleton />}>
        <ExperienceEditor id={id} />
      </Suspense>
    </RoleGate>
  );
}
