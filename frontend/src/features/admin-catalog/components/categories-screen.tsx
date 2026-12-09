"use client";

import { categoryScopes, type Amenity, type Category, type CategoryScope } from "@viajar/contracts";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { MobileRecord } from "@/components/admin/admin-results";
import { categoryScopeLabels } from "@/components/admin/admin-labels";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { QueryError } from "@/components/ui/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pluralize } from "@/lib/format";
import {
  useAmenitiesQuery,
  useCategoriesQuery,
  useCreateAmenityMutation,
  useCreateCategoryMutation,
  useDeleteAmenityMutation,
  useDeleteCategoryMutation,
  useUpdateAmenityMutation,
  useUpdateCategoryMutation,
} from "../hooks";
import { CatalogItemDialog, type CatalogItemValues } from "./catalog-item-dialog";

type TabValue = CategoryScope | "amenities";
type Item = Category | Amenity;

const tabOrder: TabValue[] = [...categoryScopes, "amenities"];
const tabLabels: Record<TabValue, string> = { ...categoryScopeLabels, amenities: "Comodidades" };

const tabCopy: Record<TabValue, { noun: [string, string]; create: string; emptyTitle: string; emptyDescription: string; usage: string }> = {
  destination: {
    noun: ["categoria", "categorias"],
    create: "Nova categoria",
    emptyTitle: "Nenhuma categoria de destino",
    emptyDescription: "Crie categorias como natureza ou cultura para organizar os destinos do mapa.",
    usage: "Organizam os destinos no mapa e nos filtros públicos.",
  },
  accommodation: {
    noun: ["categoria", "categorias"],
    create: "Nova categoria",
    emptyTitle: "Nenhuma categoria de hospedagem",
    emptyDescription: "Crie tipos como pousada, chalé ou hotel para os parceiros classificarem seus anúncios.",
    usage: "Parceiros escolhem uma destas ao cadastrar uma hospedagem.",
  },
  experience: {
    noun: ["categoria", "categorias"],
    create: "Nova categoria",
    emptyTitle: "Nenhuma categoria de experiência",
    emptyDescription: "Crie categorias como aventura ou gastronomia para classificar as experiências.",
    usage: "Parceiros escolhem uma destas ao cadastrar uma experiência.",
  },
  amenities: {
    noun: ["comodidade", "comodidades"],
    create: "Nova comodidade",
    emptyTitle: "Nenhuma comodidade cadastrada",
    emptyDescription: "Comodidades como Wi-Fi e café da manhã aparecem nos filtros de hospedagem.",
    usage: "Itens que as hospedagens marcam e que viram filtros de busca.",
  },
};

function readTab(value: string | null): TabValue {
  return (tabOrder as readonly string[]).includes(value ?? "") ? (value as TabValue) : "destination";
}

function IconCode({ icon }: { icon: string | null }) {
  if (!icon) return <span className="text-ink-muted">Sem ícone</span>;
  return <code className="w-fit rounded-xs border border-cream-500 bg-cream-200/70 px-1.5 py-0.5 font-mono text-[0.85rem] text-ink-soft">{icon}</code>;
}

export function CategoriesScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = readTab(searchParams.get("aba"));
  const scope = tab === "amenities" ? undefined : tab;
  const categories = useCategoriesQuery(scope);
  const amenities = useAmenitiesQuery();
  const query = tab === "amenities" ? amenities : categories;
  const createCategory = useCreateCategoryMutation();
  const updateCategory = useUpdateCategoryMutation();
  const deleteCategory = useDeleteCategoryMutation();
  const createAmenity = useCreateAmenityMutation();
  const updateAmenity = useUpdateAmenityMutation();
  const deleteAmenity = useDeleteAmenityMutation();
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [removing, setRemoving] = useState<Item | null>(null);
  const copy = tabCopy[tab];

  const changeTab = (value: string) => {
    const next = readTab(value);
    const params = new URLSearchParams(searchParams.toString());
    if (next === "destination") params.delete("aba");
    else params.set("aba", next);
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };

  const rows: Item[] = (query.data ?? []).filter((item) => tab === "amenities" || ("scope" in item && item.scope === tab));
  const saving = createCategory.isPending || updateCategory.isPending || createAmenity.isPending || updateAmenity.isPending;
  const deleting = deleteCategory.isPending || deleteAmenity.isPending;

  const save = (values: CatalogItemValues, handlers: { onError: (error: unknown) => void }) => {
    const isNew = editing === "new";
    const onSuccess = (item: Item) => {
      toast.success(isNew ? `“${item.name}” criada.` : `“${item.name}” atualizada.`);
      setEditing(null);
    };
    if (tab === "amenities") {
      if (isNew) createAmenity.mutate(values, { onSuccess, onError: handlers.onError });
      else if (editing) updateAmenity.mutate({ id: editing.id, input: values }, { onSuccess, onError: handlers.onError });
      return;
    }
    if (isNew) createCategory.mutate({ ...values, scope: tab }, { onSuccess, onError: handlers.onError });
    else if (editing) updateCategory.mutate({ id: editing.id, input: values }, { onSuccess, onError: handlers.onError });
  };

  const remove = () => {
    if (!removing) return;
    const item = removing;
    const options = {
      onSuccess: () => {
        toast.success(`“${item.name}” excluída.`);
        setRemoving(null);
      },
      onError: () => setRemoving(null),
    };
    if (tab === "amenities") deleteAmenity.mutate(item.id, options);
    else deleteCategory.mutate(item.id, options);
  };

  const columns: DataTableColumn<Item>[] = [
    { id: "name", header: "Nome", cell: (item) => <span className="font-semibold text-forest-900">{item.name}</span> },
    { id: "slug", header: "Identificador", cell: (item) => <span className="font-mono text-[0.9rem] text-ink-soft">{item.slug}</span> },
    { id: "icon", header: "Ícone", cell: (item) => <IconCode icon={item.icon} /> },
    {
      id: "actions",
      header: <span className="sr-only">Ações</span>,
      align: "end",
      cell: (item) => (
        <div className="flex justify-end gap-1">
          <IconButton label={`Editar ${item.name}`} onClick={() => setEditing(item)}>
            <Pencil />
          </IconButton>
          <IconButton label={`Excluir ${item.name}`} onClick={() => setRemoving(item)} className="text-danger-600 hover:bg-danger-100">
            <Trash2 />
          </IconButton>
        </div>
      ),
    },
  ];

  let body;
  if (query.isError && !query.data) {
    body = <QueryError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  } else if (!query.isPending && rows.length === 0) {
    body = (
      <div className="rounded-card border border-cream-500/80 bg-cream-50 shadow-[var(--shadow-paper)]">
        <EmptyState
          art="compass"
          title={copy.emptyTitle}
          description={copy.emptyDescription}
          action={
            <Button variant="secondary" onClick={() => setEditing("new")}>
              <Plus aria-hidden="true" />
              {copy.create}
            </Button>
          }
        />
      </div>
    );
  } else {
    body = (
      <>
        <div className="hidden md:block">
          <DataTable columns={columns} rows={rows} getRowId={(item) => item.id} caption={tabLabels[tab]} loading={query.isPending} loadingRows={6} />
        </div>
        {query.isPending ? (
          <div className="flex flex-col gap-3 md:hidden" aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-20 w-full rounded-card" />
            ))}
          </div>
        ) : (
          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((item) => (
              <li key={item.id}>
                <MobileRecord>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="font-semibold text-forest-900">{item.name}</p>
                      <p className="truncate font-mono text-[0.88rem] text-ink-muted">{item.slug}</p>
                      <IconCode icon={item.icon} />
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <IconButton label={`Editar ${item.name}`} onClick={() => setEditing(item)}>
                        <Pencil />
                      </IconButton>
                      <IconButton label={`Excluir ${item.name}`} onClick={() => setRemoving(item)} className="text-danger-600 hover:bg-danger-100">
                        <Trash2 />
                      </IconButton>
                    </div>
                  </div>
                </MobileRecord>
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }

  const editingItem = editing && editing !== "new" ? editing : null;

  return (
    <div className="flex flex-col gap-5">
      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList aria-label="Tipo de cadastro">
          {tabOrder.map((value) => (
            <TabsTrigger key={value} value={value}>
              {tabLabels[value]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <p className="text-[0.98rem] text-ink-soft">{copy.usage}</p>
          <p className="text-[0.92rem] text-ink-muted" aria-live="polite">
            {query.data ? pluralize(rows.length, copy.noun[0], copy.noun[1]) : " "}
          </p>
        </div>
        <Button variant="secondary" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          {copy.create}
        </Button>
      </div>
      {body}
      <CatalogItemDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing === "new" ? copy.create : `Editar ${editingItem?.name ?? ""}`}
        description={tab === "amenities" ? "Comodidades aparecem nos anúncios e nos filtros de hospedagem." : `Categoria usada em ${tabLabels[tab].toLowerCase()}.`}
        submitLabel={editing === "new" ? "Criar" : "Salvar alterações"}
        initial={editingItem ? { name: editingItem.name, slug: editingItem.slug, icon: editingItem.icon } : null}
        pending={saving}
        onSubmit={save}
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={tab === "amenities" ? "Excluir comodidade" : "Excluir categoria"}
        description={
          <p>
            <strong className="font-semibold text-forest-900">{removing?.name}</strong> deixará de aparecer nos filtros e cadastros. Se estiver em uso por anúncios, a exclusão será bloqueada.
          </p>
        }
        confirmLabel="Excluir"
        pendingLabel="Excluindo…"
        pending={deleting}
        onConfirm={remove}
      />
    </div>
  );
}
