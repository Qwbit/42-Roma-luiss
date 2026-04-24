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
RUN addgroup -g 1001 -S nodejs && adduser -S aisvc -u 1001 -G nodejs
WORKDIR /app
COPY --from=builder --chown=aisvc:nodejs /app/dist ./dist
COPY --from=prod-deps --chown=aisvc:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=aisvc:nodejs /app/package.json ./
USER aisvc
EXPOSE 3005

CMD ["node", "dist/index.js"]
