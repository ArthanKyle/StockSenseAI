# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY src/mastra/package*.json ./src/mastra/

# Install dependencies
RUN npm ci --prefix ./src/mastra

# Copy source code
COPY src/mastra ./src/mastra

# Build the Mastra project
RUN npm --prefix ./src/mastra run build

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

# Copy node_modules from builder
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/src/mastra ./src/mastra

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 4111

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD node -e "require('http').get('http://localhost:4111/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))" || exit 1

# Start Mastra Studio
CMD ["node", "src/mastra/index.ts"]