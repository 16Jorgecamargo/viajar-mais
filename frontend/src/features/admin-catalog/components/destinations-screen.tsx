"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DestinationsList } from "./destinations-list";
import { RegionsPanel } from "./regions-panel";

type DestinationsTab = "destinos" | "regioes";

export function DestinationsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab: DestinationsTab = searchParams.get("aba") === "regioes" ? "regioes" : "destinos";

  const changeTab = (value: string) => {
    const params = new URLSearchParams();
    if (value === "regioes") params.set("aba", "regioes");
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };

  return (
    <div className="flex flex-col gap-5">
      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList aria-label="Seção">
          <TabsTrigger value="destinos">Destinos</TabsTrigger>
          <TabsTrigger value="regioes">Regiões</TabsTrigger>
        </TabsList>
      </Tabs>
      {tab === "regioes" ? <RegionsPanel /> : <DestinationsList />}
    </div>
  );
}
