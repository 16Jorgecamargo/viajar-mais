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
import { cn } from "@/lib/cn";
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
    maxUsesPerUser: z.string(),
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
    if (values.maxUsesPerUser.trim()) {
      const perUser = parseInteger(values.maxUsesPerUser);
      if (perUser === null || perUser < 1 || perUser > 1000) ctx.addIssue({ code: "custom", path: ["maxUsesPerUser"], message: "Informe um número inteiro de 1 a 1000" });
    }
    if (values.validFrom && values.validUntil && values.validUntil <= values.validFrom) {
      ctx.addIssue({ code: "custom", path: ["validUntil"], message: "O fim da validade precisa ser depois do início" });
    }
  });

type CouponFormValues = z.infer<typeof couponFormSchema>;
const fieldNames = ["code", "description", "discountType", "discountValue", "validFrom", "validUntil", "maxUses", "maxUsesPerUser"] as const;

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
    maxUsesPerUser: coupon?.maxUsesPerUser ? String(coupon.maxUsesPerUser) : "",
    active: coupon?.active ?? true,
  };
}

function toPayload(values: CouponFormValues, codeLocked: boolean) {
  return {
    ...(codeLocked ? {} : { code: values.code }),
    description: values.description,
    discountType: values.discountType,
    discountValue: parseDiscountValue(values.discountType, values.discountValue) ?? 0,
    minTotalCents: parseReaisToCents(values.minTotal) ?? 0,
    validFrom: localInputToIso(values.validFrom),
    validUntil: localInputToIso(values.validUntil),
    maxUses: values.maxUses.trim() ? parseInteger(values.maxUses) : null,
    maxUsesPerUser: values.maxUsesPerUser.trim() ? parseInteger(values.maxUsesPerUser) : null,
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
  const codeLocked = Boolean(coupon && coupon.usedCount > 0);

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    const payload = toPayload(values, codeLocked);
    const input = coupon ? couponUpdateSchema.parse(payload) : couponInputSchema.parse({ ...payload, code: values.code });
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
        <FormField
          label="Código"
          error={errors.code?.message}
          required
          hint={codeLocked ? "Este cupom já foi usado, então o código não muda. Para outro código, desative este e crie um novo." : "Letras, números e hífens."}
        >
          {(field) => (
            <Input
              {...field}
              {...register("code", { setValueAs: (value: string) => value.toUpperCase() })}
              readOnly={codeLocked}
              aria-disabled={codeLocked || undefined}
              className={cn("uppercase", codeLocked && "cursor-not-allowed bg-cream-200/60 text-ink-muted")}
              placeholder="VERAO10"
              autoCapitalize="characters"
              spellCheck={false}
            />
          )}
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
        <FormField label="Limite de usos" error={errors.maxUses?.message} hint="Deixe em branco para uso ilimitado.">
          {(field) => <Input {...field} {...register("maxUses")} inputMode="numeric" placeholder="Ilimitado" />}
        </FormField>
        <FormField label="Limite por pessoa" error={errors.maxUsesPerUser?.message} hint="Quantas vezes cada conta pode usar. Em branco, sem limite por pessoa.">
          {(field) => <Input {...field} {...register("maxUsesPerUser")} inputMode="numeric" placeholder="Sem limite" />}
        </FormField>
        <FormField label="Válido a partir de" error={errors.validFrom?.message}>
          {(field) => <Input {...field} {...register("validFrom")} type="datetime-local" />}
        </FormField>
        <FormField label="Válido até" error={errors.validUntil?.message}>
          {(field) => <Input {...field} {...register("validUntil")} type="datetime-local" />}
        </FormField>
        <FormField label="Valor mínimo da reserva" error={errors.minTotal?.message} hint="Deixe em branco para qualquer valor.">
          {(field) => <Input {...field} {...register("minTotal")} inputMode="decimal" placeholder="0,00" leading={<span className="text-[0.95rem] font-semibold">R$</span>} />}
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
