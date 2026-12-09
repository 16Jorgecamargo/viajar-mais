"use client";

import { ArrowLeft, Menu } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { layoutSpring } from "@/lib/motion";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { UnreadBadge } from "@/features/notifications/components/unread-badge";
import { useNotificationsStore } from "@/stores/notifications";
import { useSessionStore } from "@/stores/session";
import { AccountMenu } from "./account-menu";
import { Brand } from "./brand";
import { isMenuPage, isNavItemActive, visibleSections, type NavSection } from "./nav-config";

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
    sidebar: "text-cream-200",
    dark: true,
    sectionLabel: "text-moss-200/80",
    item: "text-cream-200/90 hover:bg-cream-200/10 hover:text-cream-100",
    itemActive: "text-forest-900",
    indicator: "paper-light shadow-[var(--shadow-bevel-paper),0_2px_4px_rgb(0_0_0/0.25)]",
    main: "",
    topbar: "paper",
  },
  admin: {
    sidebar: "text-cream-200",
    dark: true,
    sectionLabel: "text-cream-200/65",
    item: "text-cream-200/90 hover:bg-cream-200/10 hover:text-cream-100",
    itemActive: "text-forest-900",
    indicator: "paper-light shadow-[var(--shadow-bevel-paper),0_2px_4px_rgb(0_0_0/0.25)]",
    main: "",
    topbar: "relief-deep text-cream-200",
  },
};

interface DashboardShellProps {
  area: DashboardArea;
  areaLabel: string;
  sections: NavSection[];
  children: ReactNode;
}

interface IndicatorBox {
  top: number;
  height: number;
}

function NavList({ area, sections, onNavigate }: { area: DashboardArea; sections: NavSection[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const roles = useSessionStore((state) => state.user?.roles);
  const unreadCount = useNotificationsStore((state) => state.unreadCount);
  const theme = themes[area];
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<IndicatorBox | null>(null);
  const [placed, setPlaced] = useState(false);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const active = list.querySelector<HTMLElement>('a[aria-current="page"]');
      if (!active) {
        setIndicator(null);
        return;
      }
      const listBox = list.getBoundingClientRect();
      const itemBox = active.getBoundingClientRect();
      setIndicator({ top: itemBox.top - listBox.top, height: itemBox.height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [pathname, roles]);

  useEffect(() => {
    if (!indicator || placed) return;
    const frame = requestAnimationFrame(() => setPlaced(true));
    return () => cancelAnimationFrame(frame);
  }, [indicator, placed]);

  const animateIndicator = placed && !reduceMotion;

  return (
    <div ref={listRef} className="relative flex flex-col gap-5">
      {indicator ? (
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ y: indicator.top, height: indicator.height }}
          transition={animateIndicator ? layoutSpring : { duration: 0 }}
          className={cn("pointer-events-none absolute inset-x-0 top-0 rounded-pill", theme.indicator)}
        />
      ) : null}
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

function SidebarBody({ area, areaLabel, sections, onNavigate }: Omit<DashboardShellProps, "children"> & { onNavigate?: () => void }) {
  const theme = themes[area];
  return (
    <div className="relative z-10 flex h-full flex-col gap-6 px-3 pb-4 pt-6">
      <div className="flex flex-col gap-1 px-3">
        <Brand tone={theme.dark ? "dark" : "light"} />
        <p className={cn("pl-[4.35rem] text-[0.9rem] font-medium", theme.dark ? "text-cream-200/75" : "text-ink-muted")}>{areaLabel}</p>
      </div>
      <nav aria-label={areaLabel} className={cn("mr-6 flex-1 overflow-y-auto pr-1", theme.dark ? "scrollbar-on-dark" : "scrollbar-thin")}>
        <NavList area={area} sections={sections} onNavigate={onNavigate} />
      </nav>
      <div className="flex flex-col gap-2">
        <a
          href="/"
          className={cn(
            "mr-6 inline-flex h-10 items-center gap-2 rounded-pill px-4 text-[0.95rem] font-medium transition-colors",
            theme.dark ? "text-cream-200/85 hover:bg-cream-200/10" : "text-ink-soft hover:bg-forest-900/6",
          )}
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Voltar ao site
        </a>
      </div>
    </div>
  );
}

interface SidebarArt {
  surface: string;
  ornament: string;
  ornamentClass: string;
  sheet: string;
}

const sidebarArt: Record<DashboardArea, SidebarArt> = {
  account: {
    surface: "/assets/images/sidebar.webp",
    ornament: "/assets/images/foliage-left.webp",
    ornamentClass: "-bottom-6 -left-8 w-52 opacity-90",
    sheet: "bg-[#06281f]",
  },
  partner: {
    surface: "/assets/images/sidebar-partner.webp",
    ornament: "/assets/images/journey/flowers-orange.webp",
    ornamentClass: "-bottom-16 -left-12 w-48 opacity-90",
    sheet: "bg-[#1a2a07]",
  },
  admin: {
    surface: "/assets/images/sidebar-admin.webp",
    ornament: "/assets/images/hydrangea.webp",
    ornamentClass: "-bottom-14 -left-14 w-40 opacity-85",
    sheet: "bg-[#04222b]",
  },
};

function SidebarArtLayer({ area }: { area: DashboardArea }) {
  const art = sidebarArt[area];
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[length:100%_100%] bg-no-repeat drop-shadow-[4px_0_6px_rgb(30_22_6/0.4)]"
        style={{ backgroundImage: `url('${art.surface}')` }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-2 left-0 h-48 w-full overflow-hidden">
        <img src={art.ornament} alt="" className={cn("absolute", art.ornamentClass)} />
      </div>
    </>
  );
}

const areaHome: Record<DashboardArea, string> = { account: "/conta", partner: "/parceiro", admin: "/admin" };

const lastPageKey = (area: DashboardArea) => `viajar:last-page:${area}`;

function BackButton({ area }: { area: DashboardArea }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        let target = areaHome[area];
        try {
          target = window.sessionStorage.getItem(lastPageKey(area)) ?? target;
        } catch {
          target = areaHome[area];
        }
        router.push(target);
      }}
      className="inline-flex h-10 items-center gap-2 rounded-pill pl-2 pr-4 text-[0.98rem] font-semibold text-forest-900 transition-colors hover:bg-forest-900/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-600"
    >
      <ArrowLeft aria-hidden="true" className="size-[1.15rem]" />
      Voltar
    </button>
  );
}

export function DashboardShell({ area, areaLabel, sections, children }: DashboardShellProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const menuPage = isMenuPage(pathname);

  useEffect(() => {
    if (menuPage) return;
    try {
      window.sessionStorage.setItem(lastPageKey(area), `${pathname}${window.location.search}`);
    } catch {
      return;
    }
  }, [area, menuPage, pathname]);
  const theme = themes[area];
  return (
    <div className={cn("min-h-dvh lg:pl-72", theme.main)}>
      <a href="#conteudo" className="sr-only z-50 rounded-pill bg-forest-900 px-4 py-2 text-cream-200 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Ir para o conteúdo
      </a>
      <aside
        data-surface={theme.dark ? "dark" : undefined}
        className={cn("fixed inset-y-0 left-0 z-20 hidden w-72 overflow-hidden pr-3 lg:block", theme.sidebar)}
      >
        <SidebarArtLayer area={area} />
        <SidebarBody area={area} areaLabel={areaLabel} sections={sections} />
      </aside>
      <div className="flex min-w-0 flex-col">
        <div data-surface={area === "admin" ? "dark" : undefined} className={cn("sticky top-0 z-30 flex h-16 items-center gap-3 px-4 shadow-[0_2px_6px_rgb(48_30_8/0.12)] lg:hidden", theme.topbar)}>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <IconButton label="Abrir menu" variant={area === "admin" ? "onDark" : "paper"}>
                <Menu aria-hidden="true" />
              </IconButton>
            </SheetTrigger>
            <SheetContent side="left" tone="forest" className={cn("overflow-hidden", sidebarArt[area].sheet)}>
              <SheetTitle className="sr-only">{areaLabel}</SheetTitle>
              <SheetDescription className="sr-only">Navegação da área</SheetDescription>
              <SidebarBody area={area} areaLabel={areaLabel} sections={sections} onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <Brand tone={area === "admin" ? "dark" : "light"} />
          <div className="ml-auto flex items-center gap-1">
            <NotificationBell tone={area === "admin" ? "dark" : "light"} />
            <AccountMenu tone={area === "admin" ? "dark" : "light"} compact />
          </div>
        </div>
        <div className={cn("mx-auto w-full max-w-6xl items-center gap-1 px-4 pt-5 sm:px-8", menuPage ? "flex" : "hidden lg:flex")}>
          {menuPage ? <BackButton area={area} /> : null}
          <div className="ml-auto hidden items-center gap-1 lg:flex">
            <NotificationBell />
            <AccountMenu />
          </div>
        </div>
        <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8 lg:pt-4">
          {children}
        </main>
      </div>
    </div>
  );
}
