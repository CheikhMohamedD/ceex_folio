# syntax=docker/dockerfile:1
# Images de production, construites par .github/workflows/deploy.yml et jamais sur le serveur :
#   site     le site, réduit aux fichiers dont il a besoin (sortie « standalone » de Next.js)
#   migrate  la commande Prisma et les migrations, lancée une fois avant chaque nouvelle version
FROM node:24-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
WORKDIR /app
# `npm ci` génère aussi le client Prisma (postinstall) : il lui faut le schéma.
COPY package.json package-lock.json .npmrc prisma.config.ts ./
COPY prisma ./prisma
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM deps AS build
COPY . .
# Lues à la construction et inscrites dans les pages : publiques par nature, jamais un secret.
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_TURNSTILE_SITE_KEY=$NEXT_PUBLIC_TURNSTILE_SITE_KEY \
    NEXT_OUTPUT=standalone
RUN test -n "$NEXT_PUBLIC_SITE_URL" || (echo "NEXT_PUBLIC_SITE_URL manque" >&2; exit 1)
RUN npm run build

FROM base AS migrate
WORKDIR /migrate
ENV NODE_ENV=production
# Le moteur de migration de Prisma a besoin d'OpenSSL, absent de l'image allégée.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
COPY package.json ./site.json
COPY deploy/migrate/package.json deploy/migrate/package-lock.json ./
# Une seule version de Prisma dans le projet : sinon la construction s'arrête ici.
RUN node -e 'const s=require("./site.json").devDependencies.prisma,m=require("./package.json").dependencies.prisma;if(s!==m){console.error(`Prisma ${s} dans package.json, ${m} dans deploy/migrate`);process.exit(1)}'
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY prisma.config.ts ./
COPY prisma ./prisma
USER node
CMD ["node_modules/.bin/prisma", "migrate", "deploy"]

FROM base AS site
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=4 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/robots.txt').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "server.js"]
