import type { Metadata } from "next";
import { PublicShell } from "@/components/shell/public-shell";
import { NotFoundState } from "@/components/ui/not-found-state";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <PublicShell>
      <div className="px-5 pt-10">
        <NotFoundState />
      </div>
    </PublicShell>
  );
}
