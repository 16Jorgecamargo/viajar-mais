"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createPromotionSchema, seasons, updatePromotionSchema, type Promotion } from "@viajar/contracts";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { formatDiscount, seasonLabels } from "@/components/admin/admin-labels";
import { isoToLocalInput, localInputToIso } from "@/components/admin/form-conversions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/lib/form-errors";
import { useAdminCouponsQuery, useSavePromotionMutation } from "../hooks";

const NO_COUPON = "__none__";
const shape = createPromotionSchema.shape;

const promotionFormSchema = z
  .object({
    title: shape.title,
    subtitle: shape.subtitle,
    season: z.enum(seasons, { error: "Escolha a temporada" }),
    startsAt: z.string().min(1, "Informe o início"),
    endsAt: z.string().min(1, "Informe o fim"),
    couponId: z.string(),
    active: z.boolean(),
  })
  .refine((values) => !values.startsAt || !values.endsAt || values.endsAt > values.startsAt, { message: "O fim precisa ser depois do início", path: ["endsAt"] });

type PromotionFormValues = z.infer<typeof promotionFormSchema>;
const fieldNames = ["title", "subtitle", "season", "startsAt", "endsAt", "couponId"] as const;

function toFormValues(promotion: Promotion | null): PromotionFormValues {
  return {
    title: promotion?.title ?? "",
    subtitle: promotion?.subtitle ?? "",
    season: promotion?.season ?? "summer",
    startsAt: isoToLocalInput(promotion?.startsAt),
    endsAt: isoToLocalInput(promotion?.endsAt),
    couponId: promotion?.coupon?.id ?? NO_COUPON,
    active: promotion?.active ?? true,
  };
}

interface PromotionFormDialogProps {
  open: boolean;
  promotion: Promotion | null;
  onOpenChange: (open: boolean) => void;
}

export function PromotionFormDialog({ open, promotion, onOpenChange }: PromotionFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">{open ? <PromotionForm promotion={promotion} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function PromotionForm({ promotion, onDone }: { promotion: Promotion | null; onDone: () => void }) {
  const save = useSavePromotionMutation();
  const coupons = useAdminCouponsQuery({ page: 1, pageSize: 50 });
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PromotionFormValues>({ resolver: zodResolver(promotionFormSchema), defaultValues: toFormValues(promotion) });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    const payload = {
      title: values.title,
      subtitle: values.subtitle,
      season: values.season,
      startsAt: localInputToIso(values.startsAt) ?? undefined,
      endsAt: localInputToIso(values.endsAt) ?? undefined,
      couponId: values.couponId === NO_COUPON ? null : values.couponId,
      active: values.active,
    };
    const input = promotion ? updatePromotionSchema.parse(payload) : createPromotionSchema.parse(payload);
    save.mutate(
      { id: promotion?.id, input },
      {
        onSuccess: (saved) => {
          toast.success(promotion ? `Promoção “${saved.title}” atualizada.` : `Promoção “${saved.title}” criada.`);
          onDone();
        },
        onError: (error) => setFormError(applyApiError(error, setError, fieldNames)),
      },
    );
  });

  const couponOptions = coupons.data?.data ?? [];
  const currentCoupon = promotion?.coupon;
  const hasCurrentInList = !currentCoupon || couponOptions.some((coupon) => coupon.id === currentCoupon.id);

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{promotion ? "Editar promoção" : "Nova promoção"}</DialogTitle>
        <DialogDescription>Promoções ativas aparecem na página inicial durante o período escolhido.</DialogDescription>
      </DialogHeader>
      <FormAlert message={formError} />
      <FormField label="Título" error={errors.title?.message} required>
        {(field) => <Input {...field} {...register("title")} placeholder="Inverno no Paraná" />}
      </FormField>
      <FormField label="Texto da promoção" error={errors.subtitle?.message} required>
        {(field) => <Textarea {...field} {...register("subtitle")} rows={3} className="min-h-24" placeholder="Geada no campo, fogo aceso dentro de casa…" />}
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Temporada" error={errors.season?.message} required>
          {(field) => (
            <Controller
              control={control}
              name="season"
              render={({ field: controller }) => (
                <Select value={controller.value} onValueChange={controller.onChange}>
                  <SelectTrigger {...field}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {seasons.map((season) => (
                      <SelectItem key={season} value={season}>
                        {seasonLabels[season]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </FormField>
        <FormField label="Cupom vinculado" error={errors.couponId?.message} hint={coupons.isError ? "Não foi possível carregar os cupons." : undefined}>
          {(field) => (
            <Controller
              control={control}
              name="couponId"
              render={({ field: controller }) => (
                <Select value={controller.value} onValueChange={controller.onChange} disabled={coupons.isPending}>
                  <SelectTrigger {...field}>
                    <SelectValue placeholder={coupons.isPending ? "Carregando cupons…" : "Sem cupom"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_COUPON}>Sem cupom</SelectItem>
                    {!hasCurrentInList && currentCoupon ? (
                      <SelectItem value={currentCoupon.id}>
                        {currentCoupon.code} · {formatDiscount(currentCoupon.discountType, currentCoupon.discountValue)}
                      </SelectItem>
                    ) : null}
                    {couponOptions.map((coupon) => (
                      <SelectItem key={coupon.id} value={coupon.id}>
                        {coupon.code} · {formatDiscount(coupon.discountType, coupon.discountValue)}
                        {coupon.active ? "" : " (inativo)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </FormField>
        <FormField label="Início" error={errors.startsAt?.message} required>
          {(field) => <Input {...field} {...register("startsAt")} type="datetime-local" />}
        </FormField>
        <FormField label="Fim" error={errors.endsAt?.message} required>
          {(field) => <Input {...field} {...register("endsAt")} type="datetime-local" />}
        </FormField>
      </div>
      <Controller
        control={control}
        name="active"
        render={({ field }) => (
          <label className="flex items-center justify-between gap-4 rounded-field border border-cream-500 bg-cream-100/60 px-4 py-3">
            <span className="flex flex-col">
              <span className="font-semibold text-forest-900">Promoção ativa</span>
              <span className="text-[0.9rem] text-ink-muted">Desative para tirar da vitrine sem excluir.</span>
            </span>
            <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Promoção ativa" />
          </label>
        )}
      />
      <DialogFooter>
        <Button variant="ghost" onClick={onDone} disabled={save.isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="secondary" loading={save.isPending} loadingText="Salvando…">
          {promotion ? "Salvar promoção" : "Criar promoção"}
        </Button>
      </DialogFooter>
    </form>
  );
}
