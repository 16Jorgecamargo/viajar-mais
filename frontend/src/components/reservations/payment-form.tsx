"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { payReservationSchema, type PaymentMethod, type PayReservationInput, type ReservationDetail } from "@viajar/contracts";
import { Barcode, CreditCard, Info, QrCode } from "lucide-react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { usePayReservationMutation } from "@/features/reservations/hooks";
import { isApiError } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { formatCents } from "@/lib/format";

const methodOptions: { value: PaymentMethod; label: string; description: string; icon: typeof CreditCard }[] = [
  { value: "demo_card", label: "Cartão", description: "Titular e final do cartão", icon: CreditCard },
  { value: "demo_pix", label: "Pix", description: "Aprovação imediata", icon: QrCode },
  { value: "demo_boleto", label: "Boleto", description: "Compensação simulada", icon: Barcode },
];

const methodExplanation: Record<PaymentMethod, string> = {
  demo_card: "Nenhum número real de cartão é pedido ou guardado. Informe só o nome do titular e quatro dígitos quaisquer.",
  demo_pix: "Na demonstração o Pix é aprovado na hora, sem QR Code nem transferência real.",
  demo_boleto: "Na demonstração o boleto é compensado na hora, sem emissão de documento bancário.",
};

const payResolver = zodResolver(payReservationSchema);

interface PaymentFormProps {
  reservation: ReservationDetail;
  disabled?: boolean;
  onApproved: (detail: ReservationDetail) => void;
}

export function PaymentForm({ reservation, disabled, onApproved }: PaymentFormProps) {
  const mutation = usePayReservationMutation(reservation.code);
  const form = useForm<PayReservationInput>({
    resolver: (values, context, options) =>
      payResolver(values.method === "demo_card" ? values : { method: values.method }, context, options),
    defaultValues: { method: "demo_card", cardHolder: reservation.customer?.name ?? "", cardLastDigits: "" },
  });
  const method = useWatch({ control: form.control, name: "method" });
  const declined = isApiError(mutation.error) && mutation.error.code === "PAYMENT_DECLINED";

  const submit = form.handleSubmit((values) => {
    const payload: PayReservationInput =
      values.method === "demo_card" ? values : { method: values.method };
    mutation.mutate(payload, {
      onSuccess: (result) => onApproved(result.reservation),
      onError: (error) => {
        if (isApiError(error) && error.code === "PAYMENT_DECLINED") form.setFocus(values.method === "demo_card" ? "cardLastDigits" : "method");
      },
    });
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 font-serif text-[1.25rem] font-bold text-forest-900">Forma de pagamento</legend>
        <Controller
          control={form.control}
          name="method"
          render={({ field }) => (
            <RadioGroupPrimitive.Root
              value={field.value}
              onValueChange={(value) => {
                field.onChange(value);
                mutation.reset();
              }}
              aria-label="Forma de pagamento"
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
            >
              {methodOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <RadioGroupPrimitive.Item
                    key={option.value}
                    value={option.value}
                    disabled={disabled}
                    className={cn(
                      "group flex items-center gap-3 rounded-field border border-cream-500 bg-cream-50 px-4 py-3 text-left transition-[border-color,background-color,box-shadow] hover:border-cream-600 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-petrol-700 disabled:opacity-55 sm:flex-col sm:items-start sm:gap-2",
                      "data-[state=checked]:border-terracotta-600 data-[state=checked]:bg-orange-100/45 data-[state=checked]:shadow-[inset_0_0_0_1px_var(--color-terracotta-600)]",
                    )}
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-cream-300 text-forest-900 group-data-[state=checked]:bg-terracotta-600 group-data-[state=checked]:text-white">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <span className="flex flex-col">
                      <span className="font-semibold text-forest-900">{option.label}</span>
                      <span className="text-[0.88rem] text-ink-muted">{option.description}</span>
                    </span>
                  </RadioGroupPrimitive.Item>
                );
              })}
            </RadioGroupPrimitive.Root>
          )}
        />
        <p className="flex items-start gap-2 text-[0.92rem] text-ink-muted">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-petrol-700" />
          {methodExplanation[method]}
        </p>
      </fieldset>

      {method === "demo_card" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_11rem]">
          <FormField label="Nome do titular" required error={form.formState.errors.cardHolder?.message}>
            {(control) => <Input {...control} {...form.register("cardHolder")} autoComplete="off" disabled={disabled} />}
          </FormField>
          <FormField label="Final do cartão" required error={form.formState.errors.cardLastDigits?.message}>
            {(control) => (
              <Input
                {...control}
                {...form.register("cardLastDigits", {
                  onChange: () => {
                    if (mutation.isError) mutation.reset();
                  },
                })}
                inputMode="numeric"
                maxLength={4}
                placeholder="1234"
                autoComplete="off"
                disabled={disabled}
                className="font-mono tracking-[0.3em]"
              />
            )}
          </FormField>
          <p className="rounded-field border border-dashed border-orange-500/50 bg-warning-100/60 px-4 py-2.5 text-[0.92rem] text-warning-800 sm:col-span-2">
            Quer ver uma recusa? Um cartão terminado em <strong className="font-mono">0000</strong> simula pagamento recusado. Qualquer outro final é aprovado.
          </p>
        </div>
      ) : null}

      {declined ? (
        <FormAlert message={`Pagamento recusado. ${method === "demo_card" ? "Troque o final do cartão ou escolha Pix ou boleto e tente de novo." : "Tente de novo ou escolha outra forma de pagamento."} Sua vaga continua segura até o prazo acabar.`} />
      ) : (
        <FormAlert message={mutation.isError ? (isApiError(mutation.error) ? mutation.error.message : "Não foi possível processar o pagamento agora. Tente de novo.") : null} />
      )}

      <Button type="submit" size="lg" block loading={mutation.isPending} loadingText="Processando pagamento…" disabled={disabled}>
        {declined ? "Tentar pagar de novo" : `Pagar ${formatCents(reservation.amountDueCents || reservation.totalCents)}`}
      </Button>
      <p className="text-center text-[0.85rem] text-ink-muted">Pagamento simulado para demonstração. Nenhum valor real é cobrado.</p>
    </form>
  );
}
