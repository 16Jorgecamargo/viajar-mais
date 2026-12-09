"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createReviewSchema, type CreateReviewInput } from "@viajar/contracts";
import { useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError, FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { RatingInput } from "@/components/ui/rating-stars";
import { Textarea } from "@/components/ui/textarea";
import { useCreateReviewMutation } from "@/features/reviews/hooks";
import { isApiError } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { applyApiError } from "@/lib/form-errors";

interface ReviewFormProps {
  reservationCode: string;
  listingName: string;
  onSubmitted?: () => void;
  compact?: boolean;
}

function reviewErrorMessage(error: unknown, fallback: string | null): string | null {
  if (isApiError(error) && error.code === "REVIEW_ALREADY_EXISTS") return "Você já avaliou esta reserva. Sua avaliação aparece em Minhas avaliações.";
  if (isApiError(error) && error.code === "REVIEW_NOT_ALLOWED") return "Esta reserva ainda não pode ser avaliada. A avaliação abre depois que a estadia ou o passeio for concluído.";
  return fallback;
}

export function ReviewForm({ reservationCode, listingName, onSubmitted, compact }: ReviewFormProps) {
  const create = useCreateReviewMutation();
  const ratingErrorId = useId();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<CreateReviewInput>({
    resolver: zodResolver(createReviewSchema),
    defaultValues: { reservationCode, rating: undefined, title: "", comment: "" },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    create.mutate(
      { ...values, title: values.title?.trim() ? values.title.trim() : undefined },
      {
        onSuccess: () => {
          reset({ reservationCode, rating: undefined, title: "", comment: "" });
          onSubmitted?.();
        },
        onError: (error) => setFormError(reviewErrorMessage(error, applyApiError(error, setError, ["rating", "title", "comment"]))),
      },
    );
  });

  return (
    <form noValidate onSubmit={onSubmit} aria-label={`Avaliar ${listingName}`} className={cn("flex flex-col", compact ? "gap-4" : "gap-5")}>
      <FormAlert message={formError} />
      <div className="flex flex-col gap-1">
        <Controller
          control={control}
          name="rating"
          render={({ field }) => (
            <RatingInput
              label={compact ? "Sua nota" : `Que nota você dá para ${listingName}?`}
              value={field.value ?? null}
              onChange={field.onChange}
              invalid={Boolean(errors.rating)}
              describedBy={errors.rating ? ratingErrorId : undefined}
            />
          )}
        />
        <FieldError id={ratingErrorId} message={errors.rating ? "Escolha de 1 a 5 estrelas" : undefined} />
      </div>
      {compact ? null : (
        <FormField label="Título" error={errors.title?.message} hint="Opcional. Um resumo em poucas palavras.">
          {(fieldControl) => <Input {...fieldControl} {...register("title")} maxLength={120} placeholder="Ex.: Café da manhã inesquecível" />}
        </FormField>
      )}
      <FormField label="Como foi?" error={errors.comment?.message} required>
        {(fieldControl) => (
          <Textarea
            {...fieldControl}
            {...register("comment")}
            rows={compact ? 3 : 5}
            maxLength={2000}
            placeholder="Conte o que mais gostou, o que poderia melhorar e dicas para quem vai depois de você."
          />
        )}
      </FormField>
      <div className="flex justify-end">
        <Button type="submit" variant="secondary" loading={create.isPending} loadingText="Publicando…">
          Publicar avaliação
        </Button>
      </div>
    </form>
  );
}
