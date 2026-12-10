export const savedCardKeys = {
  all: ["saved-cards"] as const,
  list: () => [...savedCardKeys.all, "list"] as const,
};
