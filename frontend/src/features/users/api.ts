import type {
  AvatarResponse,
  CategoryScope,
  InterestCategory,
  InterestsResponse,
  UpdateInterestsInput,
  UpdateProfileInput,
  UserProfile,
} from "@viajar/contracts";
import { isApiError } from "@/lib/api-error";
import { http } from "@/lib/http";

export async function fetchProfile(): Promise<UserProfile> {
  const { data } = await http.get<UserProfile>("/users/me/profile");
  return data;
}

export async function updateProfile(input: UpdateProfileInput): Promise<UserProfile> {
  const { data } = await http.patch<UserProfile>("/users/me/profile", input);
  return data;
}

export async function uploadAvatar(file: Blob, fileName: string, onProgress?: (percent: number) => void): Promise<AvatarResponse> {
  const form = new FormData();
  form.append("file", file, fileName);
  const { data } = await http.post<AvatarResponse>("/users/me/avatar", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60_000,
    onUploadProgress: (event) => {
      if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });
  return data;
}

export async function fetchInterests(): Promise<InterestCategory[]> {
  const { data } = await http.get<InterestsResponse>("/users/me/interests");
  return data.interests;
}

export async function replaceInterests(input: UpdateInterestsInput): Promise<InterestCategory[]> {
  const { data } = await http.put<InterestsResponse>("/users/me/interests", input);
  return data.interests;
}

export async function fetchCategoryCatalog(scope?: CategoryScope): Promise<InterestCategory[] | null> {
  try {
    const { data } = await http.get<{ data: InterestCategory[] }>("/categories", { params: scope ? { scope } : undefined });
    return Array.isArray(data.data) ? data.data : null;
  } catch (error) {
    if (isApiError(error) && (error.status === 404 || error.status === 405)) return null;
    throw error;
  }
}

export async function exportMyData(): Promise<Blob> {
  const { data } = await http.get<unknown>("/users/me/export");
  return new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
}

export async function deleteMyAccount(): Promise<void> {
  await http.delete("/users/me");
}
