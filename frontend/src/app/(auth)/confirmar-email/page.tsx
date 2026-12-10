import type { Metadata } from "next";
import { VerifyEmailForm } from "@/features/auth/components/verify-email-form";
import { readParam, type SearchParams } from "../search-param";

export const metadata: Metadata = {
  title: "Confirmar e-mail",
  description: "Digite o código enviado por e-mail para ativar sua conta Viajar+.",
};

export default async function VerifyEmailPage({ searchParams }: { searchParams: SearchParams }) {
  const [email, next, origin] = await Promise.all([
    readParam(searchParams, "email"),
    readParam(searchParams, "next"),
    readParam(searchParams, "origem"),
  ]);
  return <VerifyEmailForm emailParam={email} nextParam={next} fromLogin={origin === "entrar"} />;
}
