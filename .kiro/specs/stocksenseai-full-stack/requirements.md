# Requirements Document

## Introduction

StockSenseAI is a Multi-Tenant AI-Powered SME Inventory Intelligence Platform. The system enables small and medium enterprises to manage their inventory through AI-powered insights, demand forecasting, and automated alerts. This document specifies the requirements for completing the full-stack implementation including the API layer, ML service integration, Mastra agent tools, and dashboard enhancements.

## Glossary

- **API**: Application Programming Interface - the Express.js REST API in `apps/api`
- **ML Service**: Machine Learning prediction service in `apps/ml-service` using FastAPI
- **Mastra**: AI agent framework in `src/mastra` for inventory analysis
- **Dashboard**: React frontend in `apps/dashboard`
- **Prisma**: ORM for PostgreSQL database access
- **Redis**: In-memory cache for API response optimization
- **Zod**: TypeScript-first schema validation library
- **Zustand**: Lightweight state management for React
- **RBAC**: Role-Based Access Control with OWNER, MANAGER, STAFF roles
- **Pino**: Structured JSON logger for Node.js
- **Cache-Aside**: Cache pattern where application first checks cache, then database
- **Forecast**: Predicted demand for a product over a specific date range

## Requirements

### Requirement 1: Shared Zod Validation Schemas

**User Story:** As a developer, I want shared Zod validation schemas so that I can ensure consistent validation across all API routes.

#### Acceptance Criteria

1. THE `apps/api/src/schemas/` directory SHALL contain shared Zod schemas for all request/response types.
2. WHEN any route receives request data THEN the system SHALL validate it against the appropriate shared schema.
3. WHEN validation fails THEN the system SHALL return a 400 status with detailed error messages.
4. THE shared schemas SHALL include: `ProductSchema`, `ProductUpdateSchema`, `SaleSchema`, `SaleItemSchema`, `AlertSchema`, `ForecastSchema`, `UserSchema`, `BusinessSchema`, `RegisterSchema`, `LoginSchema`, `AIQuestionSchema`.
5. THE shared schemas SHALL be exported from `apps/api/src/schemas/index.ts`.
6. THE validation middleware SHALL be exported from `apps/api/src/middleware/validate.ts`.
7. WHERE optional fields exist, schemas SHALL use `.optional()` to handle missing data gracefully.
8. WHERE business relationships are required, schemas SHALL include `businessId` as the first field.

### Requirement 2: Validation Middleware

**User Story:** As an API developer, I want a reusable validation middleware so that I can apply Zod validation to any route without duplication.

#### Acceptance Criteria

1. WHEN a route uses the validation middleware THEN the system SHALL parse the specified request source (body, query, params).
2. THE middleware SHALL have the exact signature: `validate<T>(schema: z.ZodType<T>, source: 'body' | 'query' | 'params') => Express middleware`.
3. WHEN parsing succeeds THEN the validated data SHALL be assigned to `req[source]`.
4. WHEN parsing fails THEN the system SHALL return a 400 status with flattened Zod errors in the format: `{ error: <flattened Zod errors> }`.
5. THE middleware SHALL be exported from `apps/api/src/middleware/validate.ts`.

### Requirement 3: Structured Logging with Pino

**User Story:** As an operator, I want structured JSON logging so that I can analyze logs efficiently in production.

#### Acceptance Criteria

1. THE system SHALL use Pino for all logging in the API service.
2. THE log level SHALL be configurable via `LOG_LEVEL` environment variable with default value "info".
3. WHEN logging at any level THEN the output SHALL be JSON with timestamp, level, service, message, and context fields.
4. WHEN an error occurs THEN the system SHALL log the error object with message, stack, and name fields, not a string.
5. THE logger SHALL be exported from `apps/api/src/lib/logger.ts`.
6. THE service name in logs SHALL be "api".
7. IN non-production environments, the logger SHALL use pino-pretty for human-readable output.

### Requirement 4: Global Error Handling Middleware

**User Story:** As an operator, I want consistent error handling so that API errors are properly formatted and logged.

#### Acceptance Criteria

1. WHEN an unhandled error occurs THEN the system SHALL log the error with full context using the logger.
2. WHEN an unhandled error occurs THEN the system SHALL return a 500 status with response body: `{ status: 500, message: string, timestamp: string }`.
3. IN production mode, the error response SHALL NOT expose internal error details.
4. IN development mode, the error response SHALL include the stack trace.
5. THE error middleware SHALL handle: Error, TypeError, ReferenceError, SyntaxError, and unhandled promise rejections.
6. THE error middleware SHALL be registered after all routes in `apps/api/src/index.ts`.

### Requirement 5: Redis Cache-Aside Middleware with Graceful Fallback

**User Story:** As a performance engineer, I want cache-aside caching so that frequently accessed data is served quickly.

#### Acceptance Criteria

1. THE cache key format SHALL be: `cache:{businessId}:{httpMethod}:{routePath}:{serializedQueryParams}`.
2. THE cache TTL SHALL be configurable with range 1-86400 seconds and default 300 seconds.
3. WHEN a cached response exists THEN the system SHALL return it without database queries.
4. WHEN a cached response does not exist THEN the system SHALL query the database and cache the result.
5. WHEN Redis has 3 consecutive failed attempts OR a 2000ms timeout is exceeded THEN the system SHALL gracefully fall back to database queries without failing.
6. ON POST/PUT/PATCH/DELETE operations, the system SHALL invalidate the related cache entries.
7. THE cache middleware SHALL include business ID for tenant isolation.

### Requirement 6: RBAC Middleware Enhancement

**User Story:** As a security engineer, I want granular RBAC so that users can only perform actions appropriate to their role.

#### Acceptance Criteria

1. WHEN a user with STAFF role attempts any operation THEN the system SHALL allow only GET requests to: `/api/products`, `/api/sales`, `/api/alerts`, `/api/dashboard/stats`.
2. WHEN a STAFF user attempts any other endpoint THEN the system SHALL return 403 status with JSON: `{ error: 'Insufficient permissions' }`.
3. WHEN a user with MANAGER role attempts any operation THEN the system SHALL allow GET, POST, PUT, DELETE on: `/api/products`, `/api/sales`, `/api/alerts` but NOT `/api/ai`.
4. WHEN a MANAGER attempts `/api/ai` THEN the system SHALL return 403.
5. WHEN a user with OWNER role attempts any operation THEN the system SHALL allow access to all endpoints.
6. WHERE business data is accessed THEN the system SHALL verify the user belongs to that business via business ID verification.

### Requirement 7: Forecast API Endpoint

**User Story:** As a business owner, I want demand forecasts so that I can plan inventory purchases proactively.

#### Acceptance Criteria

1. THE forecast endpoint SHALL be at `GET /api/forecast/:productId`.
2. WHEN requesting forecasts THEN the system SHALL validate product ownership via business ID.
3. WHEN the product has fewer than 30 days of sales history THEN the system SHALL return a 400 error with message about insufficient data.
4. WHEN validated THEN the system SHALL call the ML service `/forecast` endpoint with a 10 second timeout.
5. WHEN the ML service responds THEN the system SHALL store predictions in the Forecast table, overwriting any existing predictions for that product.
6. WHEN the ML service fails THEN the system SHALL return 503 status with meaningful error message.

### Requirement 8: Internal Sales History Endpoint

**User Story:** As an ML engineer, I want access to sales history so that I can generate accurate forecasts.

#### Acceptance Criteria

1. THE internal endpoint SHALL be at `GET /internal/sales-history/:productId`.
2. THE endpoint SHALL be protected by `X-Internal-Api-Key` header validation.
3. WHEN requesting sales history THEN the response SHALL be a JSON array with objects containing: `productId`, `saleDate` (ISO 8601 format), `quantity`.
4. WHEN the product does not exist THEN the system SHALL return a 404 error.
5. THE default time limit SHALL be the last 90 days.
6. THE endpoint SHALL accept an optional `?days=<number>` query parameter to customize the time range.

### Requirement 9: ML Service /analyze-stock Endpoint

**User Story:** As an inventory manager, I want stock analysis so that I can identify products needing attention.

#### Acceptance Criteria

1. THE endpoint SHALL be at `POST /api/ml/analyze-stock`.
2. THE request body SHALL be: `{ productId: UUID, dateRange?: { startDate: string, endDate: string } }`.
3. THE response SHALL be: `{ productId, daysOfStock: number, turnoverRate: number, restockPriority: { level: "high"|"medium"|"low", score: 0-100 }, confidence: "high"|"medium"|"low", calculatedAt: string }`.
4. WHEN days of stock is less than 7 THEN the restock priority SHALL be "high".
5. WHEN days of stock is 7-14 THEN the restock priority SHALL be "medium".
6. WHEN days of stock is greater than 14 THEN the restock priority SHALL be "low".
7. WHEN insufficient data exists THEN the ML service SHALL return best-effort estimates with "low" or "medium" confidence.

### Requirement 10: ML Service Pydantic v2 Models

**User Story:** As an ML engineer, I want modern Pydantic models so that I can leverage validation and serialization improvements.

#### Acceptance Criteria

1. THE ML service SHALL use Pydantic v2 `BaseModel` for all request and response models.
2. WHEN validation fails THEN the service SHALL return 422 status with `errors` field containing detailed validation errors.
3. THE models SHALL include explicit type annotations.
4. THE models SHALL use default values for optional fields.

### Requirement 11: ML Service Deterministic Fallback

**User Story:** As a reliability engineer, I want deterministic fallback so that forecasts work even without external ML dependencies.

#### Acceptance Criteria

1. WHEN the ML model fails to load THEN the system SHALL fall back to simple moving average calculation with 20-period window.
2. WHEN numpy is unavailable THEN the system SHALL use Python's `statistics.mean` function.
3. THE fallback SHALL use a fixed seed for determinism.
4. THE fallback SHALL log a WARNING message with "fallback activated" when activated.
5. WHEN fewer than 20 data points are available THEN the system SHALL use all available data points for the average calculation.

### Requirement 12: Mastra Inventory Tools Connected to API

**User Story:** As an AI developer, I want Mastra tools connected to real API endpoints so that agents can provide accurate inventory insights.

#### Acceptance Criteria

1. THE tools SHALL use environment variable `INVENTORY_API_URL` defaulting to `http://localhost:3001` for the API base URL.
2. THE `getInventoryStatus` tool SHALL call `/api/products` endpoint.
3. THE `analyzeSlowMoving` tool SHALL call `/api/sales/slow-moving` endpoint.
4. THE `getRestockRecommendations` tool SHALL call `/api/forecast` endpoint.
5. THE tools SHALL retry 3 times with exponential backoff starting at 1000ms.
6. THE tools SHALL have a 10 second timeout.
7. ON failure, the tools SHALL return `{ success: false, message: string }`.

### Requirement 13: Mastra Tool Input/Output Schemas

**User Story:** As a Mastra developer, I want typed tool schemas so that I can ensure type safety across tool definitions.

#### Acceptance Criteria

1. THE tools SHALL be created using `createTool` from `@mastra/core/tools`.
2. THE `inputSchema` SHALL include `businessId` as the first field.
3. THE `inputSchema` and `outputSchema` SHALL be Zod schemas.
4. THE `outputSchema` SHALL include `success: z.boolean()` as a required field.
5. THE `outputSchema` SHALL include either a `data` field or an `error` field depending on success.
6. THE schemas SHALL be exported from a `schemas.ts` file co-located with the tools.

### Requirement 14: Dashboard Zustand Stores

**User Story:** As a frontend developer, I want centralized state management so that components can access and update application state.

#### Acceptance Criteria

1. THE `productsStore` SHALL be at `src/store/productsStore.ts` with state: `{ data: Product[], loading: boolean, error: string | null }` and actions: `fetchProducts`, `addProduct`, `updateProduct`, `deleteProduct`, `setLoading`, `setError`, `clearError`.
2. THE `salesStore` SHALL be at `src/store/salesStore.ts` with state: `{ data: Sale[], loading: boolean, error: string | null }` and actions: `fetchSales`, `addSale`, `updateSale`, `deleteSale`, `setLoading`, `setError`, `clearError`.
3. THE `alertsStore` SHALL be at `src/store/alertsStore.ts` with state: `{ data: Alert[], loading: boolean, error: string | null }` and actions: `fetchAlerts`, `addAlert`, `updateAlert`, `deleteAlert`, `setLoading`, `setError`, `clearError`.
4. THE `forecastStore` SHALL be at `src/store/forecastStore.ts` with state: `{ data: Forecast[], loading: boolean, error: string | null }` and actions: `fetchForecasts`, `addForecast`, `updateForecast`, `deleteForecast`, `setLoading`, `setError`, `clearError`.
5. THE stores SHALL use Zustand with TypeScript interfaces for all state and action types.

### Requirement 15: Dashboard Layout Refactoring

**User Story:** As a UX designer, I want a smaller sidebar component so that the codebase remains maintainable.

#### Acceptance Criteria

1. THE Layout.tsx file SHALL be less than 250 lines of code (excluding imports and type declarations).
2. THE navigation configuration SHALL be at `src/config/navigation.ts` with: path, label, icon, allowedRoles.
3. THE navigation visibility logic SHALL be in a `useNavigationVisibility` hook.
4. THE responsive behavior SHALL be in a `useResponsive` hook returning `{ isMobile: boolean, isDesktop: boolean }` with 768px breakpoint.
5. THE extracted components SHALL be placed in `apps/dashboard/src/components/layout/`.

### Requirement 16: Dashboard Forecast Charts

**User Story:** As a business user, I want visual forecast charts so that I can understand demand predictions at a glance.

#### Acceptance Criteria

1. THE ForecastChart component SHALL be at `src/components/charts/ForecastChart.tsx`.
2. THE chart SHALL use Recharts library.
3. THE chart SHALL show 7 days (current day plus 6 future days).
4. THE chart SHALL display a 95% confidence interval as a shaded region.
5. THE chart data SHALL include: date, predictedDemand, upperBound, lowerBound.
6. THE chart SHALL have a minimum width of 300px and be responsive.
7. THE chart SHALL show a loading spinner during data fetching.
8. THE chart SHALL display an error message on failure.
9. THE chart SHALL show a tooltip with demand and bounds information.
10. THE chart data SHALL be fetched from `GET /api/dashboard/forecast`.

### Requirement 17: Dashboard AI Chat Panel

**User Story:** As a business user, I want an AI chat panel so that I can ask questions about my inventory.

#### Acceptance Criteria

1. THE chat panel SHALL be toggleable from the sidebar or header.
2. THE user SHALL be limited to 1000 characters per message.
3. THE message submission SHALL POST to `/api/ai/ask` with request body: `{ question: string }`.
4. THE request SHALL have a 30 second timeout.
5. WHILE waiting for response, the panel SHALL show a loading indicator.
6. ON failure, the panel SHALL show an error message with a retry button.
7. ON 401 response, the panel SHALL redirect to the login page.

### Requirement 18: Docker Configuration for All Services

**User Story:** As a DevOps engineer, I want containerized services so that I can deploy consistently across environments.

#### Acceptance Criteria

1. THE API Dockerfile SHALL be at `apps/api/Dockerfile`.
2. THE ML service Dockerfile SHALL be at `apps/ml-service/Dockerfile`.
3. THE dashboard Dockerfile SHALL be at `apps/dashboard/Dockerfile`.
4. THE docker-compose.yml SHALL be at the root directory.
5. THE port mapping SHALL be: API 3000, ML service 8000, dashboard 5173, PostgreSQL 5432, Redis 6379.
6. THE docker-compose SHALL include environment variables for DB connection, Redis, and ML service URL.
7. THE docker-compose SHALL include volumes for PostgreSQL and Redis data persistence.
8. THE Dockerfiles SHALL use multi-stage builds with final image size under 500MB.
9. THE Dockerfiles SHALL use explicit base image versions (not 'latest').

### Requirement 19: Test Commands and Coverage

**User Story:** As a QA engineer, I want standardized test commands so that I can run tests consistently across the project.

#### Acceptance Criteria

1. THE API package.json SHALL have `test: "vitest run"` and `test:coverage: "vitest run --coverage"`.
2. THE API coverage thresholds SHALL be 70% for lines, functions, branches, and statements.
3. THE dashboard package.json SHALL have `test: "vitest run"` and `test:coverage: "vitest run --coverage"`.
4. THE dashboard coverage thresholds SHALL be 60% for lines, functions, branches, and statements.
5. THE Mastra package.json SHALL have `test: "vitest run"` and `test:cov: "vitest run --coverage"`.
6. THE Mastra coverage thresholds SHALL be 60% for lines, functions, branches, and statements.
7. THE ML service SHALL have `test: "pytest"` and `test:cov: "pytest --cov"`.
8. THE ML service coverage SHALL fail under 70% (--cov-fail-under 70).

### Requirement 20: API Documentation

**User Story:** As an API consumer, I want documentation so that I can understand available endpoints and their usage.

#### Acceptance Criteria

1. THE API SHALL have swagger-ui-express mounted at `/api/docs`.
2. THE Swagger UI SHALL return an HTML page with the interactive API documentation.
3. THE documentation SHALL describe all HTTP methods, parameters, request bodies, and response status codes.
4. THE documentation SHALL describe response schemas for each endpoint.
5. THE documentation SHALL use Bearer Auth as the security scheme.
6. THE documentation SHALL be generated at runtime (e.g., using tsoa or equivalent).
7. THE documentation endpoint SHALL be accessible without authentication.