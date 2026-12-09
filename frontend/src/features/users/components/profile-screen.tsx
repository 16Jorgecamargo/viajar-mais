"use client";

import { Panel } from "@/components/ui/panel";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { CompletenessChecklist, CompletenessMeter } from "@/features/account/components/profile-completeness-section";
import { useInterestsQuery, useProfileQuery } from "../hooks";
import { profileCompleteness } from "../profile-completeness";
import { AvatarUploader } from "./avatar-uploader";
import { InterestsPanel } from "./interests-panel";
import { ProfileForm } from "./profile-form";

function ProfileSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-[20rem_1fr]" aria-hidden="true">
      <div className="flex flex-col items-center gap-4 rounded-sheet border border-cream-500/70 bg-cream-50 p-6">
        <Skeleton className="size-36 rounded-full" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-4 h-3 w-full rounded-full" />
        <SkeletonText lines={4} className="w-full" />
      </div>
      <div className="flex flex-col gap-5 rounded-sheet border border-cream-500/70 bg-cream-50 p-6">
        <Skeleton className="h-6 w-48" />
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-full rounded-field" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfileScreen() {
  const profile = useProfileQuery();
  const interests = useInterestsQuery();
  if (profile.isPending) return <ProfileSkeleton />;
  if (profile.isError) return <QueryError error={profile.error} onRetry={() => void profile.refetch()} retrying={profile.isFetching} />;
  const completeness = profileCompleteness(profile.data, interests.data);
  return (
    <div className="flex flex-col gap-5">
      <div className="grid items-start gap-5 lg:grid-cols-[20rem_1fr]">
        <Panel id="profile-photo" title="Foto e progresso" className="lg:sticky lg:top-6">
          <div className="flex flex-col gap-6">
            <AvatarUploader name={profile.data.name} avatarUrl={profile.data.avatarUrl} />
            <div className="flex flex-col gap-4 border-t border-dashed border-cream-500 pt-5">
              <CompletenessMeter completeness={completeness} />
              <CompletenessChecklist completeness={completeness} />
            </div>
          </div>
        </Panel>
        <Panel id="profile-data" title="Dados pessoais" description="Usados nas reservas e para os parceiros entrarem em contato.">
          <ProfileForm profile={profile.data} />
        </Panel>
      </div>
      <Panel id="profile-interests" title="Interesses de viagem" description="Escolha o que combina com você para receber recomendações melhores.">
        <InterestsPanel />
      </Panel>
    </div>
  );
}
