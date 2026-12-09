"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { changePasswordSchema, type ChangePasswordInput } from "@viajar/contracts";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { PasswordInput } from "@/features/auth/components/password-input";
import { useChangePasswordMutation } from "@/features/auth/hooks";
import { applyApiError } from "@/lib/form-errors";

export function ChangePasswordForm() {
  const change = useChangePasswordMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema), defaultValues: { currentPassword: "", newPassword: "" } });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    change.mutate(values, {
      onSuccess: (response) => {
        reset();
        toast.success(response.message);
      },
      onError: (error) => setFormError(applyApiError(error, setError, ["currentPassword", "newPassword"])),
    });
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Alterar senha">
      <FormAlert message={formError} />
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Senha atual" error={errors.currentPassword?.message} required>
          {(control) => <PasswordInput {...control} {...register("currentPassword")} autoComplete="current-password" />}
        </FormField>
        <FormField label="Nova senha" error={errors.newPassword?.message} hint="Mínimo de 8 caracteres, com letras e números." required>
          {(control) => <PasswordInput {...control} {...register("newPassword")} autoComplete="new-password" />}
        </FormField>
      </div>
      <div className="flex flex-col gap-3 border-t border-dashed border-cream-500 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[0.95rem] text-ink-muted">Ao trocar a senha, as outras sessões abertas são encerradas.</p>
        <Button type="submit" loading={change.isPending} loadingText="Alterando…">
          Alterar senha
        </Button>
      </div>
    </form>
  );
}
