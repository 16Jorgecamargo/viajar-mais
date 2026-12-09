"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordSchema } from "@viajar/contracts";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Postmark } from "@/components/art/stamp";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { StateIllustration } from "@/components/ui/state-illustration";
import { isApiError } from "@/lib/api-error";
import { applyApiError } from "@/lib/form-errors";
import { useResetPasswordMutation } from "../hooks";
import { AuthCard } from "./auth-card";
import { PasswordInput } from "./password-input";

const resetFormSchema = resetPasswordSchema
  .extend({ confirmPassword: z.string().min(1, "Repita a nova senha") })
  .refine((values) => values.password === values.confirmPassword, {
    message: "As senhas não são iguais",
    path: ["confirmPassword"],
  });

type ResetFormValues = z.infer<typeof resetFormSchema>;

function InvalidLink({ description }: { description: string }) {
  return (
    <AuthCard title="Este link não funciona mais" description={description}>
      <div className="flex flex-col items-center gap-5 text-center">
        <StateIllustration art="capybara" />
        <Link href="/recuperar-senha" className={buttonVariants({ variant: "primary" })}>
          Pedir um novo link
        </Link>
      </div>
    </AuthCard>
  );
}

export function ResetPasswordForm({ tokenParam }: { tokenParam?: string | null }) {
  const token = tokenParam ?? "";
  const tokenLooksValid = resetPasswordSchema.shape.token.safeParse(token).success;
  const reset = useResetPasswordMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ResetFormValues>({ resolver: zodResolver(resetFormSchema), defaultValues: { token, password: "", confirmPassword: "" } });

  if (!tokenLooksValid) {
    return <InvalidLink description="O endereço que você abriu está incompleto. Peça um novo link de recuperação para continuar." />;
  }

  if (expired) {
    return <InvalidLink description="O link expirou ou já foi usado. Os links de recuperação valem por 30 minutos e funcionam uma única vez." />;
  }

  if (done) {
    return (
      <AuthCard title="Senha atualizada" description={done}>
        <div className="flex flex-col items-center gap-5 text-center" role="status">
          <Postmark>
            <span className="sr-only">Senha alterada</span>
          </Postmark>
          <Link href="/entrar" className={buttonVariants({ variant: "primary", size: "lg" })}>
            Entrar com a nova senha
          </Link>
        </div>
      </AuthCard>
    );
  }

  const onSubmit = handleSubmit(({ password }) => {
    setFormError(null);
    reset.mutate(
      { token, password },
      {
        onSuccess: (response) => setDone(response.message),
        onError: (error) => {
          if (isApiError(error) && error.code === "INVALID_TOKEN") {
            setExpired(true);
            return;
          }
          setFormError(applyApiError(error, setError, ["password"]));
        },
      },
    );
  });

  return (
    <AuthCard title="Crie uma nova senha" description="Escolha uma senha que você ainda não usou aqui. Depois de salvar, as outras sessões serão encerradas.">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <FormAlert message={formError} />
        <FormField label="Nova senha" error={errors.password?.message} hint="Pelo menos 8 caracteres, com letras e números." required>
          {(control) => <PasswordInput {...control} {...register("password")} autoComplete="new-password" />}
        </FormField>
        <FormField label="Repita a nova senha" error={errors.confirmPassword?.message} required>
          {(control) => <PasswordInput {...control} {...register("confirmPassword")} autoComplete="new-password" />}
        </FormField>
        <Button type="submit" size="lg" block loading={reset.isPending} loadingText="Salvando…">
          Salvar nova senha
        </Button>
      </form>
    </AuthCard>
  );
}
