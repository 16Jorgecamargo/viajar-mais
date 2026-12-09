"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { benefitInputSchema, benefitUpdateSchema, discountTypes, type BenefitView } from "@viajar/contracts";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { DiscountValueInput } from "@/components/admin/discount-value-input";
import { discountValueToInput, parseDiscountValue, parseInteger } from "@/components/admin/form-conversions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { applyApiError } from "@/lib/form-errors";
import { useSaveBenefitMutation } from "../hooks";

const discountTypeLabels = { percent: "Percentual (%)", fixed: "Valor fixo (R$)" } as const;

const benefitFormSchema = z
  .object({
    name: z.string().trim().min(3, "Informe o nome do benefício").max(120, "Use até 120 caracteres"),
    description: z.string().trim().min(3, "Descreva o benefício").max(300, "Use até 300 caracteres"),
    costPoints: z.string(),
    discountType: z.enum(discountTypes),
    discountValue: z.string(),
    active: z.boolean(),
  })
  .superRefine((values, ctx) => {
    const points = parseInteger(values.costPoints);
    if (points === null || points < 1 || points > 1_000_000) ctx.addIssue({ code: "custom", path: ["costPoints"], message: "Informe os pontos, de 1 a 1.000.000" });
    if (parseDiscountValue(values.discountType, values.discountValue) === null) {
      ctx.addIssue({
        code: "custom",
        path: ["discountValue"],
        message: values.discountType === "percent" ? "Informe um percentual inteiro de 1 a 100" : "Informe um valor em reais, ex.: 40,00",
      });
    }
  });

type BenefitFormValues = z.infer<typeof benefitFormSchema>;
const fieldNames = ["name", "description", "costPoints", "discountType", "discountValue"] as const;

function toFormValues(benefit: BenefitView | null): BenefitFormValues {
  const discountType = benefit?.discountType ?? "percent";
  return {
    name: benefit?.name ?? "",
    description: benefit?.description ?? "",
    costPoints: benefit ? String(benefit.costPoints) : "",
    discountType,
    discountValue: discountValueToInput(discountType, benefit?.discountValue),
    active: benefit?.active ?? true,
  };
}

interface BenefitFormDialogProps {
  open: boolean;
  benefit: BenefitView | null;
  onOpenChange: (open: boolean) => void;
}

export function BenefitFormDialog({ open, benefit, onOpenChange }: BenefitFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">{open ? <BenefitForm benefit={benefit} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function BenefitForm({ benefit, onDone }: { benefit: BenefitView | null; onDone: () => void }) {
  const save = useSaveBenefitMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<BenefitFormValues>({ resolver: zodResolver(benefitFormSchema), defaultValues: toFormValues(benefit) });
  const discountType = useWatch({ control, name: "discountType" });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    const payload = {
      name: values.name,
      description: values.description,
      costPoints: parseInteger(values.costPoints) ?? 0,
      discountType: values.discountType,
      discountValue: parseDiscountValue(values.discountType, values.discountValue) ?? 0,
      active: values.active,
    };
    const input = benefit ? benefitUpdateSchema.parse(payload) : benefitInputSchema.parse(payload);
    save.mutate(
      { id: benefit?.id, input },
      {
        onSuccess: (saved) => {
          toast.success(benefit ? `Benefício “${saved.name}” atualizado.` : `Benefício “${saved.name}” criado.`);
          onDone();
        },
        onError: (error) => setFormError(applyApiError(error, setError, fieldNames)),
      },
    );
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{benefit ? "Editar benefício" : "Novo benefício"}</DialogTitle>
        <DialogDescription>Turistas trocam pontos do programa de fidelidade por este benefício, que vira um cupom pessoal.</DialogDescription>
      </DialogHeader>
      <FormAlert message={formError} />
      <FormField label="Nome" error={errors.name?.message} required>
        {(field) => <Input {...field} {...register("name")} placeholder="Desconto em experiência" />}
      </FormField>
      <FormField label="Descrição" error={errors.description?.message} required>
        {(field) => <Input {...field} {...register("description")} placeholder="Cinco por cento em um passeio." />}
      </FormField>
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Custo em pontos" error={errors.costPoints?.message} required>
          {(field) => <Input {...field} {...register("costPoints")} inputMode="numeric" placeholder="100" />}
        </FormField>
        <FormField label="Tipo" error={errors.discountType?.message} required>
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
        <FormField label="Desconto" error={errors.discountValue?.message} required>
          {(field) => <DiscountValueInput {...field} {...register("discountValue")} discountType={discountType} />}
        </FormField>
      </div>
      <Controller
        control={control}
        name="active"
        render={({ field }) => (
          <label className="flex items-center justify-between gap-4 rounded-field border border-cream-500 bg-cream-100/60 px-4 py-3">
            <span className="flex flex-col">
              <span className="font-semibold text-forest-900">Disponível para resgate</span>
              <span className="text-[0.9rem] text-ink-muted">Benefícios inativos somem do catálogo do turista.</span>
            </span>
            <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Disponível para resgate" />
          </label>
        )}
      />
      <DialogFooter>
        <Button variant="ghost" onClick={onDone} disabled={save.isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="secondary" loading={save.isPending} loadingText="Salvando…">
          {benefit ? "Salvar benefício" : "Criar benefício"}
        </Button>
      </DialogFooter>
    </form>
  );
}
