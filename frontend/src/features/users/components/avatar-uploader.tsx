"use client";

import { Camera, ImageUp, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-field";
import { errorMessage } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { prepareAvatar, validateAvatarFile, type PreparedAvatar } from "../avatar-image";
import { useAvatarUploadMutation } from "../hooks";

interface AvatarUploaderProps {
  name: string;
  avatarUrl: string | null;
}

export function AvatarUploader({ name, avatarUrl }: AvatarUploaderProps) {
  const inputId = useId();
  const progressId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [prepared, setPrepared] = useState<PreparedAvatar | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const upload = useAvatarUploadMutation();

  useEffect(() => {
    return () => {
      if (prepared) URL.revokeObjectURL(prepared.previewUrl);
    };
  }, [prepared]);

  const discard = () => {
    setPrepared(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const onFile = async (file: File | undefined) => {
    setError(null);
    if (!file) return;
    const invalid = validateAvatarFile(file);
    if (invalid) {
      setError(invalid);
      return;
    }
    setPreparing(true);
    try {
      setPrepared(await prepareAvatar(file));
    } catch {
      setError("Não conseguimos ler essa imagem. Tente outra foto.");
    } finally {
      setPreparing(false);
    }
  };

  const save = () => {
    if (!prepared) return;
    upload.mutate(
      { blob: prepared.blob, fileName: prepared.fileName },
      {
        onSuccess: () => {
          toast.success("Foto atualizada.");
          discard();
        },
        onError: (uploadError) => setError(errorMessage(uploadError)),
      },
    );
  };

  const previewSrc = prepared?.previewUrl ?? avatarUrl;
  const uploading = upload.isPending;

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div className="relative">
        <div className="rounded-full p-1.5 shadow-[0_0_0_1px_var(--color-cream-500),var(--shadow-paper)] paper-light">
          <Avatar name={name} src={previewSrc} size="lg" className="size-32 text-4xl sm:size-36" />
        </div>
        <label
          htmlFor={inputId}
          className={cn(
            "relief-clay absolute bottom-1 right-1 inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-white shadow-[var(--shadow-bevel-clay),0_3px_6px_rgb(96_40_6/0.4)] transition-transform hover:-translate-y-0.5",
            (uploading || preparing) && "pointer-events-none opacity-60",
          )}
        >
          <Camera aria-hidden="true" className="size-5" />
          <span className="sr-only">Escolher nova foto</span>
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={uploading || preparing}
          onChange={(event) => void onFile(event.target.files?.[0])}
        />
      </div>
      {prepared ? (
        <div className="flex w-full flex-col gap-3">
          <p className="text-[0.95rem] text-ink-soft">
            Prévia ajustada para {prepared.width}×{prepared.height} px, {Math.max(1, Math.round(prepared.blob.size / 1024))} KB.
          </p>
          {uploading ? (
            <div className="flex flex-col gap-1.5">
              <div
                role="progressbar"
                aria-labelledby={progressId}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={upload.progress}
                className="h-2.5 overflow-hidden rounded-full bg-cream-300 shadow-[var(--shadow-inset-field)]"
              >
                <div className="relief-moss h-full rounded-full transition-[width] duration-200" style={{ width: `${upload.progress}%` }} />
              </div>
              <p id={progressId} className="text-[0.9rem] text-ink-muted">
                Enviando foto… {upload.progress}%
              </p>
            </div>
          ) : null}
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" size="sm" onClick={save} loading={uploading} loadingText="Enviando…">
              <ImageUp aria-hidden="true" />
              Salvar foto
            </Button>
            <Button variant="ghost" size="sm" onClick={discard} disabled={uploading}>
              <X aria-hidden="true" />
              Descartar
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-[0.92rem] text-ink-muted">{preparing ? "Preparando a imagem…" : "JPEG, PNG ou WebP. Ajustamos o tamanho antes de enviar."}</p>
      )}
      <FormAlert message={error} className="text-left" />
    </div>
  );
}
