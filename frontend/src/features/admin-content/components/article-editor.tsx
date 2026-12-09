"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { articleStatuses, createArticleSchema, slugSchema, type AdminArticle, type CreateArticleInput } from "@viajar/contracts";
import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { SectionCard } from "@/components/admin/section-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormAlert, FormField } from "@/components/ui/form-field";
import { GralhaLoader } from "@/components/ui/gralha-loader";
import { Input } from "@/components/ui/input";
import { QueryError } from "@/components/ui/query-error";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { articleStatusMeta } from "@/components/admin/admin-labels";
import { applyApiError } from "@/lib/form-errors";
import { formatDateTime } from "@/lib/format";
import { useAdminArticleQuery, useCreateArticleMutation, useDeleteArticleMutation, useUpdateArticleMutation } from "../hooks";
import { DestinationPicker } from "./destination-picker";
import { emptyToNull } from "@/components/admin/form-conversions";
import { MarkdownEditor } from "./markdown-editor";

const shape = createArticleSchema.shape;

const articleFormSchema = z.object({
  title: shape.title,
  slug: z
    .string()
    .trim()
    .refine((value) => !value || slugSchema.safeParse(value).success, "Use apenas letras minúsculas, números e hífens"),
  excerpt: shape.excerpt,
  body: shape.body,
  coverImage: z
    .string()
    .trim()
    .max(300, "Use até 300 caracteres")
    .refine((value) => !value || /^(\/|https?:\/\/)/.test(value), "Use um caminho começando com / ou um endereço http(s)"),
  coverAlt: z.string().trim().max(300, "Use até 300 caracteres"),
  status: z.enum(articleStatuses),
  destination: z.object({ id: z.string(), name: z.string() }).nullable(),
});

type ArticleFormValues = z.infer<typeof articleFormSchema>;

const LIST_HREF = "/admin/conteudo?aba=artigos";
const formFields = ["title", "slug", "excerpt", "body", "coverImage", "coverAlt", "status"] as const;

function toFormValues(article: AdminArticle | undefined): ArticleFormValues {
  return {
    title: article?.title ?? "",
    slug: article?.slug ?? "",
    excerpt: article?.excerpt ?? "",
    body: article?.body ?? "",
    coverImage: article?.coverImage ?? "",
    coverAlt: article?.coverAlt ?? "",
    status: (article?.status ?? "draft") as ArticleFormValues["status"],
    destination: article?.destination ? { id: article.destination.id, name: article.destination.name } : null,
  };
}

function toPayload(values: ArticleFormValues): CreateArticleInput {
  return createArticleSchema.parse({
    title: values.title,
    slug: values.slug.trim() || undefined,
    excerpt: values.excerpt,
    body: values.body,
    coverImage: emptyToNull(values.coverImage),
    coverAlt: emptyToNull(values.coverAlt),
    destinationId: values.destination?.id ?? null,
    status: values.status,
  });
}

function CoverPreview({ src, alt }: { src: string; alt: string }) {
  const valid = /^(\/|https?:\/\/)/.test(src.trim());
  if (!valid) return null;
  return (
    <div className="overflow-hidden rounded-field border border-cream-500 bg-cream-200">
      <img src={src.trim()} alt={alt || "Prévia da capa"} className="aspect-[16/9] w-full object-cover" />
    </div>
  );
}

function ArticleForm({ article }: { article?: AdminArticle }) {
  const router = useRouter();
  const create = useCreateArticleMutation();
  const update = useUpdateArticleMutation();
  const remove = useDeleteArticleMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<ArticleFormValues>({ resolver: zodResolver(articleFormSchema), defaultValues: toFormValues(article) });
  const coverImage = useWatch({ control, name: "coverImage" });
  const coverAlt = useWatch({ control, name: "coverAlt" });
  const excerptLength = (useWatch({ control, name: "excerpt" }) ?? "").length;
  const pending = create.isPending || update.isPending;

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    const payload = toPayload(values);
    const onError = (error: unknown) => setFormError(applyApiError(error, setError, formFields));
    if (article) {
      update.mutate(
        { id: article.id, input: payload },
        {
          onSuccess: (saved) => {
            reset(toFormValues(saved));
            toast.success(saved.status === "published" ? "Artigo salvo e publicado no blog." : "Rascunho salvo.");
          },
          onError,
        },
      );
    } else {
      create.mutate(payload, {
        onSuccess: (saved) => {
          toast.success(saved.status === "published" ? "Artigo criado e publicado no blog." : "Rascunho criado.");
          router.push(`/admin/conteudo/artigos/${saved.id}`);
        },
        onError,
      });
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-5">
        <FormAlert message={formError} />
        <SectionCard title="Texto do artigo" description="Escreva em markdown. A pré-visualização mostra como o leitor verá o texto.">
          <FormField label="Título" error={errors.title?.message} required>
            {(field) => <Input {...field} {...register("title")} placeholder="Ex.: Cataratas sem pressa" />}
          </FormField>
          <FormField
            label="Resumo"
            error={errors.excerpt?.message}
            required
            hint="Aparece nos cartões do blog e nos resultados de busca."
            labelAside={<span className={excerptLength > 300 ? "text-[0.9rem] font-medium text-danger-600" : "text-[0.9rem] text-ink-muted"}>{excerptLength}/300</span>}
          >
            {(field) => <Textarea {...field} {...register("excerpt")} rows={2} className="min-h-20" placeholder="Uma ou duas frases que convidem à leitura." />}
          </FormField>
          <FormField label="Corpo" error={errors.body?.message} required>
            {(field) => (
              <Controller
                control={control}
                name="body"
                render={({ field: controller }) => <MarkdownEditor {...field} value={controller.value} onChange={controller.onChange} onBlur={controller.onBlur} />}
              />
            )}
          </FormField>
        </SectionCard>
      </div>
      <div className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-6 xl:self-start">
        <SectionCard title="Publicação" description={article ? `Atualizado em ${formatDateTime(article.updatedAt)}` : "O artigo só aparece no blog quando publicado."}>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <RadioGroup value={field.value} onValueChange={field.onChange} aria-label="Situação do artigo" className="flex flex-col gap-2">
                {articleStatuses.map((status) => (
                  <label key={status} className="flex cursor-pointer items-center gap-3 rounded-field border border-cream-500 bg-cream-100/60 px-3 py-2.5 has-[[data-state=checked]]:border-moss-600 has-[[data-state=checked]]:bg-moss-100/60">
                    <RadioGroupItem value={status} />
                    <span className="flex flex-col">
                      <span className="font-semibold text-forest-900">{articleStatusMeta[status].label}</span>
                      <span className="text-[0.88rem] text-ink-muted">{status === "draft" ? "Visível só para a equipe" : "Aparece no blog para todos"}</span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
            )}
          />
          <div className="flex flex-col gap-2">
            <Button type="submit" variant="secondary" loading={pending} loadingText="Salvando…" disabled={Boolean(article) && !isDirty}>
              {article ? "Salvar alterações" : "Criar artigo"}
            </Button>
            {article ? (
              <Button variant="ghost" className="text-danger-700 hover:bg-danger-100/60" onClick={() => setConfirmDelete(true)}>
                <Trash2 aria-hidden="true" />
                Excluir artigo
              </Button>
            ) : null}
          </div>
        </SectionCard>
        <SectionCard title="Detalhes">
          <FormField label="Endereço (slug)" error={errors.slug?.message} hint={article ? undefined : "Deixe em branco para gerar a partir do título."}>
            {(field) => <Input {...field} {...register("slug")} placeholder="cataratas-sem-pressa" autoCapitalize="none" spellCheck={false} />}
          </FormField>
          <FormField label="Destino relacionado" hint="Opcional. Liga o artigo à página do destino.">
            {(field) => (
              <Controller control={control} name="destination" render={({ field: controller }) => <DestinationPicker {...field} value={controller.value} onChange={controller.onChange} />} />
            )}
          </FormField>
          <FormField label="Imagem de capa" error={errors.coverImage?.message} hint="Caminho como /assets/images/journey/… ou endereço https.">
            {(field) => <Input {...field} {...register("coverImage")} placeholder="/assets/images/journey/story-barreado.webp" spellCheck={false} />}
          </FormField>
          <CoverPreview src={coverImage ?? ""} alt={coverAlt ?? ""} />
          <FormField label="Descrição da capa" error={errors.coverAlt?.message} hint="Texto alternativo para leitores de tela.">
            {(field) => <Input {...field} {...register("coverAlt")} placeholder="O que aparece na imagem" />}
          </FormField>
        </SectionCard>
      </div>
      {article ? (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title="Excluir artigo?"
          description={
            <>
              <strong className="font-semibold text-forest-900">{article.title}</strong> sai do blog e não poderá ser recuperado.
            </>
          }
          confirmLabel="Excluir artigo"
          pendingLabel="Excluindo…"
          pending={remove.isPending}
          onConfirm={() =>
            remove.mutate(article.id, {
              onSuccess: () => {
                setConfirmDelete(false);
                router.push(LIST_HREF);
              },
            })
          }
        />
      ) : null}
    </form>
  );
}

export function ArticleEditorBackLink() {
  return (
    <Link href={LIST_HREF} className={buttonVariants({ variant: "onDark", size: "sm" })}>
      <ArrowLeft aria-hidden="true" />
      Voltar para os artigos
    </Link>
  );
}

export function NewArticleScreen() {
  return <ArticleForm />;
}

export function EditArticleScreen({ id }: { id: string }) {
  const query = useAdminArticleQuery(id);
  if (query.isPending) return <GralhaLoader label="Abrindo artigo…" />;
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 text-[0.95rem] text-ink-muted">
        <Badge tone={articleStatusMeta[query.data.status].tone}>{articleStatusMeta[query.data.status].label}</Badge>
        <span>
          por {query.data.authorName}
          {query.data.publishedAt ? ` · publicado em ${formatDateTime(query.data.publishedAt)}` : ""}
        </span>
      </div>
      <ArticleForm key={query.data.updatedAt} article={query.data} />
    </div>
  );
}
