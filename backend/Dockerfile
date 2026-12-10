FROM node:22-bookworm-slim AS base
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/
COPY backend/package.json backend/
COPY frontend/package.json frontend/

FROM base AS build
RUN npm ci -w @viajar/contracts -w backend
COPY tsconfig.base.json ./
COPY packages/contracts packages/contracts
COPY backend backend
RUN npm run build -w @viajar/contracts && npm run build -w backend

FROM base AS deps
RUN npm ci --omit=dev -w @viajar/contracts -w backend \
    && mkdir -p backend/node_modules

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production \
    PORT=3333 \
    DATABASE_PATH=data/viajar.sqlite \
    UPLOADS_DIR=uploads
WORKDIR /app
COPY --from=deps /app/package.json ./package.json
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/backend/node_modules ./backend/node_modules
COPY --from=build /app/packages/contracts/package.json ./packages/contracts/package.json
COPY --from=build /app/packages/contracts/dist ./packages/contracts/dist
COPY --from=build /app/backend/package.json ./backend/package.json
COPY --from=build /app/backend/dist ./backend/dist
RUN mkdir -p backend/data backend/uploads && chown -R node:node /app/backend/data /app/backend/uploads
WORKDIR /app/backend
USER node
EXPOSE 3333
VOLUME ["/app/backend/data", "/app/backend/uploads"]
CMD ["sh", "-c", "if [ -z \"$JWT_ACCESS_SECRET\" ]; then [ -s data/.jwt-secret ] || node -e \"process.stdout.write(require('node:crypto').randomBytes(48).toString('hex'))\" > data/.jwt-secret; chmod 600 data/.jwt-secret; export JWT_ACCESS_SECRET=\"$(cat data/.jwt-secret)\"; fi && node dist/database/run-migrations.js && if [ \"${SEED_ON_START:-true}\" = \"true\" ]; then node dist/database/seeds/run-seeds.js > /dev/null; fi && exec node dist/main.js"]
