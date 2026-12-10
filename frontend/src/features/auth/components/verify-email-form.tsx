"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { verifyEmailSchema, type VerifyEmailInput } from "@viajar/contracts";
import { KeyRound, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { applyApiError } from "@/lib/form-errors";
import { navigateTo } from "@/lib/navigation";
import { homeForRoles, safeNextPath } from "@/lib/roles";
import { useResendVerificationMutation, useVerifyEmailMutation } from "../hooks";
import { AuthCard } from "./auth-card";

const RESEND_COOLDOWN_SECONDS = 60;

interface VerifyEmailFormProps {
  emailParam: string | null;
  nextParam: string | null;
  fromLogin: boolean;
}

export function VerifyEmailForm({ emailParam, nextParam, fromLogin }: VerifyEmailFormProps) {
  const router = useRouter();
  const next = safeNextPath(nextParam);
  const verify = useVerifyEmailMutation();
  const resend = useResendVerificationMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(fromLogin ? 0 : RESEND_COOLDOWN_SECONDS);
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    trigger,
    formState: { errors },
  } = useForm<VerifyEmailInput>({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { email: emailParam ?? "", code: "" },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    verify.mutate(values, {
      onSuccess: (user) => {
        toast.success(`E-mail confirmado. Boas-vindas, ${user.name.split(" ")[0] ?? user.name}!`);
        navigateTo(next ?? homeForRoles(user.roles), (href) => router.replace(href));
      },
      onError: (error) => setFormError(applyApiError(error, setError, ["email", "code"])),
    });
  });

  const onResend = async () => {
    if (!(await trigger("email"))) return;
    setFormError(null);
    resend.mutate(
      { email: getValues("email") },
      {
        onSuccess: (response) => {
          setNotice(response.message);
          setCooldown(RESEND_COOLDOWN_SECONDS);
        },
        onError: (error) => setFormError(applyApiError(error, setError, ["email"])),
      },
    );
  };

  const description = fromLogin
    ? "Sua conta ainda não foi confirmada. Digite o código de 6 números que enviamos por e-mail ou peça um novo."
    : "Enviamos um código de 6 números para o seu e-mail. Ele vale por 15 minutos.";

  return (
    <AuthCard
      title="Confirme seu e-mail"
      description={description}
      footer={
        <>
          Já confirmou?{" "}
          <Link href="/entrar" className="font-semibold text-terracotta-700 underline decoration-2 underline-offset-4 hover:text-terracotta-800">
            Entrar
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <FormAlert message={formError} />
        {notice ? (
          <p role="status" className="rounded-field border border-moss-600/40 bg-moss-100 px-4 py-3 text-[0.95rem] text-moss-800">
            {notice}
          </p>
        ) : null}
        <FormField label="E-mail" error={errors.email?.message} required>
          {(field) => (
            <Input {...field} {...register("email")} type="email" autoComplete="email" inputMode="email" placeholder="voce@email.com" leading={<Mail aria-hidden="true" />} />
          )}
        </FormField>
        <FormField label="Código de confirmação" error={errors.code?.message} hint="Confira também a caixa de spam." required>
          {(field) => (
            <Input
              {...field}
              {...register("code")}
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              className="font-mono text-lg tracking-[0.4em]"
              leading={<KeyRound aria-hidden="true" />}
            />
          )}
        </FormField>
        <Button type="submit" size="lg" block loading={verify.isPending} loadingText="Confirmando…">
          Confirmar e entrar
        </Button>
        <Button type="button" variant="ghost" onClick={onResend} disabled={cooldown > 0 || resend.isPending} loading={resend.isPending} loadingText="Enviando…">
          {cooldown > 0 ? `Pedir novo código em ${cooldown} s` : "Enviar novo código"}
        </Button>
      </form>
    </AuthCard>
  );
}
