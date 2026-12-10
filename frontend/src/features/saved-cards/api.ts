import type { SavedCardInput, SavedCardList, SavedCardUpdateInput, SavedCardView } from "@viajar/contracts";
import { http } from "@/lib/http";

export async function listSavedCards(): Promise<SavedCardView[]> {
  const { data } = await http.get<SavedCardList>("/users/me/cards");
  return data.items;
}

export async function createSavedCard(input: SavedCardInput): Promise<SavedCardView> {
  const { data } = await http.post<SavedCardView>("/users/me/cards", input);
  return data;
}

export async function updateSavedCard(id: string, input: SavedCardUpdateInput): Promise<SavedCardView> {
  const { data } = await http.patch<SavedCardView>(`/users/me/cards/${id}`, input);
  return data;
}

export async function deleteSavedCard(id: string): Promise<void> {
  await http.delete(`/users/me/cards/${id}`);
}
