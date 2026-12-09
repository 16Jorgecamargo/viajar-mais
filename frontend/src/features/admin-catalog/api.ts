import type {
  AdminDestination,
  Amenity,
  AmenityList,
  Category,
  CategoryList,
  CategoryScope,
  CreateAmenityInput,
  CreateCategoryInput,
  CreateDestinationInput,
  DestinationPage,
  Photo,
  PhotoList,
  PointOfInterest,
  PointOfInterestInput,
  Region,
  RegionList,
  UpdateAmenityInput,
  UpdateCategoryInput,
  UpdateDestinationInput,
  UpdatePointOfInterestInput,
  UpdateRegionInput,
} from "@viajar/contracts";
import { http } from "@/lib/http";
import type { AdminDestinationListParams } from "./keys";

export async function listDestinations(params: AdminDestinationListParams): Promise<DestinationPage> {
  const { data } = await http.get<DestinationPage>("/admin/destinations", {
    params: {
      page: params.page,
      pageSize: params.pageSize,
      ...(params.q ? { q: params.q } : {}),
      ...(params.region ? { region: params.region } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.featured !== undefined ? { featured: String(params.featured) } : {}),
      ...(params.category ? { category: params.category } : {}),
    },
  });
  return data;
}

export async function getDestination(id: string): Promise<AdminDestination> {
  const { data } = await http.get<AdminDestination>(`/admin/destinations/${id}`);
  return data;
}

export async function createDestination(input: CreateDestinationInput): Promise<AdminDestination> {
  const { data } = await http.post<AdminDestination>("/admin/destinations", input);
  return data;
}

export async function updateDestination(id: string, input: UpdateDestinationInput): Promise<AdminDestination> {
  const { data } = await http.patch<AdminDestination>(`/admin/destinations/${id}`, input);
  return data;
}

export async function setDestinationPublished(id: string, published: boolean): Promise<AdminDestination> {
  const { data } = await http.post<AdminDestination>(`/admin/destinations/${id}/${published ? "publish" : "unpublish"}`);
  return data;
}

export async function setDestinationFeatured(id: string, featured: boolean): Promise<AdminDestination> {
  const { data } = await http.post<AdminDestination>(`/admin/destinations/${id}/feature`, { featured });
  return data;
}

export async function uploadDestinationPhoto(id: string, file: File, alt: string, onProgress?: (percent: number) => void): Promise<Photo> {
  const form = new FormData();
  form.append("file", file, file.name);
  if (alt) form.append("alt", alt);
  const { data } = await http.post<Photo>(`/admin/destinations/${id}/photos`, form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60_000,
    onUploadProgress: (event) => {
      if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });
  return data;
}

export async function reorderDestinationPhotos(id: string, photoIds: string[]): Promise<PhotoList> {
  const { data } = await http.patch<PhotoList>(`/admin/destinations/${id}/photos/order`, { photoIds });
  return data;
}

export async function deleteDestinationPhoto(id: string, photoId: string): Promise<void> {
  await http.delete(`/admin/destinations/${id}/photos/${photoId}`);
}

export async function createPoint(id: string, input: PointOfInterestInput): Promise<PointOfInterest> {
  const { data } = await http.post<PointOfInterest>(`/admin/destinations/${id}/points`, input);
  return data;
}

export async function updatePoint(id: string, pointId: string, input: UpdatePointOfInterestInput): Promise<PointOfInterest> {
  const { data } = await http.patch<PointOfInterest>(`/admin/destinations/${id}/points/${pointId}`, input);
  return data;
}

export async function deletePoint(id: string, pointId: string): Promise<void> {
  await http.delete(`/admin/destinations/${id}/points/${pointId}`);
}

export async function listRegions(): Promise<Region[]> {
  const { data } = await http.get<RegionList>("/admin/regions");
  return data.data;
}

export async function updateRegion(code: string, input: UpdateRegionInput): Promise<Region> {
  const { data } = await http.patch<Region>(`/admin/regions/${code}`, input);
  return data;
}

export async function listCategories(scope?: CategoryScope): Promise<Category[]> {
  const { data } = await http.get<CategoryList>("/admin/categories", { params: scope ? { scope } : {} });
  return data.data;
}

export async function createCategory(input: CreateCategoryInput): Promise<Category> {
  const { data } = await http.post<Category>("/admin/categories", input);
  return data;
}

export async function updateCategory(id: string, input: UpdateCategoryInput): Promise<Category> {
  const { data } = await http.patch<Category>(`/admin/categories/${id}`, input);
  return data;
}

export async function deleteCategory(id: string): Promise<void> {
  await http.delete(`/admin/categories/${id}`);
}

export async function listAmenities(): Promise<Amenity[]> {
  const { data } = await http.get<AmenityList>("/admin/amenities");
  return data.data;
}

export async function createAmenity(input: CreateAmenityInput): Promise<Amenity> {
  const { data } = await http.post<Amenity>("/admin/amenities", input);
  return data;
}

export async function updateAmenity(id: string, input: UpdateAmenityInput): Promise<Amenity> {
  const { data } = await http.patch<Amenity>(`/admin/amenities/${id}`, input);
  return data;
}

export async function deleteAmenity(id: string): Promise<void> {
  await http.delete(`/admin/amenities/${id}`);
}
