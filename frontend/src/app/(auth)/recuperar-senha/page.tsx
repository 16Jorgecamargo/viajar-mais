import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Recuperar senha",
  description: "Receba um link para criar uma nova senha.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
