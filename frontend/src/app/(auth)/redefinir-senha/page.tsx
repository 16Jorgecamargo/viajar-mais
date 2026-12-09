import type { Metadata } from "next";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { readParam, type SearchParams } from "../search-param";

export const metadata: Metadata = {
  title: "Nova senha",
  description: "Crie uma nova senha para sua conta Viajar+.",
  robots: { index: false },
};

export default async function ResetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  return <ResetPasswordForm tokenParam={await readParam(searchParams, "token")} />;
}
