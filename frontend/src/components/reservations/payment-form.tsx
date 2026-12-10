"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  cardBrandLabels,
  cardFormSchema,
  parseExpiry,
  type CardFormInput,
  type CardFormValues,
  type PaymentMethod,
  type PayReservationInput,
  type ReservationDetail,
  type SavedCardView,
} from "@viajar/contracts";
import { Barcode, CreditCard, Info, Plus, QrCode } from "lucide-react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { useState, type FormEvent, type ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { applyCardApiError, CardFields, emptyCardForm } from "@/components/payments/card-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CARD_MASK, formatExpiry } from "@/features/payments/card-format";
import { usePayReservationMutation } from "@/features/reservations/hooks";
import { useSavedCardsQuery } from "@/features/saved-cards/hooks";
import { isApiError } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { formatCents } from "@/lib/format";

const NEW_CARD = "new";

const methodOptions: { value: PaymentMethod; label: string; description: string; icon: typeof CreditCard }[] = [
  { value: "demo_card", label: "Cartão", description: "Crédito simulado", icon: CreditCard },
  { value: "demo_pix", label: "Pix", description: "Aprovação imediata", icon: QrCode },
  { value: "demo_boleto", label: "Boleto", description: "Compensação simulada", icon: Barcode },
];

const methodExplanation: Record<PaymentMethod, string> = {
  demo_card: "Nenhuma cobrança real acontece. O número passa pela checagem de dígitos e só a bandeira, os 4 últimos dígitos e a validade ficam registrados. O CVV nunca sai do seu navegador.",
  demo_pix: "Na demonstração o Pix é aprovado na hora, sem QR Code nem transferência real.",
  demo_boleto: "Na demonstração o boleto é compensado na hora, sem emissão de documento bancário.",
};

const optionClass = cn(
  "group flex items-center gap-3 rounded-field border border-cream-500 bg-cream-50 px-4 py-3 text-left transition-[border-color,background-color,box-shadow] hover:border-cream-600 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-petrol-700 disabled:cursor-not-allowed disabled:opacity-55",
  "data-[state=checked]:border-terracotta-600 data-[state=checked]:bg-orange-100/45 data-[state=checked]:shadow-[inset_0_0_0_1px_var(--color-terracotta-600)]",
);

const radioDot = (
  <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] border-cream-600 bg-cream-50 group-data-[state=checked]:border-terracotta-600">
    <span className="size-2.5 rounded-full bg-terracotta-600 opacity-0 group-data-[state=checked]:opacity-100" />
  </span>
);

function SavedCardOption({ card, disabled }: { card: SavedCardView; disabled?: boolean }) {
  return (
    <RadioGroupPrimitive.Item value={card.id} disabled={disabled || card.expired} className={optionClass}>
      {radioDot}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold text-forest-900">
          {cardBrandLabels[card.brand]} <span className="font-mono">{CARD_MASK} {card.lastDigits}</span>
        </span>
        <span className="truncate text-[0.88rem] text-ink-muted">
          {card.nickname ? `${card.nickname} · ` : ""}Validade {formatExpiry(card.expMonth, card.expYear)}
        </span>
      </span>
      {card.expired ? <Badge tone="danger">Vencido</Badge> : null}
    </RadioGroupPrimitive.Item>
  );
}

function CardSourcePicker({ cards, value, onChange, disabled, children }: { cards: SavedCardView[]; value: string; onChange: (value: string) => void; disabled?: boolean; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 font-semibold text-forest-900">Cartões salvos</legend>
      <RadioGroupPrimitive.Root value={value} onValueChange={onChange} aria-label="Cartão para pagar" className="flex flex-col gap-2">
        {cards.map((card) => (
          <SavedCardOption key={card.id} card={card} disabled={disabled} />
        ))}
        <RadioGroupPrimitive.Item value={NEW_CARD} disabled={disabled} className={optionClass}>
          {radioDot}
          <span className="flex items-center gap-2 font-semibold text-forest-900">
            <Plus aria-hidden="true" className="size-4" />
            Usar outro cartão
          </span>
        </RadioGroupPrimitive.Item>
      </RadioGroupPrimitive.Root>
      {children}
    </fieldset>
  );
}

interface PaymentFormProps {
  reservation: ReservationDetail;
  disabled?: boolean;
  onApproved: (detail: ReservationDetail) => void;
}

export function PaymentForm({ reservation, disabled, onApproved }: PaymentFormProps) {
  const mutation = usePayReservationMutation(reservation.code);
  const savedCards = useSavedCardsQuery();
  const [method, setMethod] = useState<PaymentMethod>("demo_card");
  const [chosenSource, setChosenSource] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<CardFormInput, unknown, CardFormValues>({
    resolver: zodResolver(cardFormSchema),
    defaultValues: { ...emptyCardForm, holder: reservation.customer?.name ?? "" },
  });
  const save = useWatch({ control: form.control, name: "save" });

  const cards = savedCards.data ?? [];
  const usableCards = cards.filter((card) => !card.expired);
  const chosenIsUsable = chosenSource === NEW_CARD || usableCards.some((card) => card.id === chosenSource);
  const source = chosenSource !== null && chosenIsUsable ? chosenSource : (usableCards[0]?.id ?? NEW_CARD);
  const usingNewCard = source === NEW_CARD;
  const loadingCards = method === "demo_card" && savedCards.isPending && savedCards.fetchStatus !== "idle";
  const declined = isApiError(mutation.error) && mutation.error.code === "PAYMENT_DECLINED";

  const clearError = () => {
    setFormError(null);
    if (mutation.isError) mutation.reset();
  };

  const pay = (payload: PayReservationInput, savingCard: boolean) => {
    setFormError(null);
    mutation.mutate(payload, {
      onSuccess: (result) => {
        if (savingCard) toast.success("Cartão salvo para as próximas reservas.");
        onApproved(result.reservation);
      },
      onError: (error) => {
        if (isApiError(error) && error.code === "PAYMENT_DECLINED") {
          if (payload.card) form.setFocus("number");
          return;
        }
        setFormError(payload.card ? applyCardApiError(error, form) : isApiError(error) ? error.message : "Não foi possível processar o pagamento agora. Tente de novo.");
      },
    });
  };

  const submitNewCard = form.handleSubmit((values) => {
    const expiry = parseExpiry(values.expiry);
    if (!expiry) return;
    const nickname = values.save && values.nickname ? values.nickname : null;
    pay(
      {
        method: "demo_card",
        card: { holder: values.holder, number: values.number, expMonth: expiry.expMonth, expYear: expiry.expYear },
        saveCard: values.save,
        nickname,
      },
      values.save,
    );
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    if (method === "demo_card" && usingNewCard) {
      void submitNewCard(event);
      return;
    }
    event.preventDefault();
    if (method === "demo_card") pay({ method, savedCardId: source, saveCard: false, nickname: null }, false);
    else pay({ method, saveCard: false, nickname: null }, false);
  };

  const newCardFields = (
    <div className="flex flex-col gap-4">
      <CardFields form={form} disabled={disabled} onEdit={clearError} />
      <Controller
        control={form.control}
        name="save"
        render={({ field }) => (
          <label className="flex items-start gap-3 rounded-field border border-cream-500 bg-cream-50 px-4 py-3">
            <Checkbox
              checked={field.value ?? false}
              onCheckedChange={(checked) => field.onChange(checked === true)}
              disabled={disabled}
              className="mt-0.5"
              aria-describedby="save-card-hint"
            />
            <span className="flex flex-col">
              <span className="font-semibold text-forest-900">Salvar este cartão para as próximas reservas</span>
              <span id="save-card-hint" className="text-[0.92rem] text-ink-muted">
                Guardamos só a bandeira, os 4 últimos dígitos e a validade.
              </span>
            </span>
          </label>
        )}
      />
      {save ? (
        <FormField label="Apelido do cartão" error={form.formState.errors.nickname?.message} hint="Opcional. Ex.: Cartão da viagem.">
          {(control) => <Input {...control} {...form.register("nickname")} maxLength={40} autoComplete="off" disabled={disabled} />}
        </FormField>
      ) : null}
    </div>
  );

  const declinedHint = method !== "demo_card" ? "Tente de novo ou escolha outra forma de pagamento." : usingNewCard ? "Confira o número, use outro cartão ou escolha Pix ou boleto." : "Escolha outro cartão ou pague com Pix ou boleto.";

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 font-serif text-[1.25rem] font-bold text-forest-900">Forma de pagamento</legend>
        <RadioGroupPrimitive.Root
          value={method}
          onValueChange={(value) => {
            setMethod(value as PaymentMethod);
            clearError();
          }}
          aria-label="Forma de pagamento"
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
        >
          {methodOptions.map((option) => {
            const Icon = option.icon;
            return (
              <RadioGroupPrimitive.Item key={option.value} value={option.value} disabled={disabled} className={cn(optionClass, "sm:flex-col sm:items-start sm:gap-2")}>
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
        <p className="flex items-start gap-2 text-[0.92rem] text-ink-muted">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-petrol-700" />
          {methodExplanation[method]}
        </p>
      </fieldset>

      {method === "demo_card" ? (
        <div className="flex flex-col gap-4">
          {loadingCards ? (
            <div className="flex flex-col gap-2" aria-hidden="true">
              <Skeleton className="h-16 w-full rounded-field" />
              <Skeleton className="h-12 w-full rounded-field" />
            </div>
          ) : cards.length > 0 ? (
            <CardSourcePicker
              cards={cards}
              value={source}
              disabled={disabled}
              onChange={(value) => {
                setChosenSource(value);
                clearError();
              }}
            >
              {usingNewCard ? newCardFields : null}
            </CardSourcePicker>
          ) : (
            newCardFields
          )}
          <p className="rounded-field border border-dashed border-orange-500/50 bg-warning-100/60 px-4 py-2.5 text-[0.92rem] text-warning-800">
            Cartões de teste: <strong className="font-mono">4242 4242 4242 4242</strong> é aprovado. Qualquer número que termine em{" "}
            <strong className="font-mono">0000</strong>, como <strong className="font-mono">4242 4242 4242 0000</strong>, simula uma recusa. Use uma validade futura e qualquer CVV.
          </p>
        </div>
      ) : null}

      {declined ? (
        <FormAlert message={`Pagamento recusado. ${declinedHint} Sua vaga continua segura até o prazo acabar.`} />
      ) : (
        <FormAlert message={formError} />
      )}

      <Button type="submit" size="lg" block loading={mutation.isPending} loadingText="Processando pagamento…" disabled={disabled || loadingCards}>
        {declined ? "Tentar pagar de novo" : `Pagar ${formatCents(reservation.amountDueCents || reservation.totalCents)}`}
      </Button>
      <p className="text-center text-[0.85rem] text-ink-muted">Pagamento simulado para demonstração. Nenhum valor real é cobrado.</p>
    </form>
  );
}
