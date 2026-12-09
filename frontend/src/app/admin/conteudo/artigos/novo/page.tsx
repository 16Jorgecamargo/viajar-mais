import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { ArticleEditorBackLink, NewArticleScreen } from "@/features/admin-content/components/article-editor";

export const metadata: Metadata = { title: "Novo artigo" };

export default function NewArticlePage() {
  return (
    <AdminPage title="Novo artigo" description="Escreva com calma: o artigo fica como rascunho até você publicar." actions={<ArticleEditorBackLink />}>
      <NewArticleScreen />
    </AdminPage>
  );
}
