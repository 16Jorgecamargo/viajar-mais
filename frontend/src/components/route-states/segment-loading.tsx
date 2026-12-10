import { GralhaLoader } from "@/components/ui/gralha-loader";

export function SegmentLoading({ label }: { label: string }) {
  return (
    <div className="flex min-h-[50dvh] items-center justify-center px-5">
      <GralhaLoader label={label} />
    </div>
  );
}
