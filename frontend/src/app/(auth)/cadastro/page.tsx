import type { Metadata } from "next";
import { RegisterForm } from "@/features/auth/components/register-form";
import { readParam, type SearchParams } from "../search-param";

export const metadata: Metadata = {
  title: "Criar conta",
  description: "Crie sua conta Viajar+ e reserve hospedagens e experiências no Paraná.",
};

export default async function RegisterPage({ searchParams }: { searchParams: SearchParams }) {
  return <RegisterForm nextParam={await readParam(searchParams, "next")} />;
}
