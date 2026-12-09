"use client";

import { Backpack, BedDouble, Hourglass, Loader2, Mountain, ShieldCheck, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export const DEMO_PASSWORD = "Viajar@2026";

interface DemoAccount {
  email: string;
  role: string;
  name: string;
  icon: LucideIcon;
  tone: string;
}

const demoAccounts: DemoAccount[] = [
  { email: "turista@viajar.local", role: "Turista", name: "Marina Souza", icon: Backpack, tone: "bg-terracotta-600 text-white" },
  { email: "hospedagem@viajar.local", role: "Hospedagem", name: "Carlos Mendes", icon: BedDouble, tone: "bg-moss-600 text-white" },
  { email: "experiencias@viajar.local", role: "Experiências", name: "Júlia Ferreira", icon: Mountain, tone: "bg-petrol-700 text-white" },
  { email: "admin@viajar.local", role: "Administração", name: "Equipe Viajar+", icon: ShieldCheck, tone: "bg-forest-900 text-cream-100" },
  { email: "parceiro.pendente@viajar.local", role: "Parceiro em análise", name: "Rafael Lima", icon: Hourglass, tone: "bg-orange-500 text-forest-900" },
];

interface DemoAccountsProps {
  pendingEmail: string | null;
  disabled: boolean;
  onSelect: (email: string) => void;
}

export function DemoAccounts({ pendingEmail, disabled, onSelect }: DemoAccountsProps) {
  return (
    <section aria-labelledby="demo-accounts-title" className="mt-7 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="h-px flex-1 bg-cream-500" />
        <h2 id="demo-accounts-title" className="text-center text-[0.95rem] font-semibold text-ink-soft">
          Entrar com uma conta de demonstração
        </h2>
        <span aria-hidden="true" className="h-px flex-1 bg-cream-500" />
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {demoAccounts.map((account) => {
          const Icon = account.icon;
          const pending = pendingEmail === account.email;
          return (
            <li key={account.email} className={cn(account.email === "parceiro.pendente@viajar.local" && "sm:col-span-2")}>
              <button
                type="button"
                disabled={disabled}
                aria-busy={pending || undefined}
                aria-label={`Entrar como ${account.role}: ${account.name}`}
                onClick={() => onSelect(account.email)}
                className="paper-light group flex w-full items-center gap-3 rounded-field border border-cream-500 px-3 py-2.5 text-left shadow-[var(--shadow-bevel-paper)] transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-[var(--shadow-bevel-paper),0_6px_12px_rgb(48_30_8/0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", account.tone)}>
                  {pending ? <Loader2 aria-hidden="true" className="size-[1.1rem] animate-spin" /> : <Icon aria-hidden="true" className="size-[1.1rem]" />}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold leading-tight text-forest-900">{account.role}</span>
                  <span className="block truncate text-[0.88rem] text-ink-muted">{account.name}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-center text-[0.85rem] text-ink-muted">Dados fictícios. Todas as contas usam a senha {DEMO_PASSWORD}.</p>
    </section>
  );
}
