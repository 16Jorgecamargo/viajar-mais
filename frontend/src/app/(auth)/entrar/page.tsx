import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/components/login-form";
import { readParam, type SearchParams } from "../search-param";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entre na sua conta Viajar+ para acompanhar reservas e roteiros.",
};

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return <LoginForm nextParam={await readParam(searchParams, "next")} />;
}
