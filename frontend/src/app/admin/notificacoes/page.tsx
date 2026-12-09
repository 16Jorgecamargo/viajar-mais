import type { Metadata } from "next";
import { Suspense } from "react";
import { IllustratedHeader } from "@/components/art/illustrated-header";
import { NotificationCenter, NotificationListSkeleton } from "@/features/notifications/components/notification-center";

export const metadata: Metadata = { title: "Notificações" };

export default function NotificationsPage() {
  return (
    <div className="flex flex-col gap-6">
      <IllustratedHeader variant="admin" title="Notificações" description="Solicitações de parceria, anúncios em análise e avisos da plataforma, tudo em um lugar." />
      <Suspense fallback={<NotificationListSkeleton />}>
        <NotificationCenter />
      </Suspense>
    </div>
  );
}
