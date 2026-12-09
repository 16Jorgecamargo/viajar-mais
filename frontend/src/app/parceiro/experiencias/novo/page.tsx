import type { Metadata } from "next";
import { RoleGate } from "@/components/partner/role-gate";
import { ExperienceCreate } from "@/features/partner-listings/components/experience-create";

export const metadata: Metadata = { title: "Nova experiência" };

export default function NewExperiencePage() {
  return (
    <RoleGate role="experience">
      <ExperienceCreate />
    </RoleGate>
  );
}
