import type {
  AccommodationInput,
  AmenityList,
  AvailabilityCalendar,
  AvailabilityRangeResult,
  AvailabilityRangeUpdate,
  CategoryList,
  CategoryScope,
  DestinationPage,
  ExperienceInput,
  PartnerAccommodation,
  PartnerAccommodationPage,
  PartnerExperience,
  PartnerExperiencePage,
  PartnerUnit,
  PartnerUnitList,
  Photo,
  PhotoList,
  UnitInput,
  UpdateAccommodationInput,
  UpdateExperienceInput,
  UpdateUnitInput,
} from "@viajar/contracts";
import { http } from "@/lib/http";
import type { ListingKind, ListingListParams } from "./keys";

const listingBase: Record<ListingKind, string> = {
  accommodation: "/partner/accommodations",
  experience: "/partner/experiences",
};

function listParams(params: ListingListParams) {
  return { page: params.page, pageSize: params.pageSize, ...(params.status ? { status: params.status } : {}) };
}

export async function listAccommodations(params: ListingListParams): Promise<PartnerAccommodationPage> {
  const { data } = await http.get<PartnerAccommodationPage>(listingBase.accommodation, { params: listParams(params) });
  return data;
}

export async function getAccommodation(id: string): Promise<PartnerAccommodation> {
  const { data } = await http.get<PartnerAccommodation>(`${listingBase.accommodation}/${id}`);
  return data;
}

export async function createAccommodation(input: AccommodationInput): Promise<PartnerAccommodation> {
  const { data } = await http.post<PartnerAccommodation>(listingBase.accommodation, input);
  return data;
}

export async function updateAccommodation(id: string, input: UpdateAccommodationInput): Promise<PartnerAccommodation> {
  const { data } = await http.patch<PartnerAccommodation>(`${listingBase.accommodation}/${id}`, input);
  return data;
}

export async function setAccommodationAmenities(id: string, amenityIds: string[]): Promise<PartnerAccommodation> {
  const { data } = await http.put<PartnerAccommodation>(`${listingBase.accommodation}/${id}/amenities`, { amenityIds });
  return data;
}

export async function listUnits(accommodationId: string): Promise<PartnerUnitList> {
  const { data } = await http.get<PartnerUnitList>(`${listingBase.accommodation}/${accommodationId}/units`);
  return data;
}

export async function createUnit(accommodationId: string, input: UnitInput): Promise<PartnerUnit> {
  const { data } = await http.post<PartnerUnit>(`${listingBase.accommodation}/${accommodationId}/units`, input);
  return data;
}

export async function updateUnit(accommodationId: string, unitId: string, input: UpdateUnitInput): Promise<PartnerUnit> {
  const { data } = await http.patch<PartnerUnit>(`${listingBase.accommodation}/${accommodationId}/units/${unitId}`, input);
  return data;
}

export async function deleteUnit(accommodationId: string, unitId: string): Promise<void> {
  await http.delete(`${listingBase.accommodation}/${accommodationId}/units/${unitId}`);
}

export async function getUnitAvailability(unitId: string, from: string, to: string): Promise<AvailabilityCalendar> {
  const { data } = await http.get<AvailabilityCalendar>(`/partner/units/${unitId}/availability`, { params: { from, to } });
  return data;
}

export async function updateUnitAvailability(unitId: string, input: AvailabilityRangeUpdate): Promise<AvailabilityRangeResult> {
  const { data } = await http.put<AvailabilityRangeResult>(`/partner/units/${unitId}/availability`, input);
  return data;
}

export async function listExperiences(params: ListingListParams): Promise<PartnerExperiencePage> {
  const { data } = await http.get<PartnerExperiencePage>(listingBase.experience, { params: listParams(params) });
  return data;
}

export async function getExperience(id: string): Promise<PartnerExperience> {
  const { data } = await http.get<PartnerExperience>(`${listingBase.experience}/${id}`);
  return data;
}

export async function createExperience(input: ExperienceInput): Promise<PartnerExperience> {
  const { data } = await http.post<PartnerExperience>(listingBase.experience, input);
  return data;
}

export async function updateExperience(id: string, input: UpdateExperienceInput): Promise<PartnerExperience> {
  const { data } = await http.patch<PartnerExperience>(`${listingBase.experience}/${id}`, input);
  return data;
}

export async function deleteListing(kind: ListingKind, id: string): Promise<void> {
  await http.delete(`${listingBase[kind]}/${id}`);
}

export async function submitListing(kind: ListingKind, id: string): Promise<PartnerAccommodation | PartnerExperience> {
  const { data } = await http.post<PartnerAccommodation | PartnerExperience>(`${listingBase[kind]}/${id}/submit`);
  return data;
}

export async function listPhotos(kind: ListingKind, id: string): Promise<PhotoList> {
  const { data } = await http.get<PhotoList>(`${listingBase[kind]}/${id}/photos`);
  return data;
}

export async function uploadPhoto(kind: ListingKind, id: string, file: File, onProgress: (percent: number) => void): Promise<Photo> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await http.post<Photo>(`${listingBase[kind]}/${id}/photos`, form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
    onUploadProgress: (event) => {
      if (event.total) onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });
  return data;
}

export async function reorderPhotos(kind: ListingKind, id: string, photoIds: string[]): Promise<PhotoList> {
  const { data } = await http.patch<PhotoList>(`${listingBase[kind]}/${id}/photos/order`, { photoIds });
  return data;
}

export async function deletePhoto(kind: ListingKind, id: string, photoId: string): Promise<void> {
  await http.delete(`${listingBase[kind]}/${id}/photos/${photoId}`);
}

export async function listCategories(scope: CategoryScope): Promise<CategoryList> {
  const { data } = await http.get<CategoryList>("/categories", { params: { scope } });
  return data;
}

export async function listAmenities(): Promise<AmenityList> {
  const { data } = await http.get<AmenityList>("/amenities");
  return data;
}

export async function searchDestinations(q: string): Promise<DestinationPage> {
  const { data } = await http.get<DestinationPage>("/destinations", { params: { pageSize: 12, ...(q ? { q } : {}) } });
  return data;
}
