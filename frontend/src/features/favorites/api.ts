import type { FavoriteIds, FavoriteTarget } from "@viajar/contracts";
import { http } from "@/lib/http";

export async function fetchFavoriteIds(): Promise<FavoriteIds> {
  const { data } = await http.get<FavoriteIds>("/favorites/ids");
  return data;
}

export async function addFavorite(target: FavoriteTarget, id: string): Promise<void> {
  await http.post("/favorites", { target, id });
}

export async function removeFavorite(target: FavoriteTarget, id: string): Promise<void> {
  await http.delete(`/favorites/${target}/${id}`);
}
