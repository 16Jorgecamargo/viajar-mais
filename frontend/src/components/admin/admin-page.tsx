import { Suspense, type ReactNode } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { GralhaLoader } from "@/components/ui/gralha-loader";

interface AdminPageProps {
  title: string;
  description: ReactNode;
  actions?: ReactNode;
  loadingLabel?: string;
  children: ReactNode;
}

export function AdminPage({ title, description, actions, loadingLabel = "Carregando…", children }: AdminPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader variant="admin" title={title} description={description} actions={actions} />
      <Suspense fallback={<GralhaLoader label={loadingLabel} />}>{children}</Suspense>
    </div>
  );
}
