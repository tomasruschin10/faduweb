FROM node:20.16.0-slim AS builder

WORKDIR /app

# PUBLIC_* vars must be baked into the bundle at build time by Vite.
# Declare as ARG so `docker build --build-arg` can inject them,
# then promote to ENV so pnpm build (and import.meta.env) can see them.
ARG PUBLIC_AMPLITUDE_WEB_KEY
ENV PUBLIC_AMPLITUDE_WEB_KEY=$PUBLIC_AMPLITUDE_WEB_KEY

# Install pnpm via corepack and prepare
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && corepack prepare pnpm@9.6.0 --activate

# Copy sources and build
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build

FROM node:20.16.0-slim AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4321

# Install only production deps
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && corepack prepare pnpm@9.6.0 --activate \
  && pnpm install --frozen-lockfile --prod

# Copy built output
COPY --from=builder /app/dist ./dist

EXPOSE 4321

CMD ["node", "dist/server/entry.mjs"]
