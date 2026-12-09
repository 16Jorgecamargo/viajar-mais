export const experienceKeys = {
  all: ["experiences"] as const,
  detail: (slug: string) => [...experienceKeys.all, "detail", slug] as const,
};
