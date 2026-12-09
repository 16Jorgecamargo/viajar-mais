"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { couponInputSchema, couponUpdateSchema, discountTypes, type CouponView } from "@viajar/contracts";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { DiscountValueInput } from "@/components/admin/discount-value-input";
import { centsToReaisInput, discountValueToInput, isoToLocalInput, localInputToIso, parseDiscountValue, parseInteger, parseReaisToCents } from "@/components/admin/form-conversions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { isApiError } from "@/lib/api-error";
import { applyApiError } from "@/lib/form-errors";
import { useSaveCouponMutation } from "../hooks";

const discountTypeLabels = { percent: "Percentual (%)", fixed: "Valor fixo (R$)" } as const;

const couponFormSchema = z
  .object({
    code: couponInputSchema.shape.code,
    description: z.string().trim().min(3, "Descreva o cupom em poucas palavras").max(200, "Use até 200 caracteres"),
    discountType: z.enum(discountTypes),
    discountValue: z.string(),
    minTotal: z.string(),
    validFrom: z.string(),
    validUntil: z.string(),
    maxUses: z.string(),
    active: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (parseDiscountValue(values.discountType, values.discountValue) === null) {
      ctx.addIssue({
        code: "custom",
        path: ["discountValue"],
        message: values.discountType === "percent" ? "Informe um percentual inteiro de 1 a 100" : "Informe um valor em reais, ex.: 50,00",
      });
    }
    if (values.minTotal.trim() && parseReaisToCents(values.minTotal) === null) {
      ctx.addIssue({ code: "custom", path: ["minTotal"], message: "Informe um valor em reais, ex.: 150,00" });
    }
    if (values.maxUses.trim()) {
      const uses = parseInteger(values.maxUses);
      if (uses === null || uses < 1) ctx.addIssue({ code: "custom", path: ["maxUses"], message: "Informe um número inteiro a partir de 1" });
    }
    if (values.validFrom && values.validUntil && values.validUntil <= values.validFrom) {
      ctx.addIssue({ code: "custom", path: ["validUntil"], message: "O fim da validade precisa ser depois do início" });
    }
  });

type CouponFormValues = z.infer<typeof couponFormSchema>;
const fieldNames = ["code", "description", "discountType", "discountValue", "validFrom", "validUntil", "maxUses"] as const;

function toFormValues(coupon: CouponView | null): CouponFormValues {
  const discountType = coupon?.discountType ?? "percent";
  return {
    code: coupon?.code ?? "",
    description: coupon?.description ?? "",
    discountType,
    discountValue: discountValueToInput(discountType, coupon?.discountValue),
    minTotal: coupon && coupon.minTotalCents > 0 ? centsToReaisInput(coupon.minTotalCents) : "",
    validFrom: isoToLocalInput(coupon?.validFrom),
    validUntil: isoToLocalInput(coupon?.validUntil),
    maxUses: coupon?.maxUses ? String(coupon.maxUses) : "",
    active: coupon?.active ?? true,
  };
}

function toPayload(values: CouponFormValues) {
  return {
    code: values.code,
    description: values.description,
    discountType: values.discountType,
    discountValue: parseDiscountValue(values.discountType, values.discountValue) ?? 0,
    minTotalCents: parseReaisToCents(values.minTotal) ?? 0,
    validFrom: localInputToIso(values.validFrom),
    validUntil: localInputToIso(values.validUntil),
    maxUses: values.maxUses.trim() ? parseInteger(values.maxUses) : null,
    active: values.active,
  };
}

interface CouponFormDialogProps {
  open: boolean;
  coupon: CouponView | null;
  onOpenChange: (open: boolean) => void;
}

export function CouponFormDialog({ open, coupon, onOpenChange }: CouponFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">{open ? <CouponForm coupon={coupon} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function CouponForm({ coupon, onDone }: { coupon: CouponView | null; onDone: () => void }) {
  const save = useSaveCouponMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CouponFormValues>({ resolver: zodResolver(couponFormSchema), defaultValues: toFormValues(coupon) });
  const discountType = useWatch({ control, name: "discountType" });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    const payload = toPayload(values);
    const input = coupon ? couponUpdateSchema.parse(payload) : couponInputSchema.parse(payload);
    save.mutate(
      { id: coupon?.id, input },
      {
        onSuccess: (saved) => {
          toast.success(coupon ? `Cupom ${saved.code} atualizado.` : `Cupom ${saved.code} criado.`);
          onDone();
        },
        onError: (error) => {
          if (isApiError(error) && error.code === "CONFLICT") {
            setError("code", { type: "server", message: error.message }, { shouldFocus: true });
            return;
          }
          setFormError(applyApiError(error, setError, fieldNames));
        },
      },
    );
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{coupon ? `Editar cupom ${coupon.code}` : "Novo cupom"}</DialogTitle>
        <DialogDescription>
          {coupon ? `Usado ${coupon.usedCount} ${coupon.usedCount === 1 ? "vez" : "vezes"} até agora.` : "O turista digita o código no checkout para receber o desconto."}
        </DialogDescription>
      </DialogHeader>
      <FormAlert message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Código" error={errors.code?.message} required hint="Letras, números e hífens.">
          {(field) => <Input {...field} {...register("code", { setValueAs: (value: string) => value.toUpperCase() })} className="uppercase" placeholder="VERAO10" autoCapitalize="characters" spellCheck={false} />}
        </FormField>
        <FormField label="Descrição" error={errors.description?.message} required>
          {(field) => <Input {...field} {...register("description")} placeholder="10% em hospedagens no verão" />}
        </FormField>
        <FormField label="Tipo de desconto" error={errors.discountType?.message} required>
          {(field) => (
            <Controller
              control={control}
              name="discountType"
              render={({ field: controller }) => (
                <Select value={controller.value} onValueChange={controller.onChange}>
                  <SelectTrigger {...field}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {discountTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {discountTypeLabels[type]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </FormField>
        <FormField label="Valor do desconto" error={errors.discountValue?.message} required>
          {(field) => <DiscountValueInput {...field} {...register("discountValue")} discountType={discountType} />}
        </FormField>
        <FormField label="Valor mínimo da reserva" error={errors.minTotal?.message} hint="Deixe em branco para qualquer valor.">
          {(field) => <Input {...field} {...register("minTotal")} inputMode="decimal" placeholder="0,00" leading={<span className="text-[0.95rem] font-semibold">R$</span>} />}
        </FormField>
        <FormField label="Limite de usos" error={errors.maxUses?.message} hint="Deixe em branco para uso ilimitado.">
          {(field) => <Input {...field} {...register("maxUses")} inputMode="numeric" placeholder="Ilimitado" />}
        </FormField>
        <FormField label="Válido a partir de" error={errors.validFrom?.message}>
          {(field) => <Input {...field} {...register("validFrom")} type="datetime-local" />}
        </FormField>
        <FormField label="Válido até" error={errors.validUntil?.message}>
          {(field) => <Input {...field} {...register("validUntil")} type="datetime-local" />}
        </FormField>
      </div>
      <Controller
        control={control}
        name="active"
        render={({ field }) => (
          <label className="flex items-center justify-between gap-4 rounded-field border border-cream-500 bg-cream-100/60 px-4 py-3">
            <span className="flex flex-col">
              <span className="font-semibold text-forest-900">Cupom ativo</span>
              <span className="text-[0.9rem] text-ink-muted">Cupons inativos são recusados no checkout.</span>
            </span>
            <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Cupom ativo" />
          </label>
        )}
      />
      <DialogFooter>
        <Button variant="ghost" onClick={onDone} disabled={save.isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="secondary" loading={save.isPending} loadingText="Salvando…">
          {coupon ? "Salvar cupom" : "Criar cupom"}
        </Button>
      </DialogFooter>
    </form>
  );
}
