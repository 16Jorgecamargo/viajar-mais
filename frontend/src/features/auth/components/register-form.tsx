"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema } from "@viajar/contracts";
import { Mail, Phone, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError, FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { applyApiError } from "@/lib/form-errors";
import { navigateTo } from "@/lib/navigation";
import { formatPhoneBR } from "@/lib/phone";
import { homeForRoles, safeNextPath } from "@/lib/roles";
import { useRegisterMutation } from "../hooks";
import { verifyEmailHref } from "../verify-email-href";
import { AuthCard } from "./auth-card";
import { PasswordInput } from "./password-input";

const fields = ["name", "email", "phone", "password", "acceptTerms", "marketingOptIn"] as const;

export function RegisterForm({ nextParam }: { nextParam?: string | null }) {
  const router = useRouter();
  const next = safeNextPath(nextParam);
  const registerUser = useRegisterMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", phone: "", password: "", marketingOptIn: false },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    registerUser.mutate(values, {
      onSuccess: (result) => {
        if (!result.user) {
          router.replace(verifyEmailHref(result.email, next));
          return;
        }
        const user = result.user;
        toast.success(`Boas-vindas, ${user.name.split(" ")[0] ?? user.name}! Sua conta está pronta.`);
        navigateTo(next ?? homeForRoles(user.roles), (href) => router.replace(href));
      },
      onError: (error) => setFormError(applyApiError(error, setError, fields)),
    });
  });

  const loginHref = next ? `/entrar?next=${encodeURIComponent(next)}` : "/entrar";

  return (
    <AuthCard
      title="Crie sua conta"
      description="Reserve hospedagens e experiências e monte roteiros pelo Paraná."
      footer={
        <>
          Já tem conta?{" "}
          <Link href={loginHref} className="font-semibold text-terracotta-700 underline decoration-2 underline-offset-4 hover:text-terracotta-800">
            Entrar
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <FormAlert message={formError} />
        <FormField label="Nome completo" error={errors.name?.message} required>
          {(field) => <Input {...field} {...register("name")} autoComplete="name" placeholder="Como devemos chamar você" leading={<UserRound aria-hidden="true" />} />}
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="E-mail" error={errors.email?.message} required>
            {(field) => (
              <Input {...field} {...register("email")} type="email" autoComplete="email" inputMode="email" placeholder="voce@email.com" leading={<Mail aria-hidden="true" />} />
            )}
          </FormField>
          <FormField label="Celular" error={errors.phone?.message} required>
            {(field) => (
              <Controller
                control={control}
                name="phone"
                render={({ field: phone }) => (
                  <Input
                    {...field}
                    ref={phone.ref}
                    name={phone.name}
                    value={phone.value}
                    onBlur={phone.onBlur}
                    onChange={(event) => phone.onChange(formatPhoneBR(event.target.value))}
                    type="tel"
                    autoComplete="tel-national"
                    inputMode="tel"
                    placeholder="(41) 99999-9999"
                    leading={<Phone aria-hidden="true" />}
                  />
                )}
              />
            )}
          </FormField>
        </div>
        <FormField label="Senha" error={errors.password?.message} hint="Pelo menos 8 caracteres, com letras e números." required>
          {(field) => <PasswordInput {...field} {...register("password")} autoComplete="new-password" />}
        </FormField>

        <div className="flex flex-col gap-4 rounded-field border border-dashed border-cream-500 bg-cream-100/70 p-4">
          <Controller
            control={control}
            name="acceptTerms"
            render={({ field }) => (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="accept-terms"
                    ref={field.ref}
                    checked={field.value === true}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                    onBlur={field.onBlur}
                    aria-invalid={errors.acceptTerms ? true : undefined}
                    aria-describedby={errors.acceptTerms ? "accept-terms-error" : undefined}
                    className="mt-0.5"
                  />
                  <Label htmlFor="accept-terms" className="font-normal leading-snug text-ink">
                    Li e aceito os{" "}
                    <Link href="/termos" target="_blank" className="font-semibold text-forest-900 underline underline-offset-2">
                      termos de uso
                    </Link>{" "}
                    e a{" "}
                    <Link href="/privacidade" target="_blank" className="font-semibold text-forest-900 underline underline-offset-2">
                      política de privacidade
                    </Link>{" "}
                    da Viajar+, incluindo o uso dos meus dados para reservas.
                  </Label>
                </div>
                <FieldError id="accept-terms-error" message={errors.acceptTerms?.message} className="pl-9" />
              </div>
            )}
          />
          <Controller
            control={control}
            name="marketingOptIn"
            render={({ field }) => (
              <div className="flex items-start justify-between gap-4">
                <Label htmlFor="marketing-opt-in" className="font-normal leading-snug text-ink">
                  Quero receber novidades, roteiros sazonais e promoções por e-mail.
                </Label>
                <Switch id="marketing-opt-in" ref={field.ref} checked={field.value === true} onCheckedChange={field.onChange} onBlur={field.onBlur} />
              </div>
            )}
          />
        </div>

        <Button type="submit" size="lg" block loading={registerUser.isPending} loadingText="Criando sua conta…">
          Criar conta
        </Button>
      </form>
    </AuthCard>
  );
}
