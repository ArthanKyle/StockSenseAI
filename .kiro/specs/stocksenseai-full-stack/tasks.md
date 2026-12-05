# Implementation Plan: StockSenseAI Full-Stack

## Overview

This implementation plan covers the complete full-stack implementation for StockSenseAI, organized in vertical feature slices: Schema/Validation → Implementation → Unit/Integration Tests → Atomic Commit Checkpoint. The implementation uses TypeScript for the API, Mastra, and Dashboard layers, and Python for the ML Service.

## Tasks

### 1. API Layer - Schema and Validation Foundation

- [x] 1.1 Create shared Zod validation schemas
  - Create `apps/api/src/schemas/index.ts` exporting ProductSchema, ProductUpdateSchema, SaleSchema, SaleItemSchema, AlertSchema, ForecastSchema, UserSchema, BusinessSchema, RegisterSchema, LoginSchema, AIQuestionSchema
  - Ensure all schemas include `businessId` as first field where business relationships are required
  - Use `.optional()` for optional fields
  - _Requirements: 1.1, 1.2, 1.4, 1.5, 1.7, 1.8_

- [x] 1.2 Implement validation middleware
  - Create `apps/api/src/middleware/validate.ts` with `validate<T>(schema: z.ZodType<T>, source: 'body' | 'query' | 'params')` function
  - Implement safeParse, assign validated data to req[source], return 400 with flattened errors on failure
  - Export the middleware from the file
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 1.3 Write unit tests for validation middleware
  - Test valid data passes validation and calls next()
  - Test invalid data returns 400 with correct error format
  - Test all three sources: body, query, params
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 1.4 Create error handling utilities
  - Create `apps/api/src/lib/errors.ts` with AppError class and helper functions (NotFoundError, UnauthorizedError, ForbiddenError, ValidationError, InternalError)
  - Create `apps/api/src/middleware/asyncHandler.ts` for wrapping async route handlers
  - _Requirements: 4.1, 4.2_

- [x] 1.5 Write unit tests for error utilities
  - Test AppError class and all helper functions
  - Test asyncHandler catches rejections and passes to next()
  - _Requirements: 4.1, 4.2_

### 2. API Layer - Logging and Error Middleware

- [x] 2.1 Implement structured logging with Pino
  - Create `apps/api/src/lib/logger.ts` exporting pino instance
  - Configure LOG_LEVEL environment variable with default "info"
  - Use JSON format with timestamp, level, service (hardcoded "api"), message, context fields
  - Log error objects (not strings) in catch blocks
  - In non-production, use pino-pretty for human-readable output
  - _Requirements: 3.1, 3.2, 3.3, 3.5, 3.6, 3.7_

- [x] 2.2 Write unit tests for logger
  - Test log output contains required fields (timestamp, level, service, message)
  - Test error logging uses error object, not string
  - Test service field equals "api"
  - _Requirements: 3.2, 3.3, 3.5, 3.6_

- [x] 2.3 Implement global error handling middleware
  - Create `apps/api/src/middleware/error.ts`
  - Log errors with full context using logger
  - Return 500 with generic message in production
  - Include stack trace in development mode
  - Handle Error, TypeError, ReferenceError, SyntaxError, and unhandled promise rejections
  - Register after all routes in index.ts
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [x] 2.4 Write unit tests for error middleware
  - Test unknown errors return 500 with generic message
  - Test AppError returns correct status code
  - Test production mode hides internal details
  - Test development mode includes stack trace
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 2.5 Checkpoint - API validation and error handling
  - Ensure all tests pass, ask the user if questions arise.

### 3. API Layer - Cache and RBAC Middleware

- [-] 3.1 Implement Redis cache-aside middleware
  - Create `apps/api/src/middleware/cache.ts`
  - Implement cache key format: `cache:{businessId}:{httpMethod}:{routePath}:{serializedQueryParams}`
  - Configurable TTL (1-86400 seconds, default 300)
  - Return cached data without DB queries on cache hit
  - Query DB and cache result on cache miss
  - Graceful fallback on 3 consecutive Redis failures or 2000ms timeout
  - Invalidate cache on POST/PUT/PATCH/DELETE
  - Include businessId for tenant isolation
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

- [ ]* 3.2 Write unit tests for cache middleware
  - Test cache hit returns cached data without DB call
  - Test cache miss queries DB and caches result
  - Test Redis fallback on failures
  - Test cache key includes businessId
  - Test cache invalidation on write operations
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.6, 5.7_

- [-] 3.3 Enhance RBAC middleware
  - Enhance existing `apps/api/src/middleware/auth.ts`
  - STAFF: only GET requests to /api/products, /api/sales, /api/alerts, /api/dashboard/stats
  - MANAGER: GET, POST, PUT on products/sales/alerts, NOT /api/ai
  - OWNER: full access to all endpoints
  - Verify user belongs to business via businessId verification
  - Return 403 with JSON: `{ error: 'Insufficient permissions' }`
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ]* 3.4 Write unit tests for RBAC middleware
  - Test STAFF role restrictions
  - Test MANAGER role restrictions
  - Test OWNER role full access
  - Test business ID verification for tenant isolation
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [~] 3.5 Checkpoint - Cache and RBAC complete
  - Ensure all tests pass, ask the user if questions arise.

### 4. API Layer - Forecast and Internal Endpoints

- [-] 4.1 Implement Forecast API endpoint
  - Create/update route at GET /api/forecast/:productId
  - Validate product ownership via businessId
  - Return 400 if fewer than 30 days of sales history
  - Call ML service /forecast endpoint with 10 second timeout
  - Store predictions in Forecast table, overwriting existing
  - Return 503 if ML service fails
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

- [-] 4.2 Implement Internal Sales History endpoint
  - Create route at GET /internal/sales-history/:productId
  - Protect with X-Internal-Api-Key header validation
  - Return JSON array with productId, saleDate (ISO 8601), quantity
  - Return 404 if product not found
  - Default time limit: last 90 days
  - Accept optional ?days=<number> query parameter
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

- [ ]* 4.3 Write integration tests for forecast endpoint
  - Test successful forecast request returns 7-day predictions
  - Test insufficient data returns 400
  - Test ML service unavailable returns 503
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

- [ ]* 4.4 Write integration tests for internal sales endpoint
  - Test authentication with valid API key
  - Test missing API key returns 401
  - Test invalid product returns 404
  - Test default 90-day and custom day ranges
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

- [~] 4.5 Implement API Documentation
  - Install swagger-ui-express and swagger-jsdoc
  - Mount Swagger UI at /api/docs
  - Generate OpenAPI spec from route definitions
  - Use Bearer Auth as security scheme
  - Make docs accessible without authentication
  - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7_

- [~] 4.6 Checkpoint - API endpoints complete
  - Ensure all tests pass, ask the user if questions arise.

### 5. ML Service - Pydantic Models and Endpoints

- [-] 5.1 Set up ML Service project structure
  - Create `apps/ml-service/` directory if not exists
  - Set up FastAPI application with Pydantic v2
  - Install required dependencies (fastapi, uvicorn, pydantic v2, numpy, pandas)
  - Create pytest configuration with coverage
  - _Requirements: 10.1_

- [-] 5.2 Create Pydantic v2 models
  - Create models for request/response: SaleRecord, ForecastRequest, ForecastResult, StockAnalysisRequest, StockAnalysisResult
  - Use explicit type annotations
  - Use default values for optional fields
  - Configure str_strip_whitespace
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [~] 5.3 Implement /forecast endpoint
  - Create POST /forecast endpoint
  - Accept productId and salesHistory array
  - Calculate 7-day forecast using moving average
  - Return confidence scores
  - Implement validation error handling returning 422 with errors field
  - _Requirements: 9.1, 10.2_

- [~] 5.4 Implement /analyze-stock endpoint
  - Create POST /analyze-stock endpoint
  - Accept productId and optional dateRange
  - Calculate daysOfStockRemaining, turnoverRate, restockPriority
  - HIGH priority if days < 7, MEDIUM if 7-14, LOW if > 14
  - Return best-effort with confidence warnings when data insufficient
  - _Requirements: 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

- [~] 5.5 Implement deterministic fallback
  - Try importing numpy first
  - On failure, use Python statistics module
  - Use fixed random seed for determinism
  - Log WARNING with "fallback activated" when using fallback
  - Handle <20 data points using all available data
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [ ]* 5.6 Write unit tests for ML service models
  - Test Pydantic validation on request models
  - Test 422 response on validation errors
  - Test default values for optional fields
  - _Requirements: 10.2, 10.3, 10.4_

- [ ]* 5.7 Write unit tests for forecast endpoint
  - Test successful forecast returns 7 days
  - Test insufficient data returns warning
  - Test fallback activation when numpy unavailable
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [ ]* 5.8 Write unit tests for analyze-stock endpoint
  - Test days of stock calculation
  - Test turnover rate calculation
  - Test restock priority thresholds
  - Test confidence warning on insufficient data
  - _Requirements: 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

- [~] 5.9 Checkpoint - ML service complete
  - Ensure all tests pass, ask the user if questions arise.

### 6. Mastra - Inventory Tools

- [-] 6.1 Create API client for Mastra tools
  - Create `src/mastra/tools/api-client.ts`
  - Use environment variable INVENTORY_API_URL (default http://localhost:3001)
  - Implement retry logic: 3 retries with exponential backoff starting at 1000ms
  - Implement 10 second timeout
  - _Requirements: 12.1, 12.5, 12.6_

- [~] 6.2 Create getInventoryStatus tool
  - Create `src/mastra/tools/get-inventory-status.ts`
  - Use createTool from @mastra/core/tools
  - Define inputSchema with businessId as first field (Zod)
  - Define outputSchema with success: z.boolean(), data or error fields
  - Call GET /api/products endpoint
  - Return { success: false, message: string } on failure
  - Export schemas from co-located schemas.ts
  - _Requirements: 12.2, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

- [~] 6.3 Create analyzeSlowMoving tool
  - Create `src/mastra/tools/analyze-slow-moving.ts`
  - Define Zod inputSchema with businessId, days parameters
  - Define Zod outputSchema with success, data, error fields
  - Call GET /api/sales/slow-moving endpoint
  - Export schemas
  - _Requirements: 12.3, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

- [~] 6.4 Create getRestockRecommendations tool
  - Create `src/mastra/tools/get-restock-recommendations.ts`
  - Define Zod inputSchema with businessId, productId parameters
  - Define Zod outputSchema with success, data, error fields
  - Call GET /api/forecast endpoint
  - Export schemas
  - _Requirements: 12.4, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

- [~] 6.5 Register tools in Mastra index
  - Register all tools in `src/mastra/index.ts`
  - Ensure tools are available to agents
  - _Requirements: 12.1, 12.2, 12.3, 12.4_

- [ ]* 6.6 Write unit tests for Mastra tools
  - Test each tool's inputSchema validation
  - Test each tool's outputSchema validation
  - Test API client retry logic
  - Test error handling returns correct format
  - _Requirements: 13.2, 13.3, 13.4, 13.5, 13.6_

- [~] 6.7 Checkpoint - Mastra tools complete
  - Ensure all tests pass, ask the user if questions arise.

### 7. Dashboard - Zustand Stores

- [-] 7.1 Create productsStore
  - Create `apps/dashboard/src/stores/productsStore.ts`
  - State: data (Product[]), loading (boolean), error (string | null)
  - Actions: fetchProducts, addProduct, updateProduct, deleteProduct, setLoading, setError, clearError
  - Use TypeScript interfaces for all types
  - _Requirements: 14.1_

- [-] 7.2 Create salesStore
  - Create `apps/dashboard/src/stores/salesStore.ts`
  - State: data (Sale[]), loading, error
  - Actions: fetchSales, addSale, updateSale, deleteSale, setLoading, setError, clearError
  - _Requirements: 14.2_

- [-] 7.3 Create alertsStore
  - Create `apps/dashboard/src/stores/alertsStore.ts`
  - State: data (Alert[]), loading, error
  - Actions: fetchAlerts, addAlert, updateAlert, deleteAlert, setLoading, setError, clearError
  - _Requirements: 14.3_

- [-] 7.4 Create forecastStore
  - Create `apps/dashboard/src/stores/forecastStore.ts`
  - State: data (Forecast[]), loading, error
  - Actions: fetchForecasts, addForecast, updateForecast, deleteForecast, setLoading, setError, clearError
  - _Requirements: 14.4_

- [ ]* 7.5 Write unit tests for Zustand stores
  - Test productsStore state and actions
  - Test salesStore state and actions
  - Test alertsStore state and actions
  - Test forecastStore state and actions
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

- [~] 7.6 Checkpoint - Stores complete
  - Ensure all tests pass, ask the user if questions arise.

### 8. Dashboard - Layout Refactoring

- [~] 8.1 Create navigation configuration
  - Create `apps/dashboard/src/config/navigation.ts`
  - Define navigation items with path, label, icon, allowedRoles
  - _Requirements: 15.2_

- [~] 8.2 Create useNavigationVisibility hook
  - Create `apps/dashboard/src/hooks/useNavigationVisibility.ts`
  - Implement role-based visibility logic
  - _Requirements: 15.3_

- [~] 8.3 Create useResponsive hook
  - Create `apps/dashboard/src/hooks/useResponsive.ts`
  - Return { isMobile: boolean, isDesktop: boolean }
  - Use 768px breakpoint
  - _Requirements: 15.4_

- [~] 8.4 Extract layout components
  - Create `apps/dashboard/src/components/layout/` directory
  - Extract sub-components from existing sidebar
  - Place shared layout primitives in components/layout/
  - Target: Layout.tsx less than 250 LOC
  - _Requirements: 15.1, 15.5_

- [ ]* 8.5 Write unit tests for layout components
  - Test navigation visibility based on roles
  - Test responsive hook returns correct values
  - Test layout components render correctly
  - _Requirements: 15.2, 15.3, 15.4_

- [~] 8.6 Checkpoint - Layout refactoring complete
  - Ensure all tests pass, ask the user if questions arise.

### 9. Dashboard - Forecast Charts and AI Chat

- [~] 9.1 Create ForecastChart component
  - Create `apps/dashboard/src/components/charts/ForecastChart.tsx`
  - Use Recharts library
  - Show 7 days (current day + 6 future days)
  - Display 95% confidence interval as shaded region
  - Data: date, predictedDemand, upperBound, lowerBound
  - Minimum width 300px, responsive
  - Show loading spinner during fetch
  - Display error message on failure
  - Show tooltip with demand and bounds
  - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7, 16.8, 16.9, 16.10_

- [~] 9.2 Create AIChatPanel component
  - Create `apps/dashboard/src/components/AIChatPanel.tsx`
  - Toggle from sidebar or header
  - Limit user to 1000 characters per message
  - POST to /api/ai/ask with { question: string }
  - 30 second timeout
  - Show loading indicator while awaiting
  - Show error with retry button on failure
  - Redirect to login on 401
  - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.7_

- [ ]* 9.3 Write unit tests for ForecastChart
  - Test chart renders with data
  - Test loading spinner displays
  - Test error message displays
  - Test tooltip content
  - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7, 16.8, 16.9_

- [ ]* 9.4 Write unit tests for AIChatPanel
  - Test message submission
  - Test character limit
  - Test loading state
  - Test error state and retry
  - Test 401 redirects to login
  - _Requirements: 17.2, 17.3, 17.4, 17.5, 17.6, 17.7_

- [~] 9.5 Checkpoint - Dashboard features complete
  - Ensure all tests pass, ask the user if questions arise.

### 10. Infrastructure - Docker Configuration

- [-] 10.1 Create API Dockerfile
  - Create `apps/api/Dockerfile`
  - Use multi-stage build, final image under 500MB
  - Use explicit base image versions (not 'latest')
  - Non-root user for security
  - _Requirements: 18.1, 18.8, 18.9_

- [-] 10.2 Create ML Service Dockerfile
  - Create `apps/ml-service/Dockerfile`
  - Use Python base image with explicit version
  - Multi-stage build
  - Non-root user
  - _Requirements: 18.2, 18.8, 18.9_

- [-] 10.3 Create Dashboard Dockerfile
  - Create `apps/dashboard/Dockerfile`
  - Multi-stage build with production build
  - Serve with nginx
  - _Requirements: 18.3, 18.8, 18.9_

- [-] 10.4 Create docker-compose.yml
  - Create at root directory
  - Port mapping: API 3000, ML service 8000, dashboard 5173, PostgreSQL 5432, Redis 6379
  - Include environment variables for DB, Redis, ML service URL
  - Include volumes for PostgreSQL and Redis data persistence
  - _Requirements: 18.4, 18.5, 18.6, 18.7_

- [~] 10.5 Checkpoint - Docker configuration complete
  - Ensure all tests pass, ask the user if questions arise.

### 11. Test Commands and Coverage Configuration

- [x] 11.1 Configure API test commands and coverage
  - Add to apps/api/package.json: `test: "vitest run"`, `test:coverage: "vitest run --coverage"`
  - Configure vitest.config.ts with coverage thresholds: 70% lines, functions, branches, statements
  - _Requirements: 19.1, 19.2_

- [x] 11.2 Configure Dashboard test commands and coverage
  - Add to apps/dashboard/package.json: `test: "vitest run"`, `test:coverage: "vitest run --coverage"`
  - Configure vitest.config.ts with coverage thresholds: 60% lines, functions, branches, statements
  - _Requirements: 19.3, 19.4_

- [x] 11.3 Configure Mastra test commands and coverage
  - Add to package.json: `test: "vitest run"`, `test:cov: "vitest run --coverage"`
  - Configure vitest.config.ts with coverage thresholds: 60% lines, functions, branches, statements
  - _Requirements: 19.5, 19.6_

- [x] 11.4 Configure ML Service test commands and coverage
  - Add to apps/ml-service: `test: "pytest"`, `test:cov: "pytest --cov"`
  - Configure pytest.ini with --cov-fail-under 70
  - _Requirements: 19.7, 19.8_

- [x] 11.5 Checkpoint - Test configuration complete
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Coverage requirements: API 70%, Dashboard 60%, Mastra 60%, ML Service 70%
- Implementation uses TypeScript (API, Mastra, Dashboard) and Python (ML Service)
- Vertical slices ensure each layer is complete before moving to the next

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.4", "2.1", "4.1", "4.2", "5.1", "5.2", "6.1", "7.1", "7.2", "7.3", "7.4", "10.1", "10.2", "10.3", "10.4"] },
    { "id": 1, "tasks": ["1.3", "1.5", "2.2", "2.3", "2.4", "3.1", "3.3", "4.3", "4.4", "4.5", "5.3", "5.4", "5.5", "6.2", "6.3", "6.4", "6.5", "8.1", "8.2", "8.3", "8.4", "9.1", "9.2", "11.1", "11.2", "11.3", "11.4"] },
    { "id": 2, "tasks": ["1.6", "2.5", "3.2", "3.4", "3.5", "4.6", "5.6", "5.7", "5.8", "5.9", "6.6", "6.7", "7.5", "7.6", "8.5", "8.6", "9.3", "9.4", "9.5", "10.5", "11.5"] }
  ]
}
```