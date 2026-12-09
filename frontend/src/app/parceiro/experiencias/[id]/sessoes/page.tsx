import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleGate } from "@/components/partner/role-gate";
import { EditorSkeleton } from "@/features/partner-listings/components/editor-states";
import { SessionsScreen } from "@/features/partner-sessions/components/sessions-screen";

export const metadata: Metadata = { title: "Sessões" };

export default async function ExperienceSessionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <RoleGate role="experience">
      <Suspense fallback={<EditorSkeleton />}>
        <SessionsScreen experienceId={id} />
      </Suspense>
    </RoleGate>
  );
}
