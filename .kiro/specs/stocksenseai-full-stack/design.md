# Design Document: StockSenseAI Full-Stack Implementation

## Overview

This design document specifies the implementation approach for completing the StockSenseAI Multi-Tenant AI-Powered SME Inventory Intelligence Platform. The design covers five main areas: API Layer, ML Service, Mastra Agents, Dashboard, and Infrastructure.

## Architecture

### System Components

1. **API Layer** (`apps/api`): Express.js REST API with Prisma ORM, Redis caching, Zod validation, Pino logging
2. **ML Service** (`apps/ml-service`): FastAPI Python service for demand forecasting and stock analysis
3. **Mastra** (`src/mastra`): AI agents with tools connected to API endpoints
4. **Dashboard** (`apps/dashboard`): React frontend with Zustand stores, charts, and AI chat panel
5. **Infrastructure**: Docker containers, docker-compose orchestration

### Data Flow

```
Dashboard <-> API <-> Database/Redis
                 |
                 v
            ML Service
                 ^
                 |
            Mastra Agent
```

## Components and Interfaces

### API Layer Components

| Component | Location | Interface |
|-----------|----------|-----------|
| Zod Schemas | `apps/api/src/schemas/index.ts` | Export ProductSchema, SaleSchema, etc. |
| Validation Middleware | `apps/api/src/middleware/validate.ts` | `validate(schema, source)` |
| Logger | `apps/api/src/lib/logger.ts` | pino instance |
| Error Middleware | `apps/api/src/middleware/error.ts` | Express error handler |
| Cache Middleware | `apps/api/src/middleware/cache.ts` | Higher-order function |
| Auth Middleware | `apps/api/src/middleware/auth.ts` | authenticate, authorize |

### ML Service Components

| Component | Location | Interface |
|-----------|----------|-----------|
| Forecast Endpoint | `/forecast` | POST with productId, salesHistory |
| Analyze-Stock Endpoint | `/analyze-stock` | POST with productId |
| Pydantic Models | `models.py` | BaseModel subclasses |

### Mastra Components

| Component | Location | Interface |
|-----------|----------|-----------|
| Inventory Agent | `src/mastra/agents/inventory-agent.ts` | Agent instance |
| API Client | `src/mastra/tools/api-client.ts` | HTTP client functions |
| Tool Schemas | Each tool | Zod inputSchema/outputSchema |

### Dashboard Components

| Component | Location | Interface |
|-----------|----------|-----------|
| Products Store | `apps/dashboard/src/stores/productsStore.ts` | Zustand store |
| Sales Store | `apps/dashboard/src/stores/salesStore.ts` | Zustand store |
| Alerts Store | `apps/dashboard/src/stores/alertsStore.ts` | Zustand store |
| Forecast Store | `apps/dashboard/src/stores/forecastStore.ts` | Zustand store |
| Forecast Chart | `apps/dashboard/src/components/ForecastChart.tsx` | React component |
| AI Chat Panel | `apps/dashboard/src/components/AIChatPanel.tsx` | React component |

### Infrastructure Components

| Component | Location | Purpose |
|-----------|----------|---------|
| API Dockerfile | `Dockerfile.api` | Containerize API service |
| ML Service Dockerfile | `Dockerfile.ml-service` | Containerize ML service |
| Dashboard Dockerfile | `Dockerfile.dashboard` | Containerize dashboard |
| Docker Compose | `docker-compose.yml` | Orchestrate all services |

## Data Models

### API Data Models (TypeScript/Zod)

```typescript
// Product Schema
const ProductSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  sku: z.string(),
  category: z.string(),
  currentStock: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0),
  unitPrice: z.number().positive(),
  costPrice: z.number().positive(),
  businessId: z.string().uuid(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

// Sale Schema
const SaleSchema = z.object({
  id: z.string().uuid(),
  businessId: z.string().uuid(),
  userId: z.string().uuid(),
  totalAmount: z.number().positive(),
  items: SaleItemSchema.array(),
  createdAt: z.string().datetime(),
});

// Forecast Request Schema
const ForecastRequestSchema = z.object({
  productId: z.string().uuid(),
  salesHistory: z.array(z.object({
    date: z.string().datetime(),
    quantity: z.number().int().min(0),
  })).min(1, "Sales history required"),
});
```

### ML Service Data Models (Pydantic v2)

```python
# Forecast Request Model
class ForecastRequest(BaseModel):
    productId: str
    salesHistory: List[SaleRecord]
    
    model_config = {"str_strip_whitespace": True}

# Forecast Result Model
class ForecastResult(BaseModel):
    date: str
    demand: float
    confidence: float = Field(ge=0, le=1)

# Stock Analysis Model
class StockAnalysis(BaseModel):
    productId: str
    daysOfStockRemaining: float
    turnoverRate: float
    restockPriority: Literal["HIGH", "MEDIUM", "LOW"]
    confidenceWarning: Optional[str] = None
```

### Dashboard Data Models (TypeScript)

```typescript
// Products Store State
interface ProductsState {
  products: Product[];
  loading: boolean;
  error: string | null;
  fetchProducts: () => Promise<void>;
  createProduct: (data: ProductInput) => Promise<Product>;
  updateProduct: (id: string, data: Partial<ProductInput>) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
}

// Forecast Store State
interface ForecastState {
  forecasts: Forecast[];
  loading: boolean;
  error: string | null;
  fetchForecasts: (productId: string) => Promise<void>;
}
```

## Component Design

### API Layer

#### Shared Zod Schemas (`apps/api/src/schemas/`)

Create a schemas directory with the following exports from `index.ts`:

- `ProductSchema`: Validates product CRUD operations
- `ProductUpdateSchema`: Partial validation for updates
- `SaleSchema`: Validates sale creation
- `SaleItemSchema`: Validates sale line items
- `AlertSchema`: Validates alert data
- `ForecastRequestSchema`: Validates forecast requests
- `UserSchema`: Validates user data
- `BusinessSchema`: Validates business data

#### Validation Middleware (`apps/api/src/middleware/validate.ts`)

```typescript
export function validate<T>(schema: z.ZodType<T>, source: 'body' | 'query' | 'params' = 'body')
```

- Accepts Zod schema and source parameter
- Parses `req[source]` using schema.safeParse()
- On success: assigns validated data to `req[source]` and calls next()
- On failure: returns 400 with flattened Zod errors

#### Structured Logger (`apps/api/src/lib/logger.ts`)

- Use Pino logger with JSON format
- Configurable via `LOG_LEVEL` env var
- Service name hardcoded to "api"
- Include timestamp, level, service, message, context fields
- Log error objects (not strings) in catch blocks

#### Error Middleware (`apps/api/src/middleware/error.ts`)

- Log full error with context
- Return 500 with generic message in production
- Don't expose internal error details to clients

#### Cache Middleware (`apps/api/src/middleware/cache.ts`)

- Higher-order function wrapping route handlers
- Check Redis first, fallback to DB on miss
- Include businessId in cache keys for tenant isolation
- Graceful fallback when Redis unavailable

#### RBAC Enhancement (`apps/api/src/middleware/auth.ts`)

Existing `authorize()` function to be enhanced with:
- STAFF: read-only access
- MANAGER: read + create + update
- OWNER: full access including delete

### ML Service

#### Forecast Endpoint (`/forecast`)

- Accept `productId` and `salesHistory` (array of {date, quantity})
- Use moving average algorithm
- Return 7-day forecast with confidence scores
- Store predictions in Forecast table via API

#### Analyze-Stock Endpoint (`/analyze-stock`)

- Accept `productId` and optional date range
- Calculate:
  - Days of stock remaining (currentStock / avgDailySales)
  - Turnover rate (sales in period / average inventory)
  - Restock priority (HIGH if days < threshold, MEDIUM if days < threshold*1.5, LOW otherwise)
- Return best-effort estimates with confidence warnings when data insufficient

#### Pydantic v2 Models

```python
from pydantic import BaseModel, Field

class SaleRecord(BaseModel):
    date: datetime
    quantity: int = Field(ge=0)

class ForecastRequest(BaseModel):
    productId: str
    salesHistory: List[SaleRecord]

class ForecastResult(BaseModel):
    date: str
    demand: float
    confidence: float = Field(ge=0, le=1)
```

#### Deterministic Fallback

- Try importing numpy
- On failure: use Python `statistics` module
- Use fixed random seed for deterministic results when fallback active
- Log warning when using fallback

### Mastra Agents

#### Tool Configuration

```typescript
const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
const mlServiceUrl = process.env.ML_SERVICE_URL || 'http://localhost:8000';
```

#### Inventory Tools

1. **getInventoryStatus**: GET `${apiBaseUrl}/api/products`
2. **analyzeSlowMoving**: GET `${apiBaseUrl}/api/sales?slowMoving=true&days={days}`
3. **getRestockRecommendations**: GET `${apiBaseUrl}/api/forecast?productId={productId}`

Tools must:
- Use environment variables for URLs
- Handle API failures gracefully
- Return typed responses matching Zod schemas
- Export inputSchema and outputSchema for testing

### Dashboard

#### Zustand Stores

```
apps/dashboard/src/stores/
├── productsStore.ts
├── salesStore.ts
├── alertsStore.ts
└── forecastStore.ts
```

Each store should have:
- Typed state interface
- Actions for fetch, create, update, delete
- Loading, error, and data states
- Business ID isolation

#### Sidebar Refactoring

Extract from `sidebar.tsx` (672 LOC):
- `navigationConfig.ts`: Navigation item definitions
- `useSidebarVisibility.ts`: Custom hook for role-based visibility
- `useResponsive.ts`: Custom hook for responsive behavior

Target: < 250 LOC in sidebar.tsx

#### Forecast Charts

- Use Recharts library
- Line chart with 7-day forecast
- Confidence interval as shaded area
- Responsive container

#### AI Chat Panel

- Toggle from sidebar/header
- Send messages to `/api/ai/ask`
- Display chat history
- Show loading state while awaiting response

### Infrastructure

#### Dockerfiles

Each service needs a Dockerfile with:
- Multi-stage builds for production
- Non-root user for security
- Health check commands

#### docker-compose.yml

Services:
- API (port 3000)
- ML Service (port 8000)
- Dashboard (port 5173)
- PostgreSQL (port 5432)
- Redis (port 6379)

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Schema Validation

*For any* valid input data matching a Zod schema, the validation middleware SHALL successfully parse and assign the data to the request object.

**Validates: Requirements 1.2, 1.6, 2.1, 2.2**

### Property 2: Validation Error Response

*For any* invalid input data, the validation middleware SHALL return a 400 status code with flattened Zod error details.

**Validates: Requirements 1.3, 2.3**

### Property 3: JSON Logging Format

*For any* log statement at any level, the output SHALL be valid JSON containing timestamp, level, service, message, and context fields.

**Validates: Requirements 3.2**

### Property 4: Error Object Logging

*For any* error caught in a try-catch block, the logger SHALL log the full error object, not a string representation.

**Validates: Requirements 3.3**

### Property 5: Service Name in Logs

*For any* log entry produced by the API service, the service field SHALL equal "api".

**Validates: Requirements 3.6**

### Property 6: Error Middleware Response

*For any* unhandled error, the error middleware SHALL log the error with full context and return a 500 status with a generic message that does not expose internal details.

**Validates: Requirements 4.1, 4.2, 4.3**

### Property 7: Cache Hit Returns Cached Data

*For any* request where cached data exists in Redis, the system SHALL return the cached response without querying the database.

**Validates: Requirements 5.1**

### Property 8: Cache Miss Queries Database

*For any* request where cached data does not exist, the system SHALL query the database, store the result in cache, and return the response.

**Validates: Requirements 5.2**

### Property 9: Redis Fallback

*For any* request when Redis is unavailable, the system SHALL fall back to database queries without returning an error.

**Validates: Requirements 5.3**

### Property 10: Cache Key Tenant Isolation

*For any* cache key generated, the cache key SHALL include the business ID to ensure tenant isolation.

**Validates: Requirements 5.6**

### Property 11: STAFF Role Access Control

*For any* request to an admin endpoint by a user with STAFF role, the system SHALL return a 403 status code.

**Validates: Requirements 6.1**

### Property 12: MANAGER Role Delete Restriction

*For any* DELETE request by a user with MANAGER role, the system SHALL return a 403 status code.

**Validates: Requirements 6.2**

### Property 13: OWNER Role Full Access

*For any* request by a user with OWNER role, the system SHALL allow the operation regardless of endpoint.

**Validates: Requirements 6.3**

### Property 14: Tenant Data Isolation

*For any* request for business data, the system SHALL verify the requesting user belongs to that business before returning data.

**Validates: Requirements 6.5**

### Property 15: Forecast Storage

*For any* successful forecast response from the ML service, the system SHALL store the predictions in the Forecast table.

**Validates: Requirements 7.2**

### Property 16: Forecast Validation Error

*For any* forecast request without sales history, the system SHALL return a 400 error.

**Validates: Requirements 7.3**

### Property 17: ML Service Unavailable Error

*For any* forecast request when the ML service is unavailable, the system SHALL return a 503 error with a meaningful message.

**Validates: Requirements 7.4**

### Property 18: 7-Day Forecast Response

*For any* successful forecast request, the response SHALL contain predictions for exactly 7 days.

**Validates: Requirements 7.6**

### Property 19: Sales History Date Range

*For any* sales history request, the system SHALL only return sales from the last 90 days by default.

**Validates: Requirements 8.5**

### Property 20: Sales History Fields

*For any* sales history response, the data SHALL include date and quantity for each sale record.

**Validates: Requirements 8.2**

### Property 21: Stock Analysis Fields

*For any* stock analysis response, the result SHALL include days of stock remaining, turnover rate, and restock priority.

**Validates: Requirements 9.2**

### Property 22: Low Stock Priority Flag

*For any* product where current stock is below the lowStockThreshold, the analysis SHALL flag it as HIGH priority for restocking.

**Validates: Requirements 9.3**

### Property 23: ML Validation Errors

*For any* invalid request to the ML service, the response SHALL include detailed validation error messages.

**Validates: Requirements 10.3**

### Property 24: ML Model Fallback

*For any* forecast request when the ML model fails to load, the system SHALL fall back to simple moving average calculation and produce deterministic results.

**Validates: Requirements 11.1, 11.3**

### Property 25: Numpy Fallback

*For any* forecast request when numpy is unavailable, the system SHALL use Python built-in statistics module and log a warning.

**Validates: Requirements 11.2, 11.4**

### Property 26: Tool Error Handling

*For any* API failure in Mastra tools, the tool SHALL return a structured error response rather than throwing an unhandled exception.

**Validates: Requirements 12.5**

### Property 27: Tool Typed Responses

*For any* successful tool execution, the response SHALL match the defined Zod output schema.

**Validates: Requirements 12.6, 13.2**

### Property 28: Store State Management

*For any* store operation, the store SHALL properly handle loading, error, and data states.

**Validates: Requirements 14.6**

### Property 29: Forecast Chart Data

*For any* forecast data displayed in the chart, it SHALL show predicted demand for exactly 7 days.

**Validates: Requirements 16.2**

### Property 30: Chat Message History

*For any* agent response received, the message SHALL appear in the chat history and be accessible for display.

**Validates: Requirements 17.3**

### Property 31: Chat Loading State

*For any* message sent to the agent while awaiting response, the chat panel SHALL display a loading indicator.

**Validates: Requirements 17.5**

## Error Handling

### API Error Handling Patterns

#### Validation Errors

When Zod validation fails, return a 400 status with flattened error details:

```typescript
// apps/api/src/middleware/validate.ts
export function validate<T>(schema: z.ZodType<T>, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      res.status(400).json({ error: result.error.flatten() });
      return;
    }
    req[source] = result.data;
    next();
  };
}
```

#### HTTP Error Factory

Create utility for common HTTP errors:

```typescript
// apps/api/src/lib/errors.ts
export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const NotFoundError = (resource: string) => new AppError(404, `${resource} not found`);
export const UnauthorizedError = (message = 'Unauthorized') => new AppError(401, message);
export const ForbiddenError = (message = 'Forbidden') => new AppError(403, message);
export const ValidationError = (message: string) => new AppError(400, message);
export const InternalError = (message = 'Internal server error') => new AppError(500, message);
```

#### Global Error Middleware

```typescript
// apps/api/src/middleware/error.ts
export function errorMiddleware(err: Error, req: Request, res: Response, next: NextFunction) {
  const logger = getLogger();
  
  if (err instanceof AppError) {
    logger.warn({ err, path: req.path }, 'Operational error');
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  
  // Unknown errors - log full details but don't expose to client
  logger.error({ err, path: req.path, stack: err.stack }, 'Unhandled error');
  res.status(500).json({ error: 'Internal server error' });
}
```

#### Async Error Wrapper

Wrap async route handlers to catch rejections:

```typescript
// apps/api/src/middleware/asyncHandler.ts
export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// Usage: router.get('/products', asyncHandler(getProducts));
```

#### Error Response Format

All API errors follow a consistent format:

```typescript
// Validation error (400)
{ error: { field_errors: { name: ['Required'] }, form_errors: [] } }

// Operational error (401, 403, 404)
{ error: 'Resource not found' }

// Internal error (500) - generic message only
{ error: 'Internal server error' }
```

### ML Service Error Handling

#### FastAPI Exception Handlers

```python
# apps/ml-service/main.py
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

app = FastAPI()

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={
            "error": "Validation error",
            "details": exc.errors()
        }
    )

@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    # Log full error internally, return generic message
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"error": "Internal forecasting service error"}
    )
```

#### Forecast Endpoint Errors

| Scenario | Status Code | Response |
|----------|-------------|----------|
| Missing productId | 422 | `{ "error": "Validation error", "details": [...] }` |
| Empty sales history | 422 | `{ "error": "Sales history required" }` |
| Insufficient data (< 7 days) | 200 | Forecast with confidenceWarning |
| ML model unavailable | 200 | Forecast using fallback algorithm |
| Internal calculation error | 500 | `{ "error": "Internal forecasting service error" }` |

#### Stock Analysis Errors

| Scenario | Status Code | Response |
|----------|-------------|----------|
| Product not found | 404 | `{ "error": "Product not found" }` |
| Zero sales (no history) | 200 | daysOfStockRemaining: Infinity, confidenceWarning |
| Division by zero | 200 | Return with warning, default values |

### Mastra Agent Error Handling

#### Tool Error Handling

Each tool must catch errors and return structured responses:

```typescript
// src/mastra/tools/get-inventory-status.ts
import { z } from 'zod';

const inputSchema = z.object({
  businessId: z.string().uuid(),
});

const outputSchema = z.object({
  success: z.boolean(),
  data: z.array(ProductSchema).optional(),
  error: z.string().optional(),
});

export const getInventoryStatus = {
  inputSchema,
  outputSchema,
  execute: async ({ businessId }: { businessId: string }) => {
    try {
      const response = await fetch(`${process.env.API_BASE_URL}/api/products?businessId=${businessId}`);
      if (!response.ok) {
        return { 
          success: false, 
          error: `API error: ${response.status} ${response.statusText}` 
        };
      }
      const data = await response.json();
      return { success: true, data };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      return { success: false, error: `Failed to fetch inventory: ${message}` };
    }
  },
};
```

#### Agent Error Recovery

```typescript
// src/mastra/agents/inventory-agent.ts
const agent = new Agent({
  name: 'Inventory Agent',
  tools: [getInventoryStatus, analyzeSlowMoving, getRestockRecommendations],
  instructions: `You are an inventory management assistant...`,
  onError: ({ error }) => {
    // Log error to monitoring
    console.error('Agent error:', error);
    return 'I encountered an issue analyzing your inventory. Please try again or contact support if the problem persists.';
  },
});
```

#### Tool Timeout Handling

```typescript
const fetchWithTimeout = async (url: string, options: RequestInit, timeout = 5000) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return response;
  } catch (err) {
    clearTimeout(id);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Request timeout');
    }
    throw err;
  }
};
```

### Frontend Error States

#### Store Error Handling

```typescript
// apps/dashboard/src/stores/productsStore.ts
interface ProductsState {
  products: Product[];
  loading: boolean;
  error: string | null;
  fetchProducts: () => Promise<void>;
}

export const createProductsStore = () => {
  return create<ProductsState>((set) => ({
    products: [],
    loading: false,
    error: null,
    
    fetchProducts: async () => {
      set({ loading: true, error: null });
      try {
        const response = await fetch('/api/products');
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to fetch products');
        }
        const products = await response.json();
        set({ products, loading: false });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'An unexpected error occurred';
        set({ error: message, loading: false });
      }
    },
  }));
};
```

#### Component Error Boundaries

```typescript
// apps/dashboard/src/components/ErrorBoundary.tsx
import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };
  
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }
  
  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="error-container">
          <h2>Something went wrong</h2>
          <p>{this.state.error?.message}</p>
          <button onClick={() => this.setState({ hasError: false, error: null })}>
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
```

#### Loading and Error UI Patterns

**Data Fetching Component**:

```typescript
function ProductsList() {
  const { products, loading, error, fetchProducts } = useProductsStore();
  
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);
  
  if (loading) {
    return <Spinner />;
  }
  
  if (error) {
    return (
      <div className="error-state">
        <Alert variant="error">{error}</Alert>
        <Button onClick={fetchProducts}>Retry</Button>
      </div>
    );
  }
  
  return <ProductTable products={products} />;
}
```

#### Form Validation Errors

```typescript
// Using react-hook-form with zodResolver
const productSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  sku: z.string().min(1, 'SKU is required'),
  currentStock: z.number().int().min(0, 'Stock cannot be negative'),
});

function ProductForm() {
  const form = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
  });
  
  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <input {...register('name')} />
      {form.formState.errors.name && (
        <span className="error">{form.formState.errors.name.message}</span>
      )}
      {/* ... */}
    </form>
  );
}
```

## Testing Strategy

### Unit Test Approach

#### API Layer (Vitest + Supertest)

**Test Structure**:

```
apps/api/src/__tests__/
├── middleware/
│   ├── validate.test.ts
│   ├── error.test.ts
│   └── cache.test.ts
├── routes/
│   ├── products.test.ts
│   ├── sales.test.ts
│   └── forecast.test.ts
└── lib/
    └── logger.test.ts
```

**Example: Validation Middleware Test**

```typescript
// apps/api/src/__tests__/middleware/validate.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validate } from '../../middleware/validate';
import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';

const mockRequest = (body: any) => ({ body } as Request);
const mockResponse = () => {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};
const mockNext = vi.fn() as NextFunction;

describe('validate middleware', () => {
  const schema = z.object({
    name: z.string().min(1),
    price: z.number().positive(),
  });

  it('should pass valid data and call next', () => {
    const req = mockRequest({ name: 'Product', price: 10 });
    const res = mockResponse();
    
    validate(schema)(req, res, mockNext);
    
    expect(mockNext).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should return 400 for invalid data', () => {
    const req = mockRequest({ name: '', price: -5 });
    const res = mockResponse();
    
    validate(schema)(req, res, mockNext);
    
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalled();
    expect(mockNext).not.toHaveBeenCalled();
  });
});
```

**Example: Route Test with Supertest**

```typescript
// apps/api/src/__tests__/routes/products.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../../index';

describe('GET /api/products', () => {
  it('should return products for authenticated user', async () => {
    const response = await request(app)
      .get('/api/products')
      .set('Authorization', 'Bearer valid-token');
    
    expect(response.status).toBe(200);
    expect(response.body).toBeInstanceOf(Array);
  });

  it('should return 401 for unauthenticated request', async () => {
    const response = await request(app).get('/api/products');
    expect(response.status).toBe(401);
  });
});
```

#### ML Service (pytest)

**Test Structure**:

```
apps/ml-service/
├── tests/
│   ├── test_forecast.py
│   ├── test_stock_analysis.py
│   └── test_models.py
├── conftest.py (fixtures)
└── pytest.ini
```

**Example: Forecast Endpoint Test**

```python
# apps/ml-service/tests/test_forecast.py
import pytest
from httpx import AsyncClient
from main import app

@pytest.mark.asyncio
async def test_forecast_success():
    async with AsyncClient(app=app, base_url="http://test") as client:
        response = await client.post(
            "/forecast",
            json={
                "productId": "123e4567-e89b-12d3-a456-426614174000",
                "salesHistory": [
                    {"date": "2024-01-01", "quantity": 10},
                    {"date": "2024-01-02", "quantity": 15},
                    {"date": "2024-01-03", "quantity": 12},
                ]
            }
        )
    
    assert response.status_code == 200
    data = response.json()
    assert len(data["forecast"]) == 7
    assert all("demand" in day for day in data["forecast"])

@pytest.mark.asyncio
async def test_forecast_validation_error():
    async with AsyncClient(app=app, base_url="http://test") as client:
        response = await client.post(
            "/forecast",
            json={"productId": "123", "salesHistory": []}
        )
    
    assert response.status_code == 422
```

#### Mastra Agents (Vitest)

**Test Structure**:

```
src/mastra/
├── __tests__/
│   ├── agents/
│   │   └── inventory-agent.test.ts
│   └── tools/
│       ├── get-inventory-status.test.ts
│       └── analyze-slow-moving.test.ts
```

**Example: Tool Unit Test**

```typescript
// src/mastra/__tests__/tools/get-inventory-status.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getInventoryStatus } from '../../tools/get-inventory-status';

global.fetch = vi.fn();

describe('getInventoryStatus tool', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return inventory data on success', async () => {
    const mockProducts = [{ id: '1', name: 'Product', currentStock: 100 }];
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => mockProducts,
    } as any);

    const result = await getInventoryStatus.execute({ businessId: 'uuid-1' });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockProducts);
  });

  it('should return error on API failure', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Error',
    } as any);

    const result = await getInventoryStatus.execute({ businessId: 'uuid-1' });

    expect(result.success).toBe(false);
    expect(result.error).toContain('API error');
  });
});
```

#### Dashboard (Vitest + Testing Library)

**Test Structure**:

```
apps/dashboard/src/
├── __tests__/
│   ├── components/
│   │   ├── ForecastChart.test.tsx
│   │   └── AIChatPanel.test.tsx
│   ├── stores/
│   │   └── productsStore.test.ts
│   └── pages/
│       └── Dashboard.test.tsx
```

**Example: Component Test**

```typescript
// apps/dashboard/src/__tests__/components/ForecastChart.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ForecastChart } from '../../components/ForecastChart';

describe('ForecastChart', () => {
  const mockForecastData = [
    { date: '2024-01-01', demand: 10, confidence: 0.9 },
    { date: '2024-01-02', demand: 12, confidence: 0.85 },
  ];

  it('should render forecast data', () => {
    render(<ForecastChart data={mockForecastData} />);
    
    expect(screen.getByText('Demand Forecast')).toBeInTheDocument();
  });

  it('should show loading state', () => {
    render(<ForecastChart data={[]} loading={true} />);
    
    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
  });

  it('should handle user interaction with tooltip', async () => {
    const user = userEvent.setup();
    render(<ForecastChart data={mockForecastData} />);
    
    // Hover over chart point
    await user.hover(screen.getByText('10'));
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });
});
```

**Example: Store Test**

```typescript
// apps/dashboard/src/__tests__/stores/productsStore.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { createProductsStore } from '../../stores/productsStore';

global.fetch = vi.fn();

describe('productsStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch products successfully', async () => {
    const mockProducts = [{ id: '1', name: 'Product' }];
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => mockProducts,
    } as any);

    const { result } = renderHook(() => createProductsStore());

    await act(async () => {
      await result.current.fetchProducts();
    });

    expect(result.current.products).toEqual(mockProducts);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should handle fetch error', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      status: 500,
    } as any);

    const { result } = renderHook(() => createProductsStore());

    await act(async () => {
      await result.current.fetchProducts();
    });

    expect(result.current.error).toBeTruthy();
    expect(result.current.loading).toBe(false);
  });
});
```

### Integration Test Approach

#### API Integration Tests

```typescript
// apps/api/src/__tests__/integration/products-flow.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../../index';
import { prisma } from '../../lib/prisma';

describe('Products CRUD Integration', () => {
  const testProduct = {
    name: 'Test Product',
    sku: 'TEST-001',
    category: 'Electronics',
    currentStock: 100,
    lowStockThreshold: 20,
    unitPrice: 29.99,
    costPrice: 15.00,
  };

  let productId: string;

  afterAll(async () => {
    // Clean up test data
    await prisma.product.deleteMany({ where: { sku: 'TEST-001' } });
  });

  it('should create a product', async () => {
    const response = await request(app)
      .post('/api/products')
      .set('Authorization', 'Bearer valid-token')
      .send(testProduct);

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id');
    productId = response.body.id;
  });

  it('should retrieve the created product', async () => {
    const response = await request(app)
      .get(`/api/products/${productId}`)
      .set('Authorization', 'Bearer valid-token');

    expect(response.status).toBe(200);
    expect(response.body.name).toBe(testProduct.name);
  });

  it('should update the product', async () => {
    const response = await request(app)
      .put(`/api/products/${productId}`)
      .set('Authorization', 'Bearer valid-token')
      .send({ currentStock: 50 });

    expect(response.status).toBe(200);
    expect(response.body.currentStock).toBe(50);
  });

  it('should delete the product', async () => {
    const response = await request(app)
      .delete(`/api/products/${productId}`)
      .set('Authorization', 'Bearer valid-token');

    expect(response.status).toBe(204);
  });
});
```

#### Cross-Service Integration

```typescript
// apps/api/src/__tests__/integration/forecast-flow.test.ts
describe('Forecast Flow Integration', () => {
  it('should create sales, get forecast, and verify storage', async () => {
    // 1. Create product
    const product = await createProduct({ name: 'Test', sku: 'TEST' });
    
    // 2. Create sales history
    for (let i = 0; i < 10; i++) {
      await createSale({
        productId: product.id,
        quantity: 10 + i,
        date: new Date(Date.now() - i * 86400000),
      });
    }

    // 3. Request forecast
    const response = await request(app)
      .post('/api/forecast')
      .send({ productId: product.id });

    expect(response.status).toBe(200);
    expect(response.body.forecast).toHaveLength(7);

    // 4. Verify forecast stored in database
    const storedForecast = await prisma.forecast.findMany({
      where: { productId: product.id },
    });
    expect(storedForecast).toHaveLength(7);
  });
});
```

### Property-Based Testing Approach

Using **fast-check** for TypeScript and **hypothesis** for Python:

#### API Input Validation

```typescript
// apps/api/src/__tests__/properties/validation-properties.test.ts
import { describe, it, expect } from 'vitest';
import { fc, test as fcTest } from 'fast-check';
import { ProductSchema } from '../../schemas';

fcTest('ProductSchema should accept valid products', () => {
  fc.assert(
    fc.property(
      fc.uuid(),
      fc.string({ minLength: 1, maxLength: 100 }),
      fc.string({ minLength: 1, maxLength: 50 }),
      fc.integer({ min: 0, max: 1000000 }),
      fc.integer({ min: 0, max: 1000 }),
      fc.float({ min: 0.01, max: 100000 }),
      fc.float({ min: 0.01, max: 100000 }),
      (id, name, sku, stock, threshold, price, cost) => {
        const result = ProductSchema.safeParse({
          id,
          name,
          sku,
          category: 'Test',
          currentStock: stock,
          lowStockThreshold: threshold,
          unitPrice: price,
          costPrice: cost,
          businessId: id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        expect(result.success).toBe(true);
      }
    ),
    { numRuns: 100 }
  );
});

fcTest('ProductSchema should reject negative stock', () => {
  fc.assert(
    fc.property(fc.integer({ max: -1 }), (negativeStock) => {
      const result = ProductSchema.safeParse({
        id: fc.sample(fc.uuid(), 1)[0],
        name: 'Test',
        sku: 'TEST',
        category: 'Test',
        currentStock: negativeStock,
        lowStockThreshold: 10,
        unitPrice: 10,
        costPrice: 5,
        businessId: fc.sample(fc.uuid(), 1)[0],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      expect(result.success).toBe(false);
    })
  );
});
```

#### ML Service Properties

```python
# apps/ml-service/tests/test_forecast_properties.py
from hypothesis import given, settings, strategies as st
from main import calculate_moving_average

@given(st.lists(st.integers(min_value=0, max_value=1000), min_size=7, max_size=100))
@settings(max_examples=100)
def test_moving_average_returns_value_in_range(sales_history):
    """Moving average should always be within the range of input values."""
    result = calculate_moving_average(sales_history)
    assert min(sales_history) <= result <= max(sales_history)

@given(st.lists(st.integers(min_value=0, max_value=1000), min_size=7, max_size=100))
@settings(max_examples=100)
def test_moving_average_deterministic(sales_history):
    """Same input should always produce same output."""
    result1 = calculate_moving_average(sales_history)
    result2 = calculate_moving_average(sales_history)
    assert result1 == result2
```

### Coverage Requirements

Per the testing policy, the following minimum coverage thresholds must be enforced:

| Package | Minimum Line Coverage | Configuration |
|---------|----------------------|---------------|
| `apps/api` | 70% | `vitest.config.ts` - `coverage.thresholds.lines` |
| `apps/dashboard` | 60% | `vitest.config.ts` - `coverage.thresholds.lines` |
| `src/mastra` | 60% | `vitest.config.ts` - `coverage.thresholds.lines` |
| `apps/ml-service` | 70% | `pytest.ini` - `cov_fail_under` |

#### Vitest Coverage Config

```typescript
// apps/api/vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 60,
        statements: 70,
      },
    },
  },
});
```

#### Pytest Coverage Config

```ini
# apps/ml-service/pytest.ini
[pytest]
testpaths = tests
python_files = test_*.py
python_classes = Test*
python_functions = test_*

[coverage:run]
source = .
omit =
    */tests/*
    */venv/*

[coverage:report]
precision = 2
show_missing = True

[coverage:report]
cov_fail_under = 70
```

### Test Execution Commands

```bash
# API tests
cd apps/api && npm run test -- --run

# Run with coverage
cd apps/api && npm run test -- --run --coverage

# Dashboard tests
cd apps/dashboard && npm run test -- --run

# Mastra tests
npm run test -- --run

# ML Service tests
cd apps/ml-service && pytest

# All tests with coverage
npm run test:all -- --run && cd apps/ml-service && pytest --cov
```

### File Structure

```
apps/api/src/
├── schemas/
│   └── index.ts (exports all schemas)
├── middleware/
│   ├── validate.ts
│   ├── error.ts
│   └── cache.ts
├── lib/
│   └── logger.ts
└── routes/
    ├── forecast.ts (new)
    └── sales-history.ts (new)

apps/ml-service/
├── main.py (enhanced)
└── models.py (new Pydantic models)

src/mastra/
├── agents/
│   └── inventory-agent.ts (updated)
└── tools/
    └── api-client.ts (new)

apps/dashboard/src/
├── stores/
│   ├── productsStore.ts
│   ├── salesStore.ts
│   ├── alertsStore.ts
│   └── forecastStore.ts
├── components/
│   └── layout/
│       ├── navigationConfig.ts
│       ├── useSidebarVisibility.ts
│       └── useResponsive.ts
├── components/
│   ├── ForecastChart.tsx
│   └── AIChatPanel.tsx
└── pages/
    └── Dashboard.tsx (updated)

Dockerfile.api
Dockerfile.ml-service
Dockerfile.dashboard
docker-compose.yml
```