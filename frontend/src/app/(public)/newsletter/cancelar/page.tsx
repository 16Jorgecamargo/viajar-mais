import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { NewsletterResult } from "@/components/blog/newsletter-result";
import { GralhaLoader } from "@/components/ui/gralha-loader";

export const metadata: Metadata = {
  title: "Cancelar inscrição",
  robots: { index: false, follow: false },
};

export default function NewsletterUnsubscribePage() {
  return (
    <>
      <IllustratedHeader scene="mata" showBird={false} title="Cancelamento da newsletter" description="Notícias do Paraná direto na sua caixa de entrada, só quando valer a pena." />
      <div className="px-5 pb-20">
        <Suspense fallback={<GralhaLoader className="py-16" />}>
          <NewsletterResult action="unsubscribe" />
        </Suspense>
      </div>
    </>
  );
}
