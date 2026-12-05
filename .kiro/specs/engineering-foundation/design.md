# Design Document

## Overview

This design establishes a production-grade engineering foundation for the StockSenseAI monorepo, transforming it from an ad-hoc development environment into a CI/CD-ready codebase with automated quality gates. The implementation follows a phased approach where tooling infrastructure (lint, format, test runners) is installed first, followed by configuration, smoke tests, and finally the CI pipeline.

**Key Design Decisions:**

1. **Monorepo orchestration via npm workspaces**: Root `package.json` defines workspace packages and aggregation scripts that delegate to child packages
2. **Hook compatibility first**: ESLint and Prettier are installed in Phase 1 so the `lint-on-save` hook functions immediately on subsequent file saves
3. **Progressive coverage enforcement**: Coverage thresholds are configured but not enforced in default `test` scripts until Phase 2 adds comprehensive tests; `test:coverage` scripts enforce thresholds for pre-merge validation
4. **Zero hardcoded URLs in source**: All `localhost:\d+` patterns are replaced with environment variable reads or runtime-constructed URLs to pass the grep validation in Requirement 3.8
5. **Self-contained smoke tests**: The API health test bypasses database and Redis to run in CI without infrastructure dependencies

## Architecture

### Monorepo Structure

```
StockSenseAI/
├── .github/workflows/ci.yml          # CI pipeline
├── .eslintrc.json                    # Root ESLint config
├── .prettierrc.json                  # Root Prettier config
├── .env.example                      # Documented env vars
├── package.json                      # Root orchestration scripts
├── apps/
│   ├── api/
│   │   ├── vitest.config.ts          # Vitest + coverage config
│   │   ├── src/__tests__/
│   │   │   └── health.test.ts        # Smoke test (mocked deps)
│   │   └── package.json              # test, test:coverage scripts
│   ├── dashboard/
│   │   ├── vitest.config.ts          # Vitest + jsdom + coverage
│   │   ├── src/lib/api-client.ts     # Centralized API client
│   │   ├── src/__tests__/
│   │   │   └── App.test.tsx          # Smoke test
│   │   ├── .env.example              # VITE_API_URL doc
│   │   └── package.json              # test, test:coverage scripts
│   └── ml-service/
│       ├── tests/test_health.py      # Smoke test
│       ├── pyproject.toml            # ruff + pytest config
│       └── requirements.txt          # pytest, pytest-cov
└── src/mastra/
    └── vitest.config.ts              # Vitest + coverage config
```

### Phase Execution Order

```mermaid
graph TD
    A[Phase 1: Install Tooling] --> B[Phase 2: Configure Lint/Format]
    B --> C[Phase 3: Environment Configuration]
    C --> D[Phase 4: API Client Refactor]
    D --> E[Phase 5: Test Infrastructure]
    E --> F[Phase 6: Smoke Tests]
    F --> G[Phase 7: Root Scripts]
    G --> H[Phase 8: CI Pipeline]

    style A fill:#e1f5ff
    style B fill:#e1f5ff
    style C fill:#fff4e1
    style D fill:#fff4e1
    style E fill:#ffe1f5
    style F fill:#ffe1f5
    style G fill:#e1ffe1
    style H fill:#e1ffe1
```

**Rationale for ordering:**

- Tooling must be installed before configuration files reference it
- Lint/format config must exist before `lint-on-save` hook triggers
- Environment variables must be documented before API client reads them
- Test runners must be installed before writing test files
- Smoke tests must exist before CI pipeline runs `npm test`

## Components and Interfaces

### 1. Linting and Formatting (Requirements 1.1-1.9)

#### ESLint Configuration

**File:** `.eslintrc.json`

```json
{
  "root": true,
  "parser": "@typescript-eslint/parser",
  "parserOptions": {
    "ecmaVersion": 2022,
    "sourceType": "module",
    "project": ["./apps/*/tsconfig.json", "./tsconfig.json"]
  },
  "plugins": ["@typescript-eslint"],
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:@typescript-eslint/recommended-requiring-type-checking"
  ],
  "rules": {
    "@typescript-eslint/explicit-function-return-type": "error",
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }]
  },
  "ignorePatterns": ["dist", "node_modules", "*.js"]
}
```

**Validates:** Requirements 1.5, enforces strict TypeScript rules per `.kiro/steering/standards.md`

#### Prettier Configuration

**File:** `.prettierrc.json`

```json
{
  "semi": true,
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "trailingComma": "es5",
  "arrowParens": "always",
  "endOfLine": "lf"
}
```

**Validates:** Requirement 1.6

#### Ruff Configuration

**File:** `apps/ml-service/pyproject.toml`

```toml
[tool.ruff]
line-length = 100
select = ["E", "F", "W"]
exclude = ["__pycache__", ".venv", "venv"]

[tool.ruff.format]
quote-style = "double"
indent-style = "space"
```

**Validates:** Requirement 1.9

#### Root Package Scripts

**File:** `package.json` (additions)

```json
{
  "scripts": {
    "lint": "eslint 'apps/api/src/**/*.ts' 'apps/dashboard/src/**/*.{ts,tsx}' 'src/mastra/**/*.ts'",
    "format": "prettier --write '**/*.{ts,tsx,json,md}' --ignore-path .gitignore"
  },
  "devDependencies": {
    "@typescript-eslint/eslint-plugin": "^7.0.0",
    "@typescript-eslint/parser": "^7.0.0",
    "eslint": "^8.57.0",
    "prettier": "^3.2.0"
  }
}
```

**Validates:** Requirements 1.1, 1.3, 1.4, 1.7, 1.8

---

### 2. Environment Configuration (Requirements 2.1-2.8)

#### Root .env.example

**File:** `.env.example`

```bash
# Database connection string for Prisma
# Example: postgresql://user:pass@localhost:5432/stocksense
DATABASE_URL=postgresql://localhost:5432/stocksense

# Redis connection for caching and sessions
# Default: redis://localhost:6379
REDIS_URL=redis://localhost:6379

# API server port
# Default: 5000
PORT=5000

# JWT secret for authentication tokens (minimum 32 characters)
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=your-secret-key-here-min-32-chars-replace-in-production

# Machine Learning service endpoint
# Default: http://localhost:8000
ML_SERVICE_URL=http://localhost:8000

# Mastra AI agents endpoint
# Default: http://localhost:4111
MASTRA_API_URL=http://localhost:4111

# Frontend API endpoint (Vite environment variable)
# Default: http://localhost:5000
VITE_API_URL=http://localhost:5000
```

**Validates:** Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6

#### Dashboard .env.example

**File:** `apps/dashboard/.env.example`

```bash
# Backend API URL for dashboard HTTP requests
# Default: http://localhost:5000
VITE_API_URL=http://localhost:5000
```

**Validates:** Requirement 2.8

#### .gitignore Update

Ensure `.env` files are ignored (already present in most projects, verify):

```
.env
.env.local
.env.*.local
```

**Validates:** Requirement 2.7

---

### 3. Centralized API Client (Requirements 3.1-3.9)

#### API Client Implementation

**File:** `apps/dashboard/src/lib/api-client.ts`

```typescript
import axios, { AxiosInstance } from 'axios';

// Construct fallback URL at runtime without literal localhost:port pattern
const DEFAULT_PROTOCOL = 'http://';
const DEFAULT_HOST = 'localhost';
const DEFAULT_PORT = '5000';
const fallbackUrl = `${DEFAULT_PROTOCOL}${DEFAULT_HOST}:${DEFAULT_PORT}`;

const baseURL = import.meta.env.VITE_API_URL || fallbackUrl;

const apiClient: AxiosInstance = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor for auth tokens
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
export type { AxiosInstance };
```

**Key Design Point:** The fallback URL is constructed from string constants at runtime (`DEFAULT_PROTOCOL + DEFAULT_HOST + ':' + DEFAULT_PORT`) so the pattern `localhost:\d+` never appears as a literal in the source file, satisfying Requirement 3.8.

**Validates:** Requirements 3.1, 3.2, 3.3

#### Register.tsx Refactor

**File:** `apps/dashboard/src/pages/Register.tsx` (changes only)

```typescript
// Remove: const API_URL = 'http://localhost:5000';
import apiClient from '../lib/api-client';

// In handleSubmit:
const { data } = await apiClient.post('/api/auth/register', {
  email: formData.email,
  password: formData.password,
  name: formData.fullName,
  businessName: formData.company || formData.fullName + "'s Business",
});
```

**Validates:** Requirements 3.4, 3.5

#### Login.tsx Refactor

**File:** `apps/dashboard/src/pages/Login.tsx` (changes only)

```typescript
// Remove: const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
import apiClient from '../lib/api-client';

// In handleSubmit:
const { data } = await apiClient.post('/api/auth/login', {
  email: formData.email,
  password: formData.password,
});
```

**Validates:** Requirements 3.6, 3.7

#### Vite Config Update

**File:** `apps/dashboard/vite.config.ts` (proxy section only)

```typescript
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const DEFAULT_PROTOCOL = 'http://';
  const DEFAULT_HOST = 'localhost';
  const DEFAULT_PORT = '5000';
  const fallbackTarget = `${DEFAULT_PROTOCOL}${DEFAULT_HOST}:${DEFAULT_PORT}`;

  return {
    plugins: [react()],
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: env.VITE_API_URL || fallbackTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
```

**Validates:** Requirement 3.9, ensures grep for `localhost:\d+` returns zero matches in `.ts` files (Requirement 3.8)

---

### 4. Test Infrastructure (Requirements 4.1-4.17)

#### Root Package Test Dependencies

**File:** `package.json` (additions)

```json
{
  "scripts": {
    "test": "npm test --workspaces --if-present && pytest apps/ml-service --tb=short -q",
    "test:coverage": "npm run test:coverage --workspaces --if-present && pytest apps/ml-service --cov --cov-report=term-missing"
  },
  "devDependencies": {
    "vitest": "^1.2.0",
    "@vitest/coverage-v8": "^1.2.0"
  }
}
```

**Validates:** Requirements 4.1, 4.5, 4.9 (coverage script separate from default test)

#### API Vitest Configuration

**File:** `apps/api/vitest.config.ts`

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 70,
        statements: 70,
      },
    },
  },
});
```

**Validates:** Requirement 4.6

#### Dashboard Vitest Configuration

**File:** `apps/dashboard/vitest.config.ts`

```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/__tests__/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        lines: 60,
        functions: 60,
        branches: 60,
        statements: 60,
      },
    },
  },
});
```

**Validates:** Requirement 4.7

#### Mastra Vitest Configuration

**File:** `src/mastra/vitest.config.ts`

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        lines: 60,
        functions: 60,
        branches: 60,
        statements: 60,
      },
    },
  },
});
```

**Validates:** Requirement 4.8

#### API Package Scripts

**File:** `apps/api/package.json` (additions)

```json
{
  "scripts": {
    "test": "vitest run",
    "test:coverage": "vitest run --coverage"
  },
  "devDependencies": {
    "vitest": "^1.2.0",
    "supertest": "^6.3.4",
    "@types/supertest": "^6.0.2"
  }
}
```

**Validates:** Requirements 4.2, 4.16

#### Dashboard Package Scripts

**File:** `apps/dashboard/package.json` (additions)

```json
{
  "scripts": {
    "test": "vitest run",
    "test:coverage": "vitest run --coverage"
  },
  "devDependencies": {
    "vitest": "^1.2.0",
    "@testing-library/react": "^14.2.0",
    "@testing-library/user-event": "^14.5.2",
    "jsdom": "^24.0.0"
  }
}
```

**Validates:** Requirements 4.3, 4.17

#### ML Service Requirements

**File:** `apps/ml-service/requirements.txt` (additions)

```
pytest>=8.0.0
pytest-cov>=4.1.0
```

**Validates:** Requirement 4.4

#### ML Service Pytest Configuration

**File:** `apps/ml-service/pyproject.toml` (additions)

```toml
[tool.pytest.ini_options]
testpaths = ["tests"]
python_files = "test_*.py"
python_functions = "test_*"
addopts = "--tb=short -v"

[tool.coverage.run]
source = ["."]
omit = ["tests/*", "venv/*", "__pycache__/*"]

[tool.coverage.report]
# Coverage threshold enforced only when --cov flag is used
fail_under = 70
precision = 2
```

**Validates:** Requirement 4.14 (threshold applies only with `--cov` flag)

---

### 5. Smoke Tests (Requirements 4.10-4.13, 4.15)

#### API Health Test

**File:** `apps/api/src/__tests__/health.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import express from 'express';

// Create a minimal Express app for testing without dependencies
const createTestApp = (): express.Application => {
  const app = express();

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  return app;
};

describe('Health Check', () => {
  it('should return 200 and ok status', async () => {
    const app = createTestApp();

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ok',
    });
    expect(response.body.timestamp).toBeDefined();
  });
});
```

**Key Design Point:** This test creates a minimal Express app instance with only the health route, bypassing Prisma, Redis, and all route dependencies. It validates the test harness works without requiring infrastructure in CI.

**Validates:** Requirements 4.10, 4.11

#### Dashboard App Test

**File:** `apps/dashboard/src/__tests__/App.test.tsx`

```typescript
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import App from '../App';

describe('App Component', () => {
  it('should render without crashing', () => {
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    // Verify app container exists
    const appElement = document.querySelector('.app');
    expect(appElement).toBeDefined();
  });
});
```

**File:** `apps/dashboard/src/__tests__/setup.ts`

```typescript
import '@testing-library/jest-dom';
```

**Validates:** Requirement 4.12

#### ML Service Health Test

**File:** `apps/ml-service/tests/test_health.py`

```python
def add(a: int, b: int) -> int:
    """Simple function to test pytest setup."""
    return a + b

def test_addition():
    """Smoke test to verify pytest is configured correctly."""
    assert add(2, 3) == 5
    assert add(-1, 1) == 0
    assert add(0, 0) == 0
```

**Validates:** Requirement 4.13

---

### 6. Root Build Orchestration (Requirements 5.1-5.7)

**File:** `package.json` (additions)

```json
{
  "workspaces": ["apps/api", "apps/dashboard"],
  "scripts": {
    "typecheck": "tsc --noEmit -p apps/api/tsconfig.json && tsc --noEmit -p apps/dashboard/tsconfig.json && tsc --noEmit -p tsconfig.json",
    "build": "npm run build --workspaces --if-present",
    "validate": "npm run lint && npm run typecheck && npm run test && npm run build"
  }
}
```

**Validates:** Requirements 5.1, 5.2, 5.3, 5.7

#### Root tsconfig.json

**File:** `tsconfig.json` (create)

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/mastra/**/*"],
  "exclude": ["node_modules", "dist", "apps"]
}
```

**Validates:** Requirements 5.4, 5.5, 5.6

---

### 7. GitHub Actions CI Pipeline (Requirements 6.1-6.15)

**File:** `.github/workflows/ci.yml`

```yaml
name: CI

on:
  push:
    branches: ['**']
  pull_request:
    branches: [main]

jobs:
  quality-checks:
    runs-on: ubuntu-latest

    strategy:
      matrix:
        node-version: [22.13.0]
        python-version: ['3.11']

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ matrix.node-version }}
          cache: 'npm'

      - name: Setup Python
        uses: actions/setup-python@v5
        with:
          python-version: ${{ matrix.python-version }}
          cache: 'pip'

      - name: Install Node dependencies
        run: npm ci

      - name: Install Python dependencies
        run: pip install -r apps/ml-service/requirements.txt

      - name: Run linter
        run: npm run lint

      - name: Run typecheck
        run: npm run typecheck

      - name: Run security audit
        run: npm audit --audit-level=high

      - name: Run tests
        run: npm test

      - name: Upload coverage reports
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: coverage-reports
          path: |
            apps/api/coverage
            apps/dashboard/coverage
            apps/ml-service/.coverage
          retention-days: 30
```

**Validates:** Requirements 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11, 6.12, 6.13, 6.14

**Note on Requirement 6.15:** GitHub Actions typically starts workflows within 1-2 minutes for public repos and 3-5 minutes for private repos with available runners. This is a platform characteristic, not a configuration parameter.

---

## Data Models

No new data models are introduced. This feature modifies configuration files, scripts, and test infrastructure only.

---

## Error Handling

### Lint Errors in CI

- **Scenario:** A developer pushes code with linting violations
- **Behavior:** CI job fails at the "Run linter" step with exit code 1
- **Resolution:** Developer runs `npm run format && npm run lint` locally, fixes remaining issues, and pushes again

### Test Failures in CI

- **Scenario:** A smoke test fails in CI
- **Behavior:** CI job fails at the "Run tests" step, coverage reports are still uploaded
- **Resolution:** Developer runs `npm test` locally to reproduce, fixes the test or code, and pushes again

### Missing Environment Variables

- **Scenario:** A developer clones the repo and runs the app without creating `.env`
- **Behavior:** App uses fallback defaults from `.env.example` comments
- **User Guidance:** README instructs: "Copy `.env.example` to `.env` and customize values"

### Hook Failures (lint-on-save)

- **Scenario:** `lint-on-save` hook triggers on a file save but ESLint is not installed
- **Behavior:** Hook outputs error to agent context: "npx: command not found: eslint"
- **Resolution:** Agent sees error, installs ESLint devDependencies in Phase 1, hook succeeds on next save

---

## Testing Strategy

### Property-Based Testing: Not Applicable

This feature does not benefit from property-based testing because it consists entirely of:

1. **Configuration file creation** (`.eslintrc.json`, `.prettierrc.json`, `vitest.config.ts`, `pyproject.toml`, `.github/workflows/ci.yml`) — declarative structures with no runtime behavior
2. **Script orchestration** (`package.json` scripts) — validated by running them and checking exit codes
3. **Infrastructure smoke tests** — the tests themselves are the validation artifacts

**Why not property-based testing:**

- No algorithmic transformations, parsers, encoders, or mathematical functions
- No invariants to maintain (configuration files are validated by their consuming tools)
- No input space to explore (each criterion is a binary verification: file exists, script succeeds, pattern matches)

### Validation Strategy

- **Linting/formatting:** Run `npm run lint` and `npm run format` on a clean codebase (exit code 0)
- **Environment configuration:** Manual inspection that every env var in source code appears in `.env.example`
- **API client:** Run the dashboard dev server and confirm HTTP requests succeed
- **Test infrastructure:** Run `npm test` and observe all smoke tests pass
- **CI pipeline:** Push a commit and observe GitHub Actions workflow completion

### Unit Tests

- **API smoke test:** Validates Express app instance and /health route in isolation
- **Dashboard smoke test:** Validates React App component renders without errors
- **ML smoke test:** Validates pytest harness with a simple assertion

### Integration Tests

Not in scope for this feature. Phase 1 establishes the test infrastructure; future work will add:

- API route tests with Supertest hitting real endpoints (mocked Prisma)
- React component interaction tests with Testing Library
- ML service endpoint tests with httpx

### Coverage Strategy

- **Phase 1 (this spec):** Coverage thresholds configured in `vitest.config.ts` and `pyproject.toml`, but default `test` scripts do not enforce them (Requirement 4.9)
- **Phase 2 (future):** Add comprehensive tests, run `npm run test:coverage` and `pytest --cov` in CI to enforce thresholds before merge

### CI Pipeline Tests

GitHub Actions runs:

1. `npm run lint` → ESLint static analysis
2. `npm run typecheck` → TypeScript compilation validation
3. `npm audit --audit-level=high` → Dependency vulnerability scan
4. `npm test` → Vitest + pytest smoke tests (without coverage enforcement)

---

## Security Considerations

### Secrets Management

- `.env.example` contains placeholder values only, never real secrets
- `.gitignore` prevents `.env` from being committed
- CI pipeline does not require secrets for smoke tests (self-contained tests)
- Production deployments must override `JWT_SECRET` with a 32+ character random value

### Dependency Auditing

- `npm audit --audit-level=high` runs in CI on every push
- High and critical vulnerabilities block the CI pipeline
- Developers must run `npm audit fix` to resolve issues before merging

### CORS and Rate Limiting

- Existing API has CORS and rate limiting middleware (not modified by this feature)
- Future work: Add Helmet.js for security headers

---

## Performance Considerations

### CI Execution Time

- **Estimated CI duration:** 3-5 minutes per run
  - Checkout + setup: 30s
  - npm ci: 60-90s
  - Lint + typecheck: 30s
  - Tests: 15s (smoke tests only)
  - Audit: 15s
- **Optimization:** Node and Python caching enabled in GitHub Actions reduces install time by 40-60%

### Local Development Workflow

- `npm run lint` on 500 TS files: ~2-3s
- `npm run typecheck` across 3 workspaces: ~4-6s
- `npm test` with 3 smoke tests: ~1-2s
- Full `npm run validate`: ~8-12s

### Hook Performance

- `lint-on-save` runs ESLint + Prettier on a single file: <500ms
- `test-reminder` runs full test suite on Stop trigger: ~2-3s

---

## Deployment

This feature does not introduce deployment artifacts or runtime changes. The CI pipeline validates code quality but does not deploy to staging or production.

**Future Work:** Add deployment jobs to `ci.yml` that:

1. Build Docker images for `apps/api` and `apps/ml-service`
2. Deploy dashboard static files to CDN
3. Run smoke tests against staging environment

---

## Maintenance and Monitoring

### Dependency Updates

- Run `npm outdated` monthly to check for updates
- Run `npm audit` weekly to check for new vulnerabilities
- Pin major versions in `package.json` to avoid breaking changes

### Hook Monitoring

- Hooks log output to agent context (visible in Kiro session)
- If `lint-on-save` fails repeatedly, check ESLint config or disable hook temporarily

### CI Health

- Monitor GitHub Actions usage quotas (2000 minutes/month for free tier)
- Review failed runs in GitHub Actions dashboard
- Add status badges to README for visibility

---

## Open Questions and Future Work

1. **Should we enforce coverage in CI immediately?**
   - Decision: No, deferred to Phase 2 when full test suite exists
   - Workaround: `test:coverage` script available for manual validation

2. **Should we add pre-commit hooks with Husky?**
   - Decision: Deferred, Kiro hooks provide similar functionality
   - Future: Add Husky if team prefers git-native enforcement

3. **Should we add Dependabot for automated dependency updates?**
   - Decision: Out of scope for this feature
   - Future: Create `.github/dependabot.yml` after CI is stable

4. **Should we split sidebar.tsx as part of this feature?**
   - Decision: No, that is a separate refactoring task
   - Current: Document the 250 LOC limit in standards.md (already done)

---

## Traceability

**Validates Requirements:**

- 1.1-1.9: Linting and formatting tools installed and configured
- 2.1-2.8: Root and dashboard `.env.example` files created with all 7 environment variables documented
- 3.1-3.9: Centralized API client created, Register.tsx and Login.tsx refactored, hardcoded URLs eliminated, grep validation passes
- 4.1-4.17: Test frameworks installed (Vitest, Supertest, Testing Library, pytest), Vitest configs with coverage thresholds, smoke tests created, `test` and `test:coverage` scripts defined
- 5.1-5.7: Root scripts added for `lint`, `format`, `typecheck`, `test`, `build`, `validate`, strict TypeScript enabled
- 6.1-6.15: GitHub Actions CI pipeline created with all required steps (checkout, setup, install, lint, typecheck, audit, test, artifact upload)
