"use client";

import { Mail } from "lucide-react";
import { useId } from "react";
import { toast } from "sonner";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { errorMessage } from "@/lib/api-error";
import { useProfileQuery, useUpdateProfileMutation } from "../hooks";

export function MarketingSettings() {
  const switchId = useId();
  const descriptionId = useId();
  const profile = useProfileQuery();
  const update = useUpdateProfileMutation();
  if (profile.isPending) return <Skeleton className="h-20 w-full rounded-field" />;
  if (profile.isError) return <QueryError compact error={profile.error} onRetry={() => void profile.refetch()} retrying={profile.isFetching} />;
  const checked = update.isPending && update.variables?.marketingOptIn !== undefined ? update.variables.marketingOptIn : profile.data.marketingOptIn;
  const toggle = (value: boolean) =>
    update.mutate(
      { marketingOptIn: value },
      {
        onSuccess: () => toast.success(value ? "Você vai receber novidades e ofertas por e-mail." : "Pronto, não enviaremos mais ofertas por e-mail."),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  return (
    <div className="flex items-start gap-4 rounded-field border border-cream-500 bg-cream-50 px-4 py-4">
      <span className="relief-clay mt-0.5 grid size-11 max-sm:hidden shrink-0 place-items-center rounded-[0.85rem_0.85rem_0.85rem_0.3rem] text-white">
        <Mail aria-hidden="true" className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <label htmlFor={switchId} className="text-[1.04rem] font-semibold text-forest-900">
          Novidades e ofertas por e-mail
        </label>
        <p id={descriptionId} className="text-[0.96rem] text-ink-soft">
          Roteiros da estação, cupons e eventos pelo Paraná. E-mails sobre suas reservas continuam chegando de qualquer forma.
        </p>
      </div>
      <Switch id={switchId} aria-describedby={descriptionId} checked={checked} disabled={update.isPending} onCheckedChange={toggle} className="mt-1" />
    </div>
  );
}
