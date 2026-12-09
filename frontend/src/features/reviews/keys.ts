export interface MyReviewListParams {
  page: number;
  pageSize: number;
}

export const reviewKeys = {
  all: ["reviews"] as const,
  mine: (params: MyReviewListParams) => [...reviewKeys.all, "mine", params] as const,
  pending: () => [...reviewKeys.all, "pending"] as const,
};
