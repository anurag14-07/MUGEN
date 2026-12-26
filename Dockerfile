# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS build

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN npm install --global pnpm@12.29.0

WORKDIR /repo

COPY . .
RUN pnpm install --frozen-lockfile --filter @osquest/worker... --ignore-scripts
RUN pnpm --filter @osquest/worker build
RUN pnpm --filter @osquest/worker deploy --prod --prefer-offline --ignore-scripts /out

FROM node:24-bookworm-slim AS runtime

ENV NODE_ENV=production
ENV PORT=8081

WORKDIR /app

COPY --from=build /out ./

USER node
EXPOSE 8081

CMD ["node", "dist/index.js"]
