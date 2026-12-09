# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY apps/dashboard/package*.json ./apps/dashboard/

# Install dependencies
RUN npm ci --prefix ./apps/dashboard

# Copy source code
COPY apps/dashboard ./apps/dashboard

# Build the application
RUN npm --prefix ./apps/dashboard run build

# Production stage
FROM nginx:1.27-alpine AS production

WORKDIR /app

# Copy nginx configuration
COPY apps/dashboard/nginx.conf /etc/nginx/nginx.conf

# Create non-root user
RUN addgroup -g 1001 -S nginx && \
    adduser -S nginx -u 1001 -G nginx

# Copy built assets
COPY --from=builder --chown=nginx:nginx /app/apps/dashboard/dist ./apps/dashboard/dist

# Expose port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost:80/health || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]