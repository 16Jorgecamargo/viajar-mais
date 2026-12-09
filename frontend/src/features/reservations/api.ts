import type {
  AccommodationDetail,
  ExperienceDetail,
  AvailabilityCalendar,
  CancelReservationInput,
  CancellationPreview,
  ChangeReservationInput,
  CreateReservationInput,
  Paginated,
  PayReservationInput,
  PaymentResult,
  QuoteRequest,
  QuoteResponse,
  ReceiptView,
  ReservationDetail,
  ReservationSummary,
} from "@viajar/contracts";
import { http } from "@/lib/http";
import type { AvailabilityParams, ReservationListParams } from "./keys";

export async function fetchAvailability({ slug, unitId, from, to }: AvailabilityParams): Promise<AvailabilityCalendar> {
  const { data } = await http.get<AvailabilityCalendar>(`/accommodations/${encodeURIComponent(slug)}/availability`, { params: { unitId, from, to } });
  return data;
}

export async function requestQuote(input: QuoteRequest): Promise<QuoteResponse> {
  const { data } = await http.post<QuoteResponse>("/reservations/quote", input);
  return data;
}

export async function createReservation(input: CreateReservationInput): Promise<ReservationDetail> {
  const { data } = await http.post<ReservationDetail>("/reservations", input);
  return data;
}

export async function listReservations(params: ReservationListParams): Promise<Paginated<ReservationSummary>> {
  const { data } = await http.get<Paginated<ReservationSummary>>("/reservations", {
    params: {
      page: params.page,
      pageSize: params.pageSize,
      ...(params.status ? { status: params.status } : {}),
      ...(params.kind ? { kind: params.kind } : {}),
    },
  });
  return data;
}

export async function fetchReservation(code: string): Promise<ReservationDetail> {
  const { data } = await http.get<ReservationDetail>(`/reservations/${encodeURIComponent(code)}`);
  return data;
}

export async function fetchCancellationPreview(code: string): Promise<CancellationPreview> {
  const { data } = await http.get<CancellationPreview>(`/reservations/${encodeURIComponent(code)}/cancellation-preview`);
  return data;
}

export async function cancelReservation(code: string, input: CancelReservationInput): Promise<ReservationDetail> {
  const { data } = await http.post<ReservationDetail>(`/reservations/${encodeURIComponent(code)}/cancel`, input);
  return data;
}

export async function changeReservation(code: string, input: ChangeReservationInput): Promise<ReservationDetail> {
  const { data } = await http.patch<ReservationDetail>(`/reservations/${encodeURIComponent(code)}/change`, input);
  return data;
}

export async function payReservation(code: string, input: PayReservationInput): Promise<PaymentResult> {
  const { data } = await http.post<PaymentResult>(`/reservations/${encodeURIComponent(code)}/pay`, input);
  return data;
}

export async function fetchReceipt(code: string): Promise<ReceiptView> {
  const { data } = await http.get<ReceiptView>(`/reservations/${encodeURIComponent(code)}/receipt`);
  return data;
}

export async function fetchExperienceSessions(slug: string): Promise<ExperienceDetail["sessions"]> {
  const { data } = await http.get<ExperienceDetail>(`/experiences/${encodeURIComponent(slug)}`);
  return data.sessions;
}

export async function fetchAccommodationUnits(slug: string): Promise<AccommodationDetail["units"]> {
  const { data } = await http.get<AccommodationDetail>(`/accommodations/${encodeURIComponent(slug)}`);
  return data.units;
}
