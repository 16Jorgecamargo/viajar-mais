"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  cardBrandLabels,
  cardFormSchema,
  parseExpiry,
  savedCardUpdateSchema,
  type CardFormInput,
  type CardFormValues,
  type SavedCardUpdateInput,
  type SavedCardView,
} from "@viajar/contracts";
import { CreditCard, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { applyCardApiError, CardFields, emptyCardForm } from "@/components/payments/card-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { CARD_MASK, formatExpiry } from "@/features/payments/card-format";
import { applyApiError } from "@/lib/form-errors";
import { errorMessage } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { SAVED_CARDS_LIMIT, useCreateSavedCardMutation, useDeleteSavedCardMutation, useRenameSavedCardMutation, useSavedCardsQuery } from "../hooks";

type RenameInput = z.input<typeof savedCardUpdateSchema>;

function emptyToNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.trim() === "" ? null : value;
}

function cardTitle(card: SavedCardView): string {
  return `${cardBrandLabels[card.brand]} ${CARD_MASK} ${card.lastDigits}`;
}

function AddCardForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const mutation = useCreateSavedCardMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<CardFormInput, unknown, CardFormValues>({
    resolver: zodResolver(cardFormSchema),
    defaultValues: { ...emptyCardForm, save: true },
  });

  const submit = form.handleSubmit((values) => {
    const expiry = parseExpiry(values.expiry);
    if (!expiry) return;
    setFormError(null);
    mutation.mutate(
      { holder: values.holder, number: values.number, expMonth: expiry.expMonth, expYear: expiry.expYear, nickname: values.nickname ? values.nickname : null },
      {
        onSuccess: (card) => {
          toast.success(`${cardTitle(card)} salvo.`);
          onDone();
        },
        onError: (error) => setFormError(applyCardApiError(error, form)),
      },
    );
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-label="Novo cartão">
      <FormAlert message={formError} />
      <CardFields form={form} disabled={mutation.isPending} onEdit={() => setFormError(null)} />
      <FormField label="Apelido" error={form.formState.errors.nickname?.message} hint="Opcional. Ex.: Cartão da viagem.">
        {(control) => <Input {...control} {...form.register("nickname")} maxLength={40} autoComplete="off" disabled={mutation.isPending} />}
      </FormField>
      <p className="flex items-start gap-2 text-[0.92rem] text-ink-muted">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-moss-700" />
        O CVV só confere o cartão agora e não é enviado nem guardado.
      </p>
      <DialogFooter>
        <Button variant="ghost" onClick={onCancel} disabled={mutation.isPending}>
          Cancelar
        </Button>
        <Button type="submit" loading={mutation.isPending} loadingText="Salvando…">
          Salvar cartão
        </Button>
      </DialogFooter>
    </form>
  );
}

function RenameCardForm({ card, onDone, onCancel }: { card: SavedCardView; onDone: () => void; onCancel: () => void }) {
  const mutation = useRenameSavedCardMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<RenameInput, unknown, SavedCardUpdateInput>({
    resolver: zodResolver(savedCardUpdateSchema),
    defaultValues: { nickname: card.nickname },
  });

  const submit = form.handleSubmit((values) => {
    setFormError(null);
    mutation.mutate(
      { id: card.id, input: values },
      {
        onSuccess: () => {
          toast.success(values.nickname ? "Apelido atualizado." : "Apelido removido.");
          onDone();
        },
        onError: (error) => setFormError(applyApiError(error, form.setError, ["nickname"])),
      },
    );
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-label={`Apelido de ${cardTitle(card)}`}>
      <FormAlert message={formError} />
      <FormField label="Apelido" error={form.formState.errors.nickname?.message} hint="Deixe em branco para tirar o apelido.">
        {(control) => <Input {...control} {...form.register("nickname", { setValueAs: emptyToNull })} maxLength={40} autoComplete="off" autoFocus />}
      </FormField>
      <DialogFooter>
        <Button variant="ghost" onClick={onCancel} disabled={mutation.isPending}>
          Cancelar
        </Button>
        <Button type="submit" loading={mutation.isPending} loadingText="Salvando…">
          Salvar apelido
        </Button>
      </DialogFooter>
    </form>
  );
}

function SavedCardItem({ card, onRename, onRemove }: { card: SavedCardView; onRename: () => void; onRemove: () => void }) {
  return (
    <li
      className={cn(
        "flex flex-col gap-4 rounded-card border border-cream-500/80 bg-cream-50 p-5 shadow-[var(--shadow-paper)]",
        card.expired && "border-dashed bg-cream-100",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-[0.75rem] bg-forest-900 text-cream-200">
            <CreditCard aria-hidden="true" className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="font-semibold text-forest-900">
              {cardBrandLabels[card.brand]} <span className="font-mono">{CARD_MASK} {card.lastDigits}</span>
            </span>
            {card.nickname ? <span className="truncate font-serif text-[1.05rem] italic text-ink-soft">{card.nickname}</span> : null}
          </div>
        </div>
        {card.expired ? <Badge tone="danger">Vencido</Badge> : null}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.95rem]">
        <dt className="text-ink-muted">Titular</dt>
        <dd className="truncate text-forest-900">{card.holder}</dd>
        <dt className="text-ink-muted">Validade</dt>
        <dd className={cn("font-mono", card.expired ? "text-danger-700" : "text-forest-900")}>{formatExpiry(card.expMonth, card.expYear)}</dd>
      </dl>
      <div className="flex flex-wrap gap-2 border-t border-dashed border-cream-500 pt-3">
        <Button variant="ghost" size="sm" onClick={onRename} aria-label={`Renomear ${cardTitle(card)}`}>
          <Pencil aria-hidden="true" />
          {card.nickname ? "Renomear" : "Dar apelido"}
        </Button>
        <Button variant="ghost" size="sm" onClick={onRemove} aria-label={`Remover ${cardTitle(card)}`} className="text-danger-700 hover:bg-danger-100">
          <Trash2 aria-hidden="true" />
          Remover
        </Button>
      </div>
    </li>
  );
}

function CardsSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
      {Array.from({ length: 2 }, (_, index) => (
        <Skeleton key={index} className="h-44 w-full rounded-card" />
      ))}
    </div>
  );
}

export function SavedCardsSection() {
  const query = useSavedCardsQuery();
  const removeMutation = useDeleteSavedCardMutation();
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState<SavedCardView | null>(null);
  const [removing, setRemoving] = useState<SavedCardView | null>(null);
  const cards = query.data ?? [];
  const atLimit = cards.length >= SAVED_CARDS_LIMIT;

  const confirmRemove = () => {
    if (!removing) return;
    const title = cardTitle(removing);
    removeMutation.mutate(removing.id, {
      onSuccess: () => {
        toast.success(`${title} removido.`);
        setRemoving(null);
      },
      onError: (error) => toast.error(errorMessage(error)),
    });
  };

  let content;
  if (query.isPending) content = <CardsSkeleton />;
  else if (query.isError) content = <QueryError compact error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  else if (cards.length === 0) {
    content = (
      <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-cream-600 bg-cream-50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="font-semibold text-forest-900">Nenhum cartão salvo</p>
          <p className="text-[0.95rem] text-ink-muted">Salve um cartão aqui ou no pagamento de uma reserva para pagar a próxima com um clique.</p>
        </div>
        <Button variant="paper" onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" />
          Adicionar cartão
        </Button>
      </div>
    );
  } else {
    content = (
      <ul className="grid gap-3 sm:grid-cols-2">
        {cards.map((card) => (
          <SavedCardItem key={card.id} card={card} onRename={() => setRenaming(card)} onRemove={() => setRemoving(card)} />
        ))}
      </ul>
    );
  }

  return (
    <section aria-labelledby="saved-cards-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 id="saved-cards-title" className="font-serif text-[1.4rem] font-bold text-forest-900">
            Cartões salvos
          </h2>
          <p className="flex items-start gap-2 text-[0.95rem] text-ink-muted">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-moss-700" />
            <span>
              Guardamos só a bandeira, os 4 últimos dígitos e a validade.
              {query.data ? ` ${cards.length} de ${SAVED_CARDS_LIMIT} cartões.` : ""}
            </span>
          </p>
        </div>
        {cards.length > 0 ? (
          <Button variant="paper" onClick={() => setAdding(true)} disabled={atLimit}>
            <Plus aria-hidden="true" />
            Adicionar cartão
          </Button>
        ) : null}
      </div>
      {atLimit ? (
        <p role="status" className="rounded-field border border-orange-500/45 bg-warning-100 px-4 py-2.5 text-[0.95rem] text-warning-800">
          Você chegou ao limite de {SAVED_CARDS_LIMIT} cartões salvos. Remova um para adicionar outro.
        </p>
      ) : null}
      {content}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Novo cartão</DialogTitle>
            <DialogDescription>Guardamos só a bandeira, os 4 últimos dígitos e a validade. Use 4242 4242 4242 4242 para testar.</DialogDescription>
          </DialogHeader>
          {adding ? <AddCardForm onDone={() => setAdding(false)} onCancel={() => setAdding(false)} /> : null}
        </DialogContent>
      </Dialog>

      <Dialog open={renaming !== null} onOpenChange={(open) => !open && setRenaming(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apelido do cartão</DialogTitle>
            <DialogDescription>{renaming ? `Um nome para reconhecer o ${cardTitle(renaming)} na hora de pagar.` : null}</DialogDescription>
          </DialogHeader>
          {renaming ? <RenameCardForm key={renaming.id} card={renaming} onDone={() => setRenaming(null)} onCancel={() => setRenaming(null)} /> : null}
        </DialogContent>
      </Dialog>

      <Dialog open={removing !== null} onOpenChange={(open) => !open && !removeMutation.isPending && setRemoving(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remover cartão?</DialogTitle>
            <DialogDescription>
              {removing ? `O ${cardTitle(removing)} deixa de aparecer no pagamento. Os pagamentos já feitos com ele continuam no histórico.` : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRemoving(null)} disabled={removeMutation.isPending}>
              Voltar
            </Button>
            <Button variant="destructive" onClick={confirmRemove} loading={removeMutation.isPending} loadingText="Removendo…">
              Remover cartão
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
