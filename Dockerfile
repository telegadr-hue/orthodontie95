# Image de production pour Render (runtime Docker)

# --- Étape 1 : dépendances. L'image complète contient python3, make et g++,
#     utiles si un module natif (better-sqlite3, sharp) doit être compilé.
FROM node:22-bookworm AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# --- Étape 2 : image finale, légère
FROM node:22-bookworm-slim
ENV NODE_ENV=production \
    PORT=10000 \
    DATA_DIR=/var/data
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Base et images préparées à la construction : démarrage en quelques secondes, même sans disque
RUN node scripts/check.js && node scripts/prebuild.js && mkdir -p /var/data
EXPOSE 10000
HEALTHCHECK --interval=30s --timeout=5s --start-period=120s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||10000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
