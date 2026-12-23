# Construction
FROM node:26-bookworm-slim AS build
WORKDIR /app
RUN npm install -g pnpm@12.30.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build

# Execution
FROM node:26-bookworm-slim
WORKDIR /app
RUN npm install -g pnpm@12.30.1
ENV NODE_ENV=production
# Le stockage persistant doit être monté sur /app/data, sinon les flacons sont
# perdus à chaque déploiement.
ENV DATABASE_PATH=/app/data/juice.db
COPY --from=build /app ./
EXPOSE 3000
CMD ["pnpm", "start"]
