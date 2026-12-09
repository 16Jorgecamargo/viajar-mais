"use client";

import { Menu } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PaperWave } from "@/components/art/paper-wave";
import { IconButton } from "@/components/ui/icon-button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { layoutSpring } from "@/lib/motion";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { AccountMenu } from "./account-menu";
import { Brand } from "./brand";
import { isNavItemActive, partnerInviteItem, publicNav } from "./nav-config";

function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = [...publicNav, partnerInviteItem];
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <IconButton label="Abrir menu" variant="onDark" className="-ml-2 lg:hidden">
          <Menu aria-hidden="true" />
        </IconButton>
      </SheetTrigger>
      <SheetContent side="left" tone="forest" className="overflow-hidden">
        <SheetTitle className="sr-only">Menu principal</SheetTitle>
        <SheetDescription className="sr-only">Navegue pelas áreas da Viajar+</SheetDescription>
        <div className="px-6 pb-4 pt-6">
          <Brand tone="dark" tagline="Hospedagens e experiências" />
        </div>
        <nav aria-label="Principal" className="relative z-10 flex-1 overflow-y-auto px-3 pb-40">
          <ul className="flex flex-col gap-1">
            {items.map((item) => {
              const active = isNavItemActive(item, pathname);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-12 items-center gap-3 rounded-pill px-4 text-[1.08rem] font-medium transition-colors",
                      active ? "paper-light text-forest-900 shadow-[var(--shadow-bevel-paper)]" : "text-cream-200 hover:bg-cream-200/10",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-5" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <img src="/assets/images/foliage-left.webp" alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-4 -left-6 w-56 opacity-95" />
        <img src="/assets/images/hydrangea.webp" alt="" aria-hidden="true" className="pointer-events-none absolute bottom-2 left-28 w-32" />
      </SheetContent>
    </Sheet>
  );
}

export function PublicHeader() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  return (
    <header className="sticky top-0 z-40">
      <div data-surface="dark" className="relief-forest relative z-10">
        <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center gap-4 px-4 sm:px-8">
          <MobileNav />
          <Brand tone="dark" tagline="Hospedagens e experiências" className="max-sm:[&_span_span:last-child]:hidden" />
          <nav aria-label="Principal" className="ml-auto hidden lg:block">
            <ul className="flex items-center gap-1">
              {publicNav.map((item) => {
                const active = isNavItemActive(item, pathname);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative inline-flex h-11 items-center rounded-pill px-3.5 text-[1.05rem] font-medium transition-colors xl:px-4",
                        active ? "text-white" : "text-cream-200/90 hover:text-orange-300",
                      )}
                    >
                      {item.label}
                      {active ? (
                        <motion.span
                          layoutId="public-nav-mark"
                          transition={reduceMotion ? { duration: 0 } : layoutSpring}
                          aria-hidden="true"
                          className="absolute inset-x-3 bottom-1.5 h-0 border-t-[3px] border-dotted border-orange-300"
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2 lg:ml-3">
            <Link
              href={partnerInviteItem.href}
              className="hidden h-11 items-center rounded-pill px-4 text-[1.02rem] font-medium text-moss-200 transition-colors hover:bg-cream-200/10 hover:text-cream-100 xl:inline-flex"
            >
              {partnerInviteItem.label}
            </Link>
            <NotificationBell tone="dark" />
            <AccountMenu tone="dark" />
          </div>
        </div>
      </div>
      <PaperWave tone="forest" crest="20px" flip className="-mt-px" />
    </header>
  );
}
