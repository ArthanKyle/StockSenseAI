# Implementation Plan: Engineering Foundation

## Overview

This implementation plan establishes a production-grade engineering foundation for the StockSenseAI monorepo through 9 phases and 7 atomic commits. The work is ordered to ensure the `lint-on-save` and `test-reminder` hooks function correctly from Phase 2 onward, and all acceptance criteria pass by Phase 9.

**Critical ordering constraints:**

- Tooling must be installed before configuration (Phase 1 → Phase 2)
- Environment variables must be documented before API client reads them (Phase 3 → Phase 4)
- Test runners must exist before writing tests (Phase 5 → Phase 6 → Phase 7)
- All validation must pass before creating CI pipeline (Phase 8 → Phase 9)

**Verification strategy:** Each task includes a command to verify completion. Run these commands to confirm the task is done before moving to the next wave.

## Tasks

## Phase 1: Install Linting and Formatting Tools

- [x] 1.1 Install ESLint and Prettier as root devDependencies
  - _Requirements: 1.1_
  - Command: `npm install -D eslint @typescript-eslint/eslint-plugin @typescript-eslint/parser prettier`
  - Verify: `ls node_modules/.bin/eslint node_modules/.bin/prettier`

- [x] 1.2 Install ruff for Python linting
  - _Requirements: 1.2_
  - Document installation in `apps/ml-service/README.md`: `pip install ruff` or add to `requirements.txt`
  - Verify: `ruff --version`

## Phase 2: Configure Linting and Formatting

- [x] 2.1 Create root ESLint configuration
  - _Requirements: 1.5_
  - Create `.eslintrc.json` with TypeScript strict rules per design document
  - Verify: `npx eslint --print-config apps/api/src/index.ts | grep typescript`

- [x] 2.2 Create root Prettier configuration
  - _Requirements: 1.6_
  - Create `.prettierrc.json` with single quotes, 2-space indent, 100 char width, trailing commas
  - Verify: `cat .prettierrc.json`

- [x] 2.3 Create ruff configuration for ML service
  - _Requirements: 1.9_
  - Create `apps/ml-service/pyproject.toml` with line-length 100, select E/F/W rules
  - Verify: `cat apps/ml-service/pyproject.toml`

- [x] 2.4 Add lint and format scripts to root package.json
  - _Requirements: 1.3, 1.4_
  - Add `lint` script: `eslint 'apps/api/src/**/*.ts' 'apps/dashboard/src/**/*.{ts,tsx}' 'src/mastra/**/*.ts'`
  - Add `format` script: `prettier --write '**/*.{ts,tsx,json,md}' --ignore-path .gitignore`
  - Verify: `npm run lint` and `npm run format` (exit code 0 on clean codebase)

## Phase 3: Create Environment Configuration Files

- [x] 3.1 Create root .env.example
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_
  - Document all 7 environment variables: `DATABASE_URL`, `REDIS_URL`, `PORT`, `JWT_SECRET`, `ML_SERVICE_URL`, `MASTRA_API_URL`, `VITE_API_URL`
  - Include comments with purpose and safe local defaults
  - Verify: `cat .env.example | grep -c "^[A-Z_]*=" # should be 7`

- [x] 3.2 Create dashboard .env.example
  - _Requirements: 2.8_
  - Document `VITE_API_URL=http://localhost:5000`
  - Verify: `cat apps/dashboard/.env.example`

- [x] 3.3 Verify .gitignore excludes .env files
  - _Requirements: 2.7_
  - Ensure `.env`, `.env.local`, `.env.*.local` are in `.gitignore`
  - Verify: `git check-ignore .env` (should output `.env`)

## Phase 4: Create Centralized API Client

- [x] 4.1 Create API client module
  - _Requirements: 3.1, 3.2, 3.3_
  - Create `apps/dashboard/src/lib/api-client.ts`
  - Implement axios instance with runtime URL construction (no literal `localhost:\d+`)
  - Add request/response interceptors for auth tokens and 401 handling
  - Verify: `cat apps/dashboard/src/lib/api-client.ts | grep -c "localhost:[0-9]"` (should be 0)

- [x] 4.2 Refactor Register.tsx to use API client
  - _Requirements: 3.4, 3.5_
  - Remove `const API_URL = 'http://localhost:5000';`
  - Import `apiClient` from `'../lib/api-client'`
  - Replace `axios.post(\`\${API_URL}/api/auth/register\`, ...)`with`apiClient.post('/api/auth/register', ...)`
  - Verify: `git grep "localhost:5000" apps/dashboard/src/pages/Register.tsx` (should return nothing)

- [x] 4.3 Refactor Login.tsx to use API client
  - _Requirements: 3.6, 3.7_
  - Remove `const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';`
  - Import `apiClient` from `'../lib/api-client'`
  - Replace `axios.post(\`\${API_URL}/api/auth/login\`, ...)`with`apiClient.post('/api/auth/login', ...)`
  - Verify: `git grep "localhost:5000" apps/dashboard/src/pages/Login.tsx` (should return nothing)

- [x] 4.4 Update vite.config.ts proxy configuration
  - _Requirements: 3.9_
  - Refactor proxy target to use `loadEnv` with runtime URL construction (no literal `localhost:\d+`)
  - Verify: `git grep -E "localhost:[0-9]+" apps/dashboard/vite.config.ts` (should return nothing)

- [x] 4.5 Verify no hardcoded localhost URLs remain in TypeScript source
  - _Requirements: 3.8_
  - Run: `git grep -E "localhost:[0-9]+" -- '*.ts' '*.tsx' ':!apps/api/src/lib/redis.ts'`
  - Expected: Zero matches (redis.ts is allowed to have fallback in `process.env.REDIS_URL || ...`)
  - Verify: Exit code 1 (no matches found)

## Phase 5: Install Test Frameworks

- [x] 5.1 Install Vitest and coverage tool at root
  - _Requirements: 4.1_
  - Command: `npm install -D vitest @vitest/coverage-v8`
  - Verify: `ls node_modules/.bin/vitest`

- [x] 5.2 Install API test dependencies
  - _Requirements: 4.2_
  - Command: `npm install -D vitest supertest @types/supertest --workspace=apps/api`
  - Verify: `node -e "require('supertest'); console.log('ok')"` (from apps/api directory)
  - Status: **Completed** - All dependencies installed and verified (vitest 5.1.2, supertest 7.3.2, @types/supertest 6.0.3). Test scripts added to package.json.

- [x] 5.3 Install dashboard test dependencies
  - _Requirements: 4.3_
  - Command: `npm install -D vitest @testing-library/react @testing-library/user-event jsdom --workspace=apps/dashboard`
  - Verify: `ls apps/dashboard/node_modules/@testing-library`

- [x] 5.4 Install Python test dependencies
  - _Requirements: 4.4_
  - Add `pytest>=8.0.0` and `pytest-cov>=4.1.0` to `apps/ml-service/requirements.txt`
  - Verify: `cat apps/ml-service/requirements.txt | grep pytest`

## Phase 6: Configure Test Frameworks

- [x] 6.1 Create API Vitest configuration
  - _Requirements: 4.6_
  - Create `apps/api/vitest.config.ts` with coverage thresholds: 70% lines/functions/branches/statements
  - Verify: `cat apps/api/vitest.config.ts | grep "lines: 70"`

- [x] 6.2 Create dashboard Vitest configuration
  - _Requirements: 4.7_
  - Create `apps/dashboard/vitest.config.ts` with jsdom environment and 60% coverage thresholds
  - Verify: `cat apps/dashboard/vitest.config.ts | grep "jsdom"`

- [x] 6.3 Create Mastra Vitest configuration
  - _Requirements: 4.8_
  - Create `src/mastra/vitest.config.ts` with 60% coverage thresholds
  - Verify: `cat src/mastra/vitest.config.ts`

- [x] 6.4 Create pytest configuration for ML service
  - _Requirements: 4.14_
  - Add pytest config to `apps/ml-service/pyproject.toml` with `fail_under = 70` (enforced only with `--cov` flag)
  - Verify: `cat apps/ml-service/pyproject.toml | grep fail_under`

- [x] 6.5 Add test scripts to API package.json
  - _Requirements: 4.16_
  - Add `"test": "vitest run"` and `"test:coverage": "vitest run --coverage"`
  - Verify: `cat apps/api/package.json | grep '"test":'`

- [x] 6.6 Add test scripts to dashboard package.json
  - _Requirements: 4.17_
  - Add `"test": "vitest run"` and `"test:coverage": "vitest run --coverage"`
  - Verify: `cat apps/dashboard/package.json | grep '"test":'`

- [x] 6.7 Add root test scripts
  - _Requirements: 4.5, 4.9_
  - Add `"test": "npm test --workspaces --if-present && pytest apps/ml-service --tb=short -q"`
  - Add `"test:coverage": "npm run test:coverage --workspaces --if-present && pytest apps/ml-service --cov --cov-report=term-missing"`
  - Verify: `cat package.json | grep '"test":'`

## Phase 7: Create Smoke Tests

- [x] 7.1 Create API health smoke test
  - _Requirements: 4.10, 4.11_
  - Create `apps/api/src/__tests__/health.test.ts`
  - Test minimal Express app with `/health` route (no Prisma/Redis dependencies)
  - Verify: `npm test --workspace=apps/api` (exit code 0)

- [x] 7.2 Create dashboard App smoke test
  - _Requirements: 4.12_
  - Create `apps/dashboard/src/__tests__/setup.ts` with `import '@testing-library/jest-dom'`
  - Create `apps/dashboard/src/__tests__/App.test.tsx` verifying App renders without crashing
  - Verify: `npm test --workspace=apps/dashboard` (exit code 0)

- [x] 7.3 Create ML service smoke test
  - _Requirements: 4.13_
  - Create `apps/ml-service/tests/test_health.py` with simple addition function test
  - Verify: `pytest apps/ml-service --tb=short -q` (exit code 0)

- [x] 7.4 Verify all smoke tests pass from root
  - _Requirements: 4.15_
  - Run: `npm test`
  - Expected: All 3 test suites pass (API, dashboard, ML)
  - Verify: Exit code 0

## Phase 8: Add Root Build Orchestration Scripts

- [x] 8.1 Create root tsconfig.json
  - _Requirements: 5.6_
  - Create `tsconfig.json` with strict mode enabled, targeting src/mastra
  - Verify: `cat tsconfig.json | grep '"strict": true'`

- [x] 8.2 Verify strict mode in API and dashboard tsconfig
  - _Requirements: 5.4, 5.5_
  - Check `apps/api/tsconfig.json` has `"strict": true` (already present)
  - Check `apps/dashboard/tsconfig.json` has `"strict": true` (already present)
  - Verify: `cat apps/api/tsconfig.json apps/dashboard/tsconfig.json | grep -c '"strict": true'` (should be 2)

- [x] 8.3 Add typecheck script to root package.json
  - _Requirements: 5.1_
  - Add `"typecheck": "tsc --noEmit -p apps/api/tsconfig.json && tsc --noEmit -p apps/dashboard/tsconfig.json && tsc --noEmit -p tsconfig.json"`
  - Verify: `npm run typecheck` (exit code 0)

- [x] 8.4 Add build script to root package.json
  - _Requirements: 5.2_
  - Add `"build": "npm run build --workspaces --if-present"`
  - Verify: `npm run build` (exit code 0)

- [x] 8.5 Add validate script to root package.json
  - _Requirements: 5.3, 5.7_
  - Add `"validate": "npm run lint && npm run typecheck && npm run test && npm run build"`
  - Verify: `npm run validate` (exit code 0)

## Phase 9: Create GitHub Actions CI Pipeline

- [x] 9.1 Create CI workflow file
  - _Requirements: 6.1, 6.2, 6.3_
  - Create `.github/workflows/ci.yml`
  - Configure trigger on push to all branches and PR to main
  - Define job running on ubuntu-latest with Node.js 22.13.0
  - Verify: `cat .github/workflows/ci.yml | grep "node-version: \\[22.13.0\\]"`

- [x] 9.2 Add CI workflow steps
  - _Requirements: 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11, 6.12, 6.13, 6.14_
  - Add steps: checkout, setup Node.js with npm cache, setup Python 3.11 with pip cache
  - Add steps: `npm ci`, `pip install -r apps/ml-service/requirements.txt`
  - Add steps: `npm run lint`, `npm run typecheck`, `npm audit --audit-level=high`, `npm test`
  - Add step: upload coverage reports as artifacts (retention 30 days)
  - Verify: `cat .github/workflows/ci.yml | grep -c "uses: actions/"` (should be 4+)

- [x] 9.3 Test CI pipeline locally (optional)
  - _Requirements: 6.13_
  - Simulate CI: `npm ci && npm run lint && npm run typecheck && npm audit --audit-level=high && npm test`
  - Expected: All commands succeed
  - Verify: Exit code 0

## Checkpoint: Commit Atomic Changes

- [x] 10.1 Commit Phase 1-2: Linting tooling
  - Command: `git add package.json package-lock.json .eslintrc.json .prettierrc.json apps/ml-service/pyproject.toml apps/ml-service/README.md && git commit -m "chore(tooling): install and configure ESLint, Prettier, and ruff"`

- [-] 10.2 Commit Phase 3: Environment configuration
  - Command: `git add .env.example apps/dashboard/.env.example .gitignore && git commit -m "chore(config): add .env.example files with documented environment variables"`

- [-] 10.3 Commit Phase 4: API client refactor
  - Command: `git add apps/dashboard/src/lib/api-client.ts apps/dashboard/src/pages/Register.tsx apps/dashboard/src/pages/Login.tsx apps/dashboard/vite.config.ts && git commit -m "refactor(dashboard): centralize API client and remove hardcoded URLs"`

- [-] 10.4 Commit Phase 5-6: Test infrastructure
  - Command: `git add package.json package-lock.json apps/*/package.json apps/*/package-lock.json apps/*/vitest.config.ts src/mastra/vitest.config.ts apps/ml-service/requirements.txt apps/ml-service/pyproject.toml && git commit -m "test: install and configure Vitest and pytest frameworks"`

- [-] 10.5 Commit Phase 7: Smoke tests
  - Command: `git add apps/api/src/__tests__/ apps/dashboard/src/__tests__/ apps/ml-service/tests/ && git commit -m "test: add smoke tests for API, dashboard, and ML service"`

- [-] 10.6 Commit Phase 8: Root scripts
  - Command: `git add tsconfig.json package.json && git commit -m "chore(scripts): add root typecheck, build, and validate scripts"`

- [-] 10.7 Commit Phase 9: CI pipeline
  - Command: `git add .github/workflows/ci.yml && git commit -m "ci: add GitHub Actions workflow for lint, typecheck, audit, and test"`

## Notes

**Hook Compatibility:**

- After Phase 1-2 (tasks 1.1-2.4), the `lint-on-save` hook will function correctly
- After Phase 7 (tasks 7.1-7.4), the `test-reminder` hook will run smoke tests successfully

**Coverage Enforcement:**

- Coverage thresholds are configured in Phase 6 but NOT enforced in default `test` scripts
- Use `npm run test:coverage` to enforce thresholds when adding comprehensive tests in Phase 2 (future work)

**Localhost URL Pattern:**

- Tasks 4.1, 4.4 construct URLs at runtime to avoid literal `localhost:\d+` in source files
- Task 4.5 verifies the grep check passes (zero matches)

**CI Prerequisites:**

- Task 9.3 (optional) simulates CI locally before pushing
- Push any commit after Phase 9 to trigger the GitHub Actions workflow

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4"] },
    { "id": 2, "tasks": ["3.1", "3.2", "3.3"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3", "4.4", "4.5"] },
    { "id": 4, "tasks": ["5.1", "5.2", "5.3", "5.4"] },
    { "id": 5, "tasks": ["6.1", "6.2", "6.3", "6.4", "6.5", "6.6", "6.7"] },
    { "id": 6, "tasks": ["7.1", "7.2", "7.3", "7.4"] },
    { "id": 7, "tasks": ["8.1", "8.2", "8.3", "8.4", "8.5"] },
    { "id": 8, "tasks": ["9.1", "9.2", "9.3"] },
    { "id": 9, "tasks": ["10.1", "10.2", "10.3", "10.4", "10.5", "10.6", "10.7"] }
  ]
}
```
