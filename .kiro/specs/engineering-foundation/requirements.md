# Requirements Document

## Introduction

StockSenseAI is a TypeScript and Python monorepo consisting of a React/shadcn dashboard (`apps/dashboard`), an Express API with Prisma (`apps/api`), Mastra AI agents (`src/mastra`), and a Python ML service (`apps/ml-service`). A recent codebase audit identified critical gaps in engineering infrastructure:

- **No automated tests**: Zero test runners or test files exist across all packages
- **No linting or formatting enforcement**: No ESLint, Prettier, or ruff configuration
- **Missing environment configuration**: No `.env.example` file despite multiple environment variables in use (`JWT_SECRET`, `ML_SERVICE_URL`, `MASTRA_API_URL`, `REDIS_URL`, `PORT`, `VITE_API_URL`)
- **Hardcoded URLs**: `localhost:5000` appears directly in `Register.tsx`, `Login.tsx`, and `vite.config.ts`
- **No CI/CD pipeline**: No GitHub Actions workflow for automated quality checks
- **No centralized build orchestration**: No root-level scripts for linting, typechecking, testing, or building the entire monorepo

This feature establishes a production-grade engineering foundation that enables a fresh clone to install, lint, typecheck, build, and pass tests in a single automated flow. The work must be delivered as small, atomic, verifiable commits that allow the new `lint-on-save` and `test-reminder` hooks to function correctly.

## Glossary

- **Monorepo**: A single repository containing multiple distinct packages (`apps/api`, `apps/dashboard`, `apps/ml-service`, `src/mastra`) with independent `package.json` files
- **Workspace**: An npm workspace is a package within the monorepo declared in the root `package.json` `workspaces` array
- **Lint**: Static code analysis to enforce code style and catch errors (ESLint for TypeScript, ruff for Python)
- **Format**: Automated code style normalization (Prettier for TypeScript/JSON/Markdown, ruff for Python)
- **Typecheck**: TypeScript compiler validation without emitting JavaScript (`tsc --noEmit`)
- **Smoke test**: A minimal passing test that validates the test harness is correctly configured
- **Coverage threshold**: Minimum percentage of code lines executed by tests (enforced via Vitest `coverage.thresholds` or pytest `--cov-fail-under`)
- **Environment variable**: Runtime configuration value provided via `.env` file and accessed through `process.env.*` (Node) or `import.meta.env.*` (Vite)
- **API client**: A centralized TypeScript module that wraps HTTP calls to the backend API with typed interfaces
- **CI pipeline**: Continuous Integration automation workflow that runs quality checks on every push and pull request
- **Hook**: A Kiro automation that executes on file events (`.kiro/hooks/*.json`)

## Requirements

### Requirement 1: Install and Configure Linting and Formatting Tools

**User Story:**
As a **developer**, I need **linting and formatting tools installed and configured** so that **code quality is consistent and the `lint-on-save` hook functions correctly**.

#### Acceptance Criteria

1.1 THE **monorepo** SHALL install ESLint and Prettier as devDependencies in the root `package.json`

1.2 THE **monorepo** SHALL install ruff in `apps/ml-service` via `requirements.txt` or document installation in a README

1.3 THE **root package.json** SHALL define a `lint` script that runs ESLint on `apps/api/src/**/*.ts`, `apps/dashboard/src/**/*.{ts,tsx}`, and `src/mastra/**/*.ts`

1.4 THE **root package.json** SHALL define a `format` script that runs Prettier on `**/*.{ts,tsx,json,md}` excluding `node_modules` and `dist`

1.5 THE **root .eslintrc.json** SHALL enable TypeScript strict rules and the `@typescript-eslint` parser

1.6 THE **root .prettierrc.json** SHALL define consistent formatting rules (single quotes, 2-space indent, 100 character line width, trailing commas)

1.7 WHEN the developer runs `npm run lint` from the root, THEN THE **monorepo** SHALL report zero linting errors on a clean codebase

1.8 WHEN the developer runs `npm run format` from the root, THEN THE **monorepo** SHALL format all TypeScript and JSON files

1.9 THE **apps/ml-service** SHALL include ruff configuration in `pyproject.toml` or `ruff.toml` with line-length 100 and select rules E, F, W

### Requirement 2: Generate Root Environment Example File

**User Story:**
As a **new developer cloning the repository**, I need **a documented `.env.example` file** so that **I can configure required environment variables without searching through source code**.

#### Acceptance Criteria

2.1 THE **monorepo root** SHALL contain a `.env.example` file

2.2 THE **.env.example** SHALL document every environment variable referenced in the codebase: `PORT`, `JWT_SECRET`, `REDIS_URL`, `ML_SERVICE_URL`, `MASTRA_API_URL`, `DATABASE_URL`, `VITE_API_URL`

2.3 WHEN an environment variable is documented in `.env.example`, THEN it SHALL include a comment describing its purpose and providing a safe local development default value

2.4 THE **.env.example** SHALL use placeholder values for secrets (e.g., `JWT_SECRET=your-secret-key-here-min-32-chars`)

2.5 THE **.env.example** SHALL use working local defaults for URLs (e.g., `REDIS_URL=redis://localhost:6379`, `VITE_API_URL=http://localhost:5000`)

2.6 THE **.env.example** SHALL be tracked in git

2.7 THE **.gitignore** SHALL prevent `.env` files from being committed

2.8 THE **apps/dashboard/.env.example** SHALL document `VITE_API_URL` with default `http://localhost:5000`

### Requirement 3: Replace Hardcoded URLs with Centralized API Client

**User Story:**
As a **frontend developer**, I need **a typed API client that reads configuration from environment variables** so that **I can deploy to different environments without code changes**.

#### Acceptance Criteria

3.1 THE **apps/dashboard** SHALL contain a new file `src/lib/api-client.ts`

3.2 THE **api-client.ts** SHALL export a configured axios instance with `baseURL` derived from `import.meta.env.VITE_API_URL` with a runtime fallback that constructs the URL from protocol, hostname, and port without embedding a literal `localhost:\d+` pattern

3.3 THE **api-client.ts** SHALL export a TypeScript type for the axios instance

3.4 THE **Register.tsx** SHALL import the API client instead of declaring a local `API_URL` constant

3.5 THE **Register.tsx** SHALL use the API client for all HTTP requests

3.6 THE **Login.tsx** SHALL import the API client instead of declaring a local `API_URL` constant

3.7 THE **Login.tsx** SHALL use the API client for all HTTP requests

3.8 WHEN grepping the dashboard source code for `localhost:\d+`, THEN the search SHALL return zero matches in `.ts` and `.tsx` files

3.9 THE **vite.config.ts** proxy target SHALL read from `process.env.VITE_API_URL` with a runtime fallback that constructs the URL without embedding a literal `localhost:\d+` pattern in the source file

### Requirement 4: Install and Configure Test Frameworks

**User Story:**
As a **developer**, I need **test frameworks installed with passing smoke tests** so that **the `test-reminder` hook can run the test suite and verify new features**.

#### Acceptance Criteria

4.1 THE **root package.json** SHALL install Vitest and `@vitest/coverage-v8` as devDependencies

4.2 THE **apps/api** SHALL install Vitest, Supertest, and `@types/supertest` as devDependencies

4.3 THE **apps/dashboard** SHALL install Vitest, `@testing-library/react`, `@testing-library/user-event`, and `jsdom` as devDependencies

4.4 THE **apps/ml-service** SHALL install pytest and pytest-cov in `requirements.txt`

4.5 THE **root package.json** SHALL define a `test` script that runs `npm test --workspaces --if-present` and `pytest apps/ml-service`

4.6 THE **apps/api** SHALL define a Vitest config at `vitest.config.ts` with coverage thresholds: lines 70%, functions 70%, branches 70%, statements 70%

4.7 THE **apps/dashboard** SHALL define a Vitest config at `vitest.config.ts` with coverage thresholds: lines 60%, functions 60%, branches 60%, statements 60% and environment `jsdom`

4.8 THE **src/mastra** SHALL define a Vitest config at `vitest.config.ts` with coverage thresholds: lines 60%, functions 60%, branches 60%, statements 60%

4.9 THE **root package.json** SHALL define a `test:coverage` script that runs tests with coverage enforcement, while the default `test` script SHALL run tests without failing on coverage thresholds until full test suite is implemented

4.10 THE **apps/api** SHALL contain a smoke test file `src/__tests__/health.test.ts` that tests the Express app instance directly with Supertest without requiring live database or Redis connections

4.11 THE **apps/api** health test SHALL mock or bypass external service dependencies (Prisma, Redis) to ensure tests run in CI without infrastructure

4.12 THE **apps/dashboard** SHALL contain a smoke test file `src/__tests__/App.test.tsx` that verifies the App component renders without crashing

4.13 THE **apps/ml-service** SHALL contain a smoke test file `tests/test_health.py` that verifies a simple function returns expected output

4.14 THE **apps/ml-service** SHALL define pytest configuration in `pytest.ini` or `pyproject.toml` with `--cov-fail-under=70` applied only when running `pytest --cov`

4.15 WHEN the developer runs `npm test` from the root, THEN all smoke tests SHALL pass

4.16 THE **apps/api/package.json** SHALL define a `test` script that runs `vitest run` and a `test:coverage` script that runs `vitest run --coverage`

4.17 THE **apps/dashboard/package.json** SHALL define a `test` script that runs `vitest run` and a `test:coverage` script that runs `vitest run --coverage`

### Requirement 5: Add Root-Level Build Orchestration Scripts

**User Story:**
As a **developer**, I need **root-level scripts to lint, typecheck, test, and build the entire monorepo** so that **I can verify the entire project with a single command**.

#### Acceptance Criteria

5.1 THE **root package.json** SHALL define a `typecheck` script that runs `tsc --noEmit` in `apps/api`, `apps/dashboard`, and the root

5.2 THE **root package.json** SHALL define a `build` script that runs `npm run build --workspaces --if-present`

5.3 THE **root package.json** SHALL define a `validate` script that runs `npm run lint && npm run typecheck && npm run test && npm run build` sequentially

5.4 THE **apps/api/tsconfig.json** SHALL enable `"strict": true` and `"noEmit": true` for typechecking

5.5 THE **apps/dashboard/tsconfig.json** SHALL enable `"strict": true`

5.6 THE **root tsconfig.json** SHALL enable `"strict": true` if it exists, or be created with strict mode

5.7 WHEN the developer runs `npm run validate` from the root, THEN all checks SHALL pass on a clean codebase

### Requirement 6: Create GitHub Actions CI Pipeline

**User Story:**
As a **team lead**, I need **a CI pipeline that runs on every push and PR** so that **quality gates are enforced before merging code**.

#### Acceptance Criteria

6.1 THE **monorepo** SHALL contain a file `.github/workflows/ci.yml`

6.2 THE **ci.yml** SHALL trigger on `push` to any branch and `pull_request` to `main`

6.3 THE **ci.yml** SHALL define a job that runs on `ubuntu-latest` with Node.js version 22.13.0

6.4 THE **ci.yml** SHALL define a job step that checks out the repository

6.5 THE **ci.yml** SHALL define a job step that sets up Node.js with caching enabled for npm

6.6 THE **ci.yml** SHALL define a job step that sets up Python 3.11 with pip caching

6.7 THE **ci.yml** SHALL define a job step that installs Node dependencies with `npm ci`

6.8 THE **ci.yml** SHALL define a job step that installs Python dependencies with `pip install -r apps/ml-service/requirements.txt`

6.9 THE **ci.yml** SHALL define a job step that runs `npm run lint`

6.10 THE **ci.yml** SHALL define a job step that runs `npm run typecheck`

6.11 THE **ci.yml** SHALL define a job step that runs `npm audit --audit-level=high`

6.12 THE **ci.yml** SHALL define a job step that runs `npm test`

6.13 THE **ci.yml** SHALL fail the workflow if any step exits with a non-zero status code

6.14 THE **ci.yml** SHALL upload test coverage reports as artifacts

6.15 WHEN a developer pushes a commit, THEN the CI pipeline SHALL execute within 5 minutes
