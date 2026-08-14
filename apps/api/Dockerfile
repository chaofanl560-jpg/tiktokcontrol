FROM node:22-alpine AS build
RUN corepack enable && apk add --no-cache openssl
WORKDIR /workspace
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
COPY packages/douyin-provider/package.json packages/douyin-provider/
RUN pnpm install --frozen-lockfile
COPY prisma ./prisma
COPY packages ./packages
COPY apps/api ./apps/api
RUN pnpm db:generate && pnpm --filter @tiktokcontrol/api build

FROM node:22-alpine AS runtime
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /workspace/package.json ./package.json
COPY --from=build /workspace/node_modules ./node_modules
COPY --from=build /workspace/packages ./packages
COPY --from=build /workspace/apps/api/package.json apps/api/
COPY --from=build /workspace/apps/api/dist apps/api/dist
COPY --from=build /workspace/prisma ./prisma
COPY apps/api/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh
EXPOSE 3000
ENTRYPOINT ["docker-entrypoint.sh"]
