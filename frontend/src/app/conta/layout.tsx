import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountShell } from "@/components/shell/account-shell";

export const metadata: Metadata = { title: { default: "Minha conta", template: "%s | Minha conta | Viajar+" }, robots: { index: false } };

export default function AccountLayout({ children }: { children: ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
