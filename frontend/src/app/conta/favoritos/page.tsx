import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { FavoritesList } from "./favorites-list";

export const metadata: Metadata = { title: "Favoritos" };

export default function FavoritesPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader
        variant="account"
        title="Favoritos"
        description="Hospedagens e experiências que você guardou para depois. Use-as para montar seus roteiros."
      />
      <Suspense fallback={<GralhaLoader label="Carregando favoritos…" />}>
        <FavoritesList />
      </Suspense>
    </div>
  );
}
