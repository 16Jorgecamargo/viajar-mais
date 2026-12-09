export const partnerProfileKeys = {
  all: ["partner-profile"] as const,
  profile: () => [...partnerProfileKeys.all, "me"] as const,
};
