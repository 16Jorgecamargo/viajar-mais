"use client";

import { Building2, LogOut, Luggage, Settings, ShieldCheck, Store, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { areaOf, type AppArea } from "@/lib/area";
import { useLogoutMutation } from "@/features/auth/hooks";
import { cn } from "@/lib/cn";
import { hardNavigate } from "@/lib/navigation";
import { isAdmin, isPartner } from "@/lib/roles";
import type { RoleCode } from "@viajar/contracts";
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

interface MenuLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

const areaShortcuts: Record<AppArea, MenuLink[]> = {
  account: [
    { href: "/conta/perfil", label: "Perfil", icon: UserRound },
    { href: "/conta/configuracoes", label: "Configurações", icon: Settings },
  ],
  partner: [
    { href: "/parceiro/perfil", label: "Perfil comercial", icon: Store },
  ],
  admin: [],
  public: [
    { href: "/conta", label: "Minhas viagens", icon: Luggage },
    { href: "/conta/perfil", label: "Perfil", icon: UserRound },
  ],
};

function otherAreas(current: AppArea, roles: readonly RoleCode[]): MenuLink[] {
  const links: MenuLink[] = [];
  if (current !== "account" && current !== "public") links.push({ href: "/conta", label: "Minhas viagens", icon: Luggage });
  if (current !== "partner" && isPartner(roles)) links.push({ href: "/parceiro", label: "Área do parceiro", icon: Building2 });
  if (current !== "admin" && isAdmin(roles)) links.push({ href: "/admin", label: "Administração", icon: ShieldCheck });
  return links;
}

export function AccountMenu({ tone = "light", compact }: AccountMenuProps) {
  const pathname = usePathname();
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
  const area = areaOf(pathname);
  const shortcuts = areaShortcuts[area];
  const switches = otherAreas(area, user.roles);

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
        {shortcuts.length > 0 ? <DropdownMenuSeparator /> : null}
        {shortcuts.map((link) => (
          <DropdownMenuItem key={link.href} asChild>
            <Link href={link.href}>
              <link.icon aria-hidden="true" />
              {link.label}
            </Link>
          </DropdownMenuItem>
        ))}
        {switches.length > 0 ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="pb-1 pt-1.5 text-[0.82rem]">Ir para</DropdownMenuLabel>
            {switches.map((link) => (
              <DropdownMenuItem key={link.href} asChild>
                <Link href={link.href}>
                  <link.icon aria-hidden="true" />
                  {link.label}
                </Link>
              </DropdownMenuItem>
            ))}
          </>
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
