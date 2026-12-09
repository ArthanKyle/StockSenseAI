# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY apps/api/package*.json ./apps/api/
COPY src/mastra/package*.json ./src/mastra/

# Install dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy source code
COPY apps/api ./apps/api
COPY src/mastra ./src/mastra

# Generate Prisma client
RUN npm --prefix ./apps/api run db:generate

# Remove dev dependencies
RUN npm uninstall --prefix ./apps/api \
    typescript \
    @types/node \
    @types/express \
    @types/jsonwebtoken \
    @types/bcryptjs \
    @types/cors \
    @types/compression \
    @types/node-cron \
    @types/pino-pretty \
    @types/supertest \
    @types/swagger-jsdoc \
    @types/swagger-ui-express \
    prisma \
    vitest \
    @vitest/coverage-v8 \
    supertest \
    @supertest/supertest \
    tsx \
    @types/react \
    @types/react-dom

# Build TypeScript
RUN npm --prefix ./apps/api run build

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copy node_modules from builder
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/src/mastra ./src/mastra
COPY --from=builder --chown=nodejs:nodejs /app/apps/api ./apps/api

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:5000/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))" || exit 1

# Start the API
CMD ["node", "apps/api/dist/index.js"]