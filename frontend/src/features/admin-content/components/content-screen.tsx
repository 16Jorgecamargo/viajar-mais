"use client";

import { BookOpen, ChartColumn, Gift, Megaphone, Ticket } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BenefitsTab } from "@/features/admin-loyalty/components/benefits-tab";
import { CouponAnalyticsTab } from "@/features/admin-loyalty/components/coupon-analytics-tab";
import { ArticlesTab } from "./articles-tab";
import { CouponsTab } from "./coupons-tab";
import { PromotionsTab } from "./promotions-tab";

const tabs = [
  { value: "artigos", label: "Artigos", icon: BookOpen },
  { value: "promocoes", label: "Promoções", icon: Megaphone },
  { value: "cupons", label: "Cupons", icon: Ticket },
  { value: "resultados-cupons", label: "Resultados de cupons", icon: ChartColumn },
  { value: "beneficios", label: "Benefícios", icon: Gift },
] as const;

type TabValue = (typeof tabs)[number]["value"];

function readTab(value: string | null): TabValue {
  return tabs.some((tab) => tab.value === value) ? (value as TabValue) : "artigos";
}

export function ContentScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = readTab(searchParams.get("aba"));
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const active = listRef.current?.querySelector<HTMLElement>("[data-state=active]");
    active?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [tab]);

  const changeTab = (value: string) => {
    const next = readTab(value);
    router.replace(next === "artigos" ? pathname : `${pathname}?aba=${next}`, { scroll: false });
  };

  return (
    <Tabs value={tab} onValueChange={changeTab}>
      <TabsList ref={listRef} aria-label="Tipo de conteúdo" className="max-sm:w-full">
        {tabs.map(({ value, label, icon: Icon }) => (
          <TabsTrigger key={value} value={value} className="max-sm:px-4">
            <Icon aria-hidden="true" className="size-4 max-sm:hidden" />
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="artigos">{tab === "artigos" ? <ArticlesTab /> : null}</TabsContent>
      <TabsContent value="promocoes">{tab === "promocoes" ? <PromotionsTab /> : null}</TabsContent>
      <TabsContent value="cupons">{tab === "cupons" ? <CouponsTab /> : null}</TabsContent>
      <TabsContent value="resultados-cupons">{tab === "resultados-cupons" ? <CouponAnalyticsTab /> : null}</TabsContent>
      <TabsContent value="beneficios">{tab === "beneficios" ? <BenefitsTab /> : null}</TabsContent>
    </Tabs>
  );
}
