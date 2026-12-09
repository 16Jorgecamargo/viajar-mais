import type { Metadata } from "next";
import { DestinationEditor } from "@/features/admin-catalog/components/destination-editor";

export const metadata: Metadata = { title: "Editar destino" };

export default async function AdminDestinationEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DestinationEditor id={id} />;
}
