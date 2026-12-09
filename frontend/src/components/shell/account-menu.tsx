"use client";

import { Building2, LayoutDashboard, LogOut, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useLogoutMutation } from "@/features/auth/hooks";
import { cn } from "@/lib/cn";
import { hardNavigate } from "@/lib/navigation";
import { isAdmin, isPartner } from "@/lib/roles";
import { useSessionStore } from "@/stores/session";
import { Avatar } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

interface AccountMenuProps {
  tone?: "light" | "dark";
  compact?: boolean;
}

export function AccountMenu({ tone = "light", compact }: AccountMenuProps) {
  const user = useSessionStore((state) => state.user);
  const status = useSessionStore((state) => state.status);
  const logout = useLogoutMutation();

  if (status === "idle" || status === "loading") {
    return <Skeleton className="h-10 w-28 rounded-pill" />;
  }

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        {compact ? null : (
          <Link href="/cadastro" className={cn(buttonVariants({ variant: tone === "dark" ? "onDark" : "ghost", size: "sm" }), "max-md:hidden")}>
            Criar conta
          </Link>
        )}
        <Link href="/entrar" className={buttonVariants({ variant: "primary", size: "sm" })}>
          Entrar
        </Link>
      </div>
    );
  }

  const firstName = user.name.split(" ")[0] ?? user.name;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex h-11 items-center gap-2 rounded-pill py-1 pl-1 pr-3 transition-colors",
          tone === "dark" ? "text-cream-200 hover:bg-cream-200/10" : "text-forest-900 hover:bg-forest-900/8",
        )}
        aria-label={`Menu da conta de ${user.name}`}
      >
        <Avatar name={user.name} src={user.avatarUrl} size="sm" />
        <span className={cn("max-w-[9rem] truncate font-medium max-sm:sr-only", compact && "sr-only")}>{firstName}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel className="flex flex-col gap-0.5 pb-2">
          <span className="truncate text-base text-forest-900">{user.name}</span>
          <span className="truncate font-normal">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/conta">
            <LayoutDashboard aria-hidden="true" />
            Minha conta
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/conta/perfil">
            <UserRound aria-hidden="true" />
            Perfil
          </Link>
        </DropdownMenuItem>
        {isPartner(user.roles) ? (
          <DropdownMenuItem asChild>
            <Link href="/parceiro">
              <Building2 aria-hidden="true" />
              Área do parceiro
            </Link>
          </DropdownMenuItem>
        ) : null}
        {isAdmin(user.roles) ? (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <ShieldCheck aria-hidden="true" />
              Administração
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          tone="danger"
          disabled={logout.isPending}
          onSelect={(event) => {
            event.preventDefault();
            logout.mutate(undefined, { onSettled: () => hardNavigate("/") });
          }}
        >
          <LogOut aria-hidden="true" />
          {logout.isPending ? "Saindo…" : "Sair"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
