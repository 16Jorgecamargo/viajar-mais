import type { InterestCategory, UserProfile } from "@viajar/contracts";

export interface CompletenessStep {
  id: string;
  label: string;
  done: boolean;
}

export interface ProfileCompleteness {
  percent: number;
  steps: CompletenessStep[];
  missing: CompletenessStep[];
}

export function profileCompleteness(profile: UserProfile, interests: InterestCategory[] | undefined): ProfileCompleteness {
  const steps: CompletenessStep[] = [
    { id: "name", label: "Nome completo", done: profile.name.trim().split(/\s+/).length > 1 },
    { id: "phone", label: "Telefone com DDD", done: Boolean(profile.phone) },
    { id: "avatar", label: "Foto de perfil", done: Boolean(profile.avatarUrl) },
    { id: "city", label: "Cidade onde mora", done: Boolean(profile.city) },
    { id: "birthDate", label: "Data de nascimento", done: Boolean(profile.birthDate) },
    { id: "bio", label: "Apresentação curta", done: Boolean(profile.bio) },
    { id: "interests", label: "Interesses de viagem", done: (interests?.length ?? 0) > 0 },
  ];
  const done = steps.filter((step) => step.done).length;
  return { percent: Math.round((done / steps.length) * 100), steps, missing: steps.filter((step) => !step.done) };
}
