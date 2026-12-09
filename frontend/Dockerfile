FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci -w @viajar/contracts -w frontend
COPY tsconfig.base.json ./
COPY packages/contracts packages/contracts
COPY frontend frontend
ARG API_INTERNAL_URL=http://backend:3333
ARG NEXT_PUBLIC_NTFY_URL=http://localhost:8080
ENV API_INTERNAL_URL=$API_INTERNAL_URL \
    NEXT_PUBLIC_NTFY_URL=$NEXT_PUBLIC_NTFY_URL \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build -w @viajar/contracts && npm run build -w frontend

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build --chown=node:node /app/frontend/.next/standalone ./
COPY --from=build --chown=node:node /app/frontend/.next/static ./frontend/.next/static
COPY --from=build --chown=node:node /app/frontend/public ./frontend/public
WORKDIR /app/frontend
USER node
EXPOSE 3000
CMD ["node", "server.js"]
