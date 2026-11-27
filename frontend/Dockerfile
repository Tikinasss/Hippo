# Interface Next.js (sortie « standalone » : image légère sans node_modules complet)
# La configuration (adresse de l'API, secrets, comptes) est lue au démarrage, pas à la construction :
# aucun secret n'est inscrit dans l'image.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 HIPPO_USERS_FILE=/app/config/users.json
RUN addgroup -S hippo && adduser -S hippo -G hippo && mkdir -p /app/config && chown hippo:hippo /app/config
COPY --from=build --chown=hippo:hippo /app/.next/standalone ./
COPY --from=build --chown=hippo:hippo /app/.next/static ./.next/static
COPY --from=build --chown=hippo:hippo /app/public ./public
COPY --from=build --chown=hippo:hippo /app/scripts ./scripts
USER hippo
EXPOSE 3000
CMD ["node", "server.js"]
