FROM node:18-alpine AS base
WORKDIR /app
COPY package*.json ./
COPY tsconfig.json ./

FROM base AS builder
RUN npm config set fetch-timeout 600000 && npm config set fetch-retry-mintimeout 10000 && npm config set fetch-retry-maxtimeout 60000 && npm ci --prefer-offline --no-audit --progress=false
COPY . .
RUN npm run build

FROM base AS prod-deps
RUN npm config set fetch-timeout 600000 && npm config set fetch-retry-mintimeout 10000 && npm config set fetch-retry-maxtimeout 60000 && npm ci --omit=dev --prefer-offline --no-audit --progress=false

FROM node:18-alpine
RUN addgroup -g 1001 -S nodejs && \
    adduser -S matchmakingsvc -u 1001 -G nodejs
WORKDIR /app
COPY --from=builder --chown=matchmakingsvc:nodejs /app/dist ./dist
COPY --from=prod-deps --chown=matchmakingsvc:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=matchmakingsvc:nodejs /app/package.json ./
USER matchmakingsvc
EXPOSE 3003

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://127.0.0.1:3003/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "dist/index.js"]
