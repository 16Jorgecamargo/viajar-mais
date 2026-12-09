"use client";

import { ArrowLeft, LogOut, Menu } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/icon-button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useLogoutMutation } from "@/features/auth/hooks";
import { cn } from "@/lib/cn";
import { hardNavigate } from "@/lib/navigation";
import { layoutSpring } from "@/lib/motion";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { UnreadBadge } from "@/features/notifications/components/unread-badge";
import { useNotificationsStore } from "@/stores/notifications";
import { useSessionStore } from "@/stores/session";
import { AccountMenu } from "./account-menu";
import { Brand } from "./brand";
import { isNavItemActive, visibleSections, type NavSection } from "./nav-config";

export type DashboardArea = "account" | "partner" | "admin";

interface AreaTheme {
  sidebar: string;
  dark: boolean;
  sectionLabel: string;
  item: string;
  itemActive: string;
  indicator: string;
  main: string;
  topbar: string;
}

const themes: Record<DashboardArea, AreaTheme> = {
  account: {
    sidebar: "text-cream-200",
    dark: true,
    sectionLabel: "text-moss-200/80",
    item: "text-cream-200/90 hover:bg-cream-200/10 hover:text-cream-100",
    itemActive: "text-forest-900",
    indicator: "paper-light shadow-[var(--shadow-bevel-paper),0_2px_4px_rgb(0_0_0/0.25)]",
    main: "",
    topbar: "paper",
  },
  partner: {
    sidebar: "paper-light border-r border-cream-500 text-ink",
    dark: false,
    sectionLabel: "text-ink-muted",
    item: "text-ink-soft hover:bg-moss-100 hover:text-moss-800",
    itemActive: "text-white",
    indicator: "relief-moss shadow-[var(--shadow-bevel-moss),0_2px_4px_rgb(30_50_6/0.3)]",
    main: "bg-cream-100/60",
    topbar: "paper-light border-b border-cream-500",
  },
  admin: {
    sidebar: "relief-deep text-cream-200",
    dark: true,
    sectionLabel: "text-cream-200/60",
    item: "text-cream-200/85 hover:bg-cream-200/8 hover:text-cream-100",
    itemActive: "text-cream-100",
    indicator: "bg-forest-700 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]",
    main: "bg-cream-100/70",
    topbar: "relief-deep text-cream-200",
  },
};

interface DashboardShellProps {
  area: DashboardArea;
  areaLabel: string;
  sections: NavSection[];
  children: ReactNode;
}

function NavList({ area, sections, onNavigate, layoutKey }: { area: DashboardArea; sections: NavSection[]; onNavigate?: () => void; layoutKey: string }) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const roles = useSessionStore((state) => state.user?.roles);
  const unreadCount = useNotificationsStore((state) => state.unreadCount);
  const theme = themes[area];
  return (
    <div className="flex flex-col gap-5">
      {visibleSections(sections, roles).map((section) => (
        <div key={section.id} className="flex flex-col gap-1">
          {section.label ? <p className={cn("px-4 pb-1 text-[0.85rem] font-semibold", theme.sectionLabel)}>{section.label}</p> : null}
          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => {
              const active = isNavItemActive(item, pathname);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn("relative flex h-11 items-center gap-3 rounded-pill px-4 text-[1.02rem] font-medium transition-colors", active ? theme.itemActive : theme.item)}
                  >
                    {active ? (
                      <motion.span
                        layoutId={`${layoutKey}-active`}
                        transition={reduceMotion ? { duration: 0 } : layoutSpring}
                        aria-hidden="true"
                        className={cn("absolute inset-0 rounded-pill", theme.indicator)}
                      />
                    ) : null}
                    <Icon aria-hidden="true" className="relative size-[1.15rem] shrink-0" />
                    <span className="relative">{item.label}</span>
                    {item.badge === "unreadNotifications" ? <UnreadBadge count={unreadCount} className="relative ml-auto" /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function SidebarUser({ dark }: { dark: boolean }) {
  const user = useSessionStore((state) => state.user);
  const status = useSessionStore((state) => state.status);
  const logout = useLogoutMutation();
  if (status === "idle" || status === "loading") {
    return <Skeleton className={cn("h-14 w-full rounded-field", dark && "bg-cream-200/15")} />;
  }
  if (!user) return null;
  return (
    <div className={cn("flex items-center gap-3 rounded-field p-2.5", dark ? "bg-forest-950/35" : "bg-cream-300/60")}>
      <Avatar name={user.name} src={user.avatarUrl} size="md" />
      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-semibold", dark ? "text-cream-100" : "text-forest-900")}>{user.name}</p>
        <p className={cn("truncate text-[0.88rem]", dark ? "text-cream-200/75" : "text-ink-muted")}>{user.email}</p>
      </div>
      <IconButton
        label="Sair"
        size="sm"
        variant={dark ? "onDark" : "ghost"}
        loading={logout.isPending}
        onClick={() => logout.mutate(undefined, { onSettled: () => hardNavigate("/") })}
      >
        <LogOut aria-hidden="true" />
      </IconButton>
    </div>
  );
}

function SidebarBody({ area, areaLabel, sections, onNavigate, layoutKey }: Omit<DashboardShellProps, "children"> & { onNavigate?: () => void; layoutKey: string }) {
  const theme = themes[area];
  return (
    <div className="relative z-10 flex h-full flex-col gap-6 px-3 pb-4 pt-6">
      <div className="flex flex-col gap-1 px-3">
        <div className="flex items-center justify-between gap-2">
          <Brand tone={theme.dark ? "dark" : "light"} />
          {area === "account" ? null : <NotificationBell tone={theme.dark ? "dark" : "light"} className="-mr-2" />}
        </div>
        <p className={cn("pl-[4.35rem] text-[0.9rem] font-medium", theme.dark ? "text-cream-200/75" : "text-ink-muted")}>{areaLabel}</p>
      </div>
      <nav aria-label={areaLabel} className="flex-1 overflow-y-auto scrollbar-thin">
        <NavList area={area} sections={sections} onNavigate={onNavigate} layoutKey={layoutKey} />
      </nav>
      <div className="flex flex-col gap-2">
        <a
          href="/"
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-pill px-4 text-[0.95rem] font-medium transition-colors",
            theme.dark ? "text-cream-200/85 hover:bg-cream-200/10" : "text-ink-soft hover:bg-forest-900/6",
          )}
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Voltar ao site
        </a>
        <SidebarUser dark={theme.dark} />
      </div>
    </div>
  );
}

function AccountSidebarArt() {
  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 bg-[url('/assets/images/sidebar.webp')] bg-[length:100%_100%] bg-no-repeat drop-shadow-[4px_0_6px_rgb(30_22_6/0.4)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-2 left-0 h-48 w-full overflow-hidden">
        <img src="/assets/images/foliage-left.webp" alt="" className="absolute -bottom-6 -left-8 w-52 opacity-90" />
      </div>
    </>
  );
}

export function DashboardShell({ area, areaLabel, sections, children }: DashboardShellProps) {
  const [open, setOpen] = useState(false);
  const theme = themes[area];
  return (
    <div className={cn("min-h-dvh lg:grid lg:grid-cols-[18rem_1fr]", theme.main)}>
      <a href="#conteudo" className="sr-only z-50 rounded-pill bg-forest-900 px-4 py-2 text-cream-200 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Ir para o conteúdo
      </a>
      <aside
        data-surface={theme.dark ? "dark" : undefined}
        className={cn("sticky top-0 hidden h-dvh overflow-hidden lg:block", theme.sidebar, area === "account" && "pr-3")}
      >
        {area === "account" ? <AccountSidebarArt /> : null}
        <SidebarBody area={area} areaLabel={areaLabel} sections={sections} layoutKey={`${area}-desktop`} />
      </aside>
      <div className="flex min-w-0 flex-col">
        <div data-surface={area === "admin" ? "dark" : undefined} className={cn("sticky top-0 z-30 flex h-16 items-center gap-3 px-4 shadow-[0_2px_6px_rgb(48_30_8/0.12)] lg:hidden", theme.topbar)}>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <IconButton label="Abrir menu" variant={area === "admin" ? "onDark" : "paper"}>
                <Menu aria-hidden="true" />
              </IconButton>
            </SheetTrigger>
            <SheetContent side="left" tone={theme.dark ? "forest" : "paper"} className={cn("overflow-hidden", area === "admin" && "relief-deep")}>
              <SheetTitle className="sr-only">{areaLabel}</SheetTitle>
              <SheetDescription className="sr-only">Navegação da área</SheetDescription>
              <SidebarBody area={area} areaLabel={areaLabel} sections={sections} onNavigate={() => setOpen(false)} layoutKey={`${area}-mobile`} />
            </SheetContent>
          </Sheet>
          <Brand tone={area === "admin" ? "dark" : "light"} />
          <div className="ml-auto flex items-center gap-1">
            <NotificationBell tone={area === "admin" ? "dark" : "light"} />
            <AccountMenu tone={area === "admin" ? "dark" : "light"} compact />
          </div>
        </div>
        <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
