# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy root package files
COPY package*.json ./

# Copy dashboard package files
COPY apps/dashboard/package*.json ./apps/dashboard/

# Install all dependencies at root first
RUN npm install && npm cache clean --force

# Copy all source code
COPY . .

# Install dashboard dependencies
RUN npm --prefix ./apps/dashboard install && npm cache clean --force

# Build the application
RUN npm --prefix ./apps/dashboard run build

# Production stage
FROM nginx:1.27-alpine AS production

WORKDIR /app

# Copy nginx configuration
COPY apps/dashboard/nginx.conf /etc/nginx/nginx.conf

# Copy built assets (nginx user/group already exists in alpine)
COPY --from=builder --chown=nginx:nginx /app/apps/dashboard/dist ./apps/dashboard/dist

# Expose port
EXPOSE 80

# Health check - check if index.html is accessible (use 127.0.0.1 to avoid IPv6 issues)
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD wget --quiet --spider http://127.0.0.1:80/ || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]