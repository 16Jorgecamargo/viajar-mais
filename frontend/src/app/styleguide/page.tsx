import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/shell/public-shell";
import { StyleguideContent } from "./styleguide-content";

export const metadata: Metadata = { title: "Guia de estilo", robots: { index: false, follow: false } };

export default function StyleguidePage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <PublicShell>
      <StyleguideContent />
    </PublicShell>
  );
}
