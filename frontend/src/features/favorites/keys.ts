export const favoriteKeys = {
  all: ["favorites"] as const,
  ids: () => [...favoriteKeys.all, "ids"] as const,
};
