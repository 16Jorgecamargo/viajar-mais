import type { Metadata } from "next";
import { Forbidden } from "@/components/ui/forbidden";

export const metadata: Metadata = { title: "Acesso negado", robots: { index: false } };

export default function AccessDeniedPage() {
  return (
    <div className="px-5 pt-10">
      <Forbidden />
    </div>
  );
}
