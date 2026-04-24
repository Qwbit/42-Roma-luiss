# Auth Service Dockerfile
# Multi-stage build for production optimization

FROM node:18-alpine AS base
WORKDIR /app

# Install dependencies for native modules
RUN apk add --no-cache python3 make g++

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Development stage
FROM base AS development
ENV NODE_ENV=development
RUN npm config set fetch-timeout 600000 && npm config set fetch-retry-mintimeout 10000 && npm config set fetch-retry-maxtimeout 60000 && npm ci --prefer-offline --no-audit --progress=false
COPY src/ ./src/
EXPOSE 3001
CMD ["npm", "run", "dev"]

# Build stage
FROM base AS build
RUN npm ci && npm cache clean --force
COPY src/ ./src/
RUN npm run build

# Install only production dependencies for final stage
FROM base AS prod-deps
RUN npm ci --omit=dev && npm cache clean --force

# Production stage
FROM node:18-alpine AS production
WORKDIR /app

# Copy built application (use node user which matches secret file ownership)
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/package*.json ./

# Security: Run as non-root user (use existing node user)
USER node

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:3001/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

EXPOSE 3001
CMD ["node", "dist/index.js"]
