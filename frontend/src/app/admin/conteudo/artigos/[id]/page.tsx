import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { ArticleEditorBackLink, EditArticleScreen } from "@/features/admin-content/components/article-editor";

export const metadata: Metadata = { title: "Editar artigo" };

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdminPage title="Editar artigo" description="As mudanças aparecem no blog assim que você salvar um artigo publicado." actions={<ArticleEditorBackLink />}>
      <EditArticleScreen id={id} />
    </AdminPage>
  );
}
