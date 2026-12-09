# Build stage
FROM node:20-alpine AS builder

# Install libc6-compat for Alpine compatibility
RUN apk add --no-cache libc6-compat

WORKDIR /app

# Copy root package files
COPY package*.json ./
COPY tsconfig.json ./

# Install all dependencies
RUN npm install && npm cache clean --force

# Copy all source code
COPY . .

# Build the Mastra project
RUN npx mastra build

# Production stage
FROM node:20-alpine AS production

# Install libc6-compat for Alpine compatibility
RUN apk add --no-cache libc6-compat

WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

# Copy all necessary files
COPY package*.json ./
COPY tsconfig.json ./
COPY src/mastra ./src/mastra
COPY --from=builder --chown=nodejs:nodejs /app/.mastra/.build ./.mastra/.build
COPY --from=builder --chown=nodejs:nodejs /app/.mastra/output ./.mastra/output
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 4111

# Set environment variables
ENV HOST=0.0.0.0
ENV PORT=4111

# Health check (use 127.0.0.1 to avoid IPv6 issues)
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://127.0.0.1:4111/health || exit 1

# Start Mastra
CMD ["npx", "mastra", "start"]