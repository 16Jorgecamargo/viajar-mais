"use client";

import { SegmentError } from "@/components/route-states/segment-error";

export default function SegmentErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <SegmentError error={error} reset={reset} homeHref="/explorar" homeLabel="Explorar o Paraná" />;
}
