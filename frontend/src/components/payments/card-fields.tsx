"use client";

import { cardBrandLabels, cardBrandOf, onlyDigits, type CardFormInput, type CardFormValues } from "@viajar/contracts";
import { CreditCard } from "lucide-react";
import { Controller, useWatch, type UseFormReturn } from "react-hook-form";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { formatCardNumber, formatExpiryInput } from "@/features/payments/card-format";
import { errorMessage, fieldErrorsFromDetails, isApiError } from "@/lib/api-error";

export type CardForm = UseFormReturn<CardFormInput, unknown, CardFormValues>;

interface CardFieldsProps {
  form: CardForm;
  disabled?: boolean;
  onEdit?: () => void;
}

export function CardFields({ form, disabled, onEdit }: CardFieldsProps) {
  const number = useWatch({ control: form.control, name: "number" }) ?? "";
  const digits = onlyDigits(number);
  const brand = digits.length >= 2 ? cardBrandOf(digits) : null;
  const cvvLength = brand === "amex" ? 4 : 3;
  const errors = form.formState.errors;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <FormField label="Nome impresso no cartão" required error={errors.holder?.message} className="sm:col-span-2">
        {(control) => (
          <Input
            {...control}
            {...form.register("holder", { onChange: onEdit })}
            autoComplete="cc-name"
            autoCapitalize="characters"
            maxLength={80}
            disabled={disabled}
          />
        )}
      </FormField>
      <FormField
        label="Número do cartão"
        required
        error={errors.number?.message}
        className="sm:col-span-2"
        labelAside={
          brand ? (
            <span aria-live="polite" className="text-[0.88rem] font-semibold text-petrol-700">
              {cardBrandLabels[brand]}
            </span>
          ) : null
        }
      >
        {(control) => (
          <Controller
            control={form.control}
            name="number"
            render={({ field }) => (
              <Input
                {...control}
                ref={field.ref}
                name={field.name}
                value={field.value ?? ""}
                onBlur={field.onBlur}
                onChange={(event) => {
                  field.onChange(formatCardNumber(event.target.value));
                  onEdit?.();
                }}
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="0000 0000 0000 0000"
                maxLength={23}
                disabled={disabled}
                leading={<CreditCard aria-hidden="true" />}
                className="font-mono tracking-[0.08em]"
              />
            )}
          />
        )}
      </FormField>
      <FormField label="Validade" required error={errors.expiry?.message} hint="Mês e ano, como no cartão.">
        {(control) => (
          <Controller
            control={form.control}
            name="expiry"
            render={({ field }) => (
              <Input
                {...control}
                ref={field.ref}
                name={field.name}
                value={field.value ?? ""}
                onBlur={field.onBlur}
                onChange={(event) => {
                  field.onChange(formatExpiryInput(event.target.value));
                  onEdit?.();
                }}
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="MM/AA"
                maxLength={5}
                disabled={disabled}
                className="font-mono"
              />
            )}
          />
        )}
      </FormField>
      <FormField
        label="CVV"
        required
        error={errors.cvv?.message}
        hint={brand === "amex" ? "4 dígitos na frente do cartão. Não é guardado." : "3 dígitos no verso do cartão. Não é guardado."}
      >
        {(control) => (
          <Controller
            control={form.control}
            name="cvv"
            render={({ field }) => (
              <Input
                {...control}
                ref={field.ref}
                name={field.name}
                value={field.value ?? ""}
                onBlur={field.onBlur}
                onChange={(event) => {
                  field.onChange(onlyDigits(event.target.value).slice(0, 4));
                  onEdit?.();
                }}
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder={cvvLength === 4 ? "0000" : "000"}
                maxLength={4}
                disabled={disabled}
                className="font-mono tracking-[0.2em]"
              />
            )}
          />
        )}
      </FormField>
    </div>
  );
}

export const emptyCardForm: CardFormInput = { holder: "", number: "", expiry: "", cvv: "", save: false, nickname: "" };

const cardFieldByPath: Record<string, "holder" | "number" | "expiry" | "nickname"> = {
  holder: "holder",
  number: "number",
  expMonth: "expiry",
  expYear: "expiry",
  nickname: "nickname",
};

export function applyCardApiError(error: unknown, form: CardForm): string {
  const message = errorMessage(error);
  if (!isApiError(error)) return message;
  const fieldErrors = fieldErrorsFromDetails(error.details);
  let focused = false;
  for (const [path, fieldMessage] of Object.entries(fieldErrors)) {
    const field = cardFieldByPath[path.replace(/^card\./, "")];
    if (!field) continue;
    form.setError(field, { type: "server", message: fieldMessage }, { shouldFocus: !focused });
    focused = true;
  }
  return message;
}
