"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { updateRegionSchema, type Region, type UpdateRegionInput } from "@viajar/contracts";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { applyApiError } from "@/lib/form-errors";
import { pluralize } from "@/lib/format";
import { useRegionsQuery, useUpdateRegionMutation } from "../hooks";

const DESCRIPTION_LIMIT = 3000;
const hexPattern = /^#[0-9a-fA-F]{6}$/;

type FormInput = z.input<typeof updateRegionSchema>;

function outlineViewBox(path: string): string {
  const numbers = (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (numbers.length < 4) return "0 0 100 100";
  const xs = numbers.filter((_, index) => index % 2 === 0);
  const ys = numbers.filter((_, index) => index % 2 === 1);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const width = Math.max(...xs) - minX;
  const height = Math.max(...ys) - minY;
  const pad = Math.max(width, height) * 0.06;
  return `${minX - pad} ${minY - pad} ${width + pad * 2} ${height + pad * 2}`;
}

function RegionOutline({ region }: { region: Region }) {
  return (
    <svg viewBox={outlineViewBox(region.outlinePath)} className="h-16 w-24 shrink-0" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <path d={region.outlinePath} fill={region.color} stroke="#0a3a2c" strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function RegionDialog({ region, onOpenChange }: { region: Region | null; onOpenChange: (open: boolean) => void }) {
  const update = useUpdateRegionMutation();
  const close = (next: boolean) => {
    if (update.isPending) return;
    onOpenChange(next);
  };
  return (
    <Dialog open={region !== null} onOpenChange={close}>
      <DialogContent className="max-w-xl">
        {region ? <RegionForm key={region.code} region={region} update={update} onDone={() => onOpenChange(false)} onCancel={() => close(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

interface RegionFormProps {
  region: Region;
  update: ReturnType<typeof useUpdateRegionMutation>;
  onDone: () => void;
  onCancel: () => void;
}

function RegionForm({ region, update, onDone, onCancel }: RegionFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors },
  } = useForm<FormInput, unknown, UpdateRegionInput>({
    resolver: zodResolver(updateRegionSchema),
    defaultValues: { description: region.description, color: region.color },
  });
  const color = useWatch({ control, name: "color" }) ?? "";
  const description = useWatch({ control, name: "description" }) ?? "";

  const submit = handleSubmit((values) => {
    setFormError(null);
    update.mutate(
      { code: region.code, input: values },
      {
        onSuccess: (updated) => {
          toast.success(`Região ${updated.name} atualizada.`);
          onDone();
        },
        onError: (error) => setFormError(applyApiError(error, setError, ["description", "color"])),
      },
    );
  });

  const validColor = hexPattern.test(color);

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>Editar {region?.name}</DialogTitle>
        <DialogDescription>A descrição aparece no mapa interativo e a cor pinta a região no mapa e nos selos.</DialogDescription>
      </DialogHeader>
      <FormAlert message={formError} />
      <FormField
        label="Descrição"
        required
        error={errors.description?.message}
        labelAside={
          <span className={description.length > DESCRIPTION_LIMIT ? "text-[0.9rem] font-medium text-danger-600" : "text-[0.9rem] text-ink-muted"}>
            {description.length}/{DESCRIPTION_LIMIT}
          </span>
        }
      >
        {(field) => <Textarea {...field} {...register("description")} rows={5} />}
      </FormField>
      <FormField label="Cor" required error={errors.color?.message} hint="Hexadecimal com 6 dígitos, por exemplo #1F6F8B.">
        {(field) => (
          <div className="flex items-center gap-3">
            <input
              type="color"
              aria-label="Escolher cor no seletor"
              value={validColor ? color : "#000000"}
              onChange={(event) => setValue("color", event.target.value, { shouldDirty: true, shouldValidate: true })}
              className="h-12 w-14 shrink-0 cursor-pointer rounded-field border border-cream-600/70 bg-cream-50 p-1"
            />
            <Input {...field} {...register("color")} autoComplete="off" spellCheck={false} className="font-mono" />
          </div>
        )}
      </FormField>
      <div className="flex items-center gap-4 rounded-field border border-cream-500 bg-cream-100 p-3">
        <RegionOutline region={{ ...region, color: validColor ? color : region.color }} />
        <div className="flex flex-col gap-1">
          <span className="text-[0.88rem] font-semibold text-ink-soft">Prévia</span>
          <span className="inline-flex items-center gap-2 text-forest-900">
            <span
              className="size-4 rounded-full border border-forest-900/30"
              style={{ backgroundColor: validColor ? color : region.color }}
              aria-hidden="true"
            />
            {region.name}
          </span>
        </div>
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onCancel} disabled={update.isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="secondary" loading={update.isPending} loadingText="Salvando…">
          Salvar região
        </Button>
      </DialogFooter>
    </form>
  );
}

export function RegionsPanel() {
  const query = useRegionsQuery();
  const [editing, setEditing] = useState<Region | null>(null);

  if (query.isError && !query.data) return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;

  if (query.isPending) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div key={index} className="flex flex-col gap-3 rounded-card border border-cream-500/70 bg-cream-50 p-5">
            <Skeleton className="h-16 w-24" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (query.data.length === 0) {
    return (
      <div className="rounded-card border border-cream-500/80 bg-cream-50 shadow-[var(--shadow-paper)]">
        <EmptyState art="map" title="Nenhuma região cadastrada" description="As regiões turísticas vêm da carga inicial do banco. Rode o seed para criá-las." />
      </div>
    );
  }

  return (
    <>
      <p className="text-[0.98rem] text-ink-soft">As regiões turísticas são fixas; aqui você ajusta o texto e a cor que aparecem no mapa.</p>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {query.data.map((region) => (
          <li key={region.code} className="flex flex-col gap-3 rounded-card border border-cream-500/80 bg-cream-50 p-5 shadow-[var(--shadow-paper)]">
            <div className="flex items-start gap-3">
              <RegionOutline region={region} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <h3 className="font-serif text-[1.2rem] font-bold leading-tight text-forest-900">{region.name}</h3>
                <span className="inline-flex items-center gap-1.5 font-mono text-[0.85rem] text-ink-muted">
                  <span className="size-3 rounded-full border border-forest-900/30" style={{ backgroundColor: region.color }} aria-hidden="true" />
                  {region.color}
                </span>
              </div>
            </div>
            <p className="line-clamp-3 text-[0.95rem] text-ink-soft">{region.description}</p>
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-cream-300 pt-3">
              <span className="text-[0.9rem] text-ink-muted">
                {pluralize(region.destinationCount, "destino", "destinos")} · {region.featuredDestinationCount} em destaque
              </span>
              <Button variant="paper" size="sm" onClick={() => setEditing(region)} aria-label={`Editar região ${region.name}`}>
                <Pencil aria-hidden="true" />
                Editar
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <RegionDialog region={editing} onOpenChange={(open) => !open && setEditing(null)} />
    </>
  );
}
