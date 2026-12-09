import { loadEnv } from '../../config/env.schema';

export const authThrottle = {
  default: {
    limit: () => loadEnv().AUTH_RATE_LIMIT,
    ttl: 60_000,
  },
};
