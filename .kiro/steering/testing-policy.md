---
inclusion: always
---

# StockSenseAI — Testing Policy

## Rule: No feature is done without tests

A task is **not complete** until passing tests exist for the new or changed behaviour. "It works locally" is not a substitute for a test.

## Test Stacks

| Layer                                 | Runner                   | Libraries                                                                  |
| ------------------------------------- | ------------------------ | -------------------------------------------------------------------------- |
| Mastra agents / tools                 | Vitest                   | `vitest`, `@vitest/coverage-v8`                                            |
| Express API (`apps/api`)              | Vitest + Supertest       | `vitest`, `supertest`, `@types/supertest`                                  |
| React components (`apps/dashboard`)   | Vitest + Testing Library | `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom` |
| Python ML service (`apps/ml-service`) | pytest                   | `pytest`, `pytest-cov`, `httpx` (for FastAPI if used)                      |

Install these devDependencies before writing any tests. They are **not yet present** in the monorepo.

## Coverage Floors

| Package           | Minimum line coverage |
| ----------------- | --------------------- |
| `apps/api`        | 70%                   |
| `apps/dashboard`  | 60%                   |
| `src/mastra`      | 60%                   |
| `apps/ml-service` | 70%                   |

Coverage gates must be encoded in each package's Vitest config (`coverage.thresholds`) or `pytest.ini` (`--cov-fail-under`).

## What to Test

**API routes:** One happy-path and at least one validation-failure test per route. Use Supertest to send real HTTP requests against the Express app without a live server.

**Mastra tools:** Unit-test tool handler functions directly, mocking external HTTP calls with `vi.mock` or `msw`.

**Mastra agents:** Integration tests that call the agent with a known prompt and assert the response shape matches the expected Zod schema.

**React components:** Test user interactions (form submit, button click, navigation) using `@testing-library/user-event`, not implementation details.

**Python ML service:** Test each prediction/inference function with fixture data. Test FastAPI endpoints with `httpx.AsyncClient` and `pytest-asyncio` if the service is async.

## Commit Message Policy

Every commit must be **atomic** (one logical change per commit) and follow this format:

```
<type>(<scope>): <imperative summary under 72 chars>

[optional body explaining why, not what]
[optional footer: Closes #issue]
```

**Types:** `feat`, `fix`, `test`, `refactor`, `chore`, `docs`, `perf`, `ci`

**Scope:** package or feature area, e.g. `api`, `dashboard`, `mastra`, `ml`, `auth`, `inventory`

**Examples:**

```
feat(api): add Zod validation middleware for /products routes
test(dashboard): add Register form submit and error state tests
fix(mastra): resolve hardcoded localhost URL in inventory tool
refactor(dashboard): split sidebar.tsx into layout primitives
```

**Never:**

- Commit multiple unrelated changes in one commit
- Use vague messages: `fix stuff`, `updates`, `WIP`, `misc`
- Commit without tests when adding or changing behaviour
