"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginInput } from "@viajar/contracts";
import { Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { isApiError } from "@/lib/api-error";
import { applyApiError } from "@/lib/form-errors";
import { navigateTo } from "@/lib/navigation";
import { homeForRoles, safeNextPath } from "@/lib/roles";
import { useLoginMutation } from "../hooks";
import { verifyEmailHref } from "../verify-email-href";
import { AuthCard } from "./auth-card";
import { DEMO_PASSWORD, DemoAccounts } from "./demo-accounts";
import { PasswordInput } from "./password-input";

export function LoginForm({ nextParam }: { nextParam?: string | null }) {
  const router = useRouter();
  const next = safeNextPath(nextParam);
  const login = useLoginMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  const [demoEmail, setDemoEmail] = useState<string | null>(null);

  const signIn = (values: LoginInput, demo: string | null) => {
    setFormError(null);
    setDemoEmail(demo);
    login.mutate(values, {
      onSuccess: (user) => navigateTo(next ?? homeForRoles(user.roles), (href) => router.replace(href)),
      onError: (error) => {
        setDemoEmail(null);
        if (isApiError(error) && error.code === "EMAIL_NOT_VERIFIED") {
          router.replace(verifyEmailHref(values.email, next, true));
          return;
        }
        setFormError(applyApiError(error, setError, ["email", "password"]));
      },
    });
  };

  const onSubmit = handleSubmit((values) => signIn(values, null));

  const signupHref = next ? `/cadastro?next=${encodeURIComponent(next)}` : "/cadastro";

  return (
    <AuthCard
      title="Que bom ver você de novo"
      description="Entre para acompanhar reservas, roteiros e favoritos."
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link href={signupHref} className="font-semibold text-terracotta-700 underline decoration-2 underline-offset-4 hover:text-terracotta-800">
            Criar conta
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
        <FormField
          label="Senha"
          error={errors.password?.message}
          required
          labelAside={
            <Link href="/recuperar-senha" className="text-[0.95rem] font-medium text-petrol-700 underline decoration-petrol-700/40 underline-offset-4 hover:decoration-petrol-700">
              Esqueci minha senha
            </Link>
          }
        >
          {(control) => <PasswordInput {...control} {...register("password")} autoComplete="current-password" />}
        </FormField>
        <Button type="submit" size="lg" block loading={login.isPending && !demoEmail} disabled={login.isPending} loadingText="Entrando…" className="mt-1">
          Entrar
        </Button>
      </form>
      <DemoAccounts
        pendingEmail={login.isPending ? demoEmail : null}
        disabled={login.isPending}
        onSelect={(email) => signIn({ email, password: DEMO_PASSWORD }, email)}
      />
    </AuthCard>
  );
}
