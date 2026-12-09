import type { Metadata } from "next";
import { CheckoutView } from "@/components/reservations/checkout-view";

export const metadata: Metadata = { title: "Pagamento da reserva", robots: { index: false } };

export default async function CheckoutPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:pt-12">
      <div className="mb-6 flex flex-col gap-1">
        <p className="text-[0.95rem] font-semibold uppercase tracking-wider text-terracotta-700">Reserva</p>
        <h1 className="font-serif text-[2rem] font-bold italic leading-tight text-forest-900 sm:text-[2.5rem]">Confirme e pague</h1>
      </div>
      <CheckoutView code={decodeURIComponent(code).toUpperCase()} />
    </div>
  );
}
