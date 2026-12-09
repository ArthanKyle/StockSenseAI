# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY apps/api/package*.json ./apps/api/

# Install all dependencies first
RUN npm install && npm cache clean --force

# Copy source code
COPY apps/api ./apps/api
COPY src/mastra ./src/mastra

# Generate Prisma client
RUN npm --prefix ./apps/api run db:generate

# Build TypeScript
RUN npm --prefix ./apps/api run build

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

# Copy all necessary files
COPY apps/api ./apps/api
COPY src/mastra ./src/mastra
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/apps/api/dist ./apps/api/dist

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=15s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost:5000/health || exit 1

# Start the API
CMD ["node", "apps/api/dist/index.js"]