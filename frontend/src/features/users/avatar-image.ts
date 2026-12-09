export const AVATAR_ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const AVATAR_MAX_INPUT_BYTES = 15 * 1024 * 1024;
export const AVATAR_MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const AVATAR_MAX_EDGE = 640;

export interface PreparedAvatar {
  blob: Blob;
  fileName: string;
  previewUrl: string;
  width: number;
  height: number;
}

export function validateAvatarFile(file: File): string | null {
  if (!(AVATAR_ACCEPTED_TYPES as readonly string[]).includes(file.type)) return "Escolha uma imagem JPEG, PNG ou WebP.";
  if (file.size > AVATAR_MAX_INPUT_BYTES) return "Essa imagem é grande demais. Escolha uma com até 15 MB.";
  return null;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      return loadImageElement(file);
    }
  }
  return loadImageElement(file);
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable"));
    };
    image.src = url;
  });
}

export async function prepareAvatar(file: File): Promise<PreparedAvatar> {
  const source = await loadBitmap(file);
  const scale = Math.min(1, AVATAR_MAX_EDGE / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, width, height);
  if ("close" in source) source.close();
  let blob = await canvasToBlob(canvas, "image/webp", 0.88);
  let extension = "webp";
  if (!blob || blob.type !== "image/webp") {
    blob = await canvasToBlob(canvas, "image/jpeg", 0.88);
    extension = "jpg";
  }
  if (!blob) throw new Error("encode");
  if (blob.size > AVATAR_MAX_UPLOAD_BYTES) throw new Error("too-large");
  return { blob, fileName: `avatar.${extension}`, previewUrl: URL.createObjectURL(blob), width, height };
}
