FROM oven/bun:1.1.34 AS builder
WORKDIR /app

COPY web/package.json web/bun.lockb* ./
RUN bun install --frozen-lockfile || bun install

COPY web ./
RUN bun run build

FROM oven/bun:1.1.34 AS runner
WORKDIR /app
ENV NODE_ENV=production

# hasil build
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public

# runtime deps
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/bun.lockb* ./bun.lockb
COPY --from=builder /app/node_modules ./node_modules

# OPTIONAL: kalau kamu butuh next.config.* di runtime, copy seluruh web lalu ambil file-nya
# (tapi ini optional, biasanya tidak perlu)
# COPY --from=builder /app ./_web
# RUN sh -lc 'if ls ./_web/next.config.* >/dev/null 2>&1; then cp ./_web/next.config.* ./; fi; rm -rf ./_web'

EXPOSE 3100
CMD ["bun", "run", "start", "--", "-p", "3100"]
