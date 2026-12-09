"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@viajar/contracts";
import { Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Postmark } from "@/components/art/stamp";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { applyApiError } from "@/lib/form-errors";
import { useForgotPasswordMutation } from "../hooks";
import { AuthCard } from "./auth-card";

export function ForgotPasswordForm() {
  const forgot = useForgotPasswordMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<{ email: string; message: string } | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    forgot.mutate(values, {
      onSuccess: (response) => setSentTo({ email: values.email, message: response.message }),
      onError: (error) => setFormError(applyApiError(error, setError, ["email"])),
    });
  });

  if (sentTo) {
    return (
      <AuthCard title="Confira sua caixa de entrada" description={sentTo.message}>
        <div className="flex flex-col items-center gap-5 text-center" role="status">
          <Postmark>
            <span className="sr-only">Pedido enviado</span>
          </Postmark>
          <p className="text-[1.02rem] text-ink-soft">
            Enviamos as instruções para <strong className="font-semibold text-forest-900">{sentTo.email}</strong>, se ele estiver cadastrado. O link vale por 30 minutos.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/entrar" className={buttonVariants({ variant: "primary" })}>
              Voltar para entrar
            </Link>
            <Button variant="ghost" onClick={() => setSentTo(null)}>
              Usar outro e-mail
            </Button>
          </div>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Recuperar senha"
      description="Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha."
      footer={
        <>
          Lembrou a senha?{" "}
          <Link href="/entrar" className="font-semibold text-terracotta-700 underline decoration-2 underline-offset-4 hover:text-terracotta-800">
            Entrar
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <FormAlert message={formError} />
        <FormField label="E-mail" error={errors.email?.message} required>
          {(control) => (
            <Input {...control} {...register("email")} type="email" autoComplete="email" inputMode="email" placeholder="voce@email.com" leading={<Mail aria-hidden="true" />} />
          )}
        </FormField>
        <Button type="submit" size="lg" block loading={forgot.isPending} loadingText="Enviando…">
          Enviar link de recuperação
        </Button>
      </form>
    </AuthCard>
  );
}
