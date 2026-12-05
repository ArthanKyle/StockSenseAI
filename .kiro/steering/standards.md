---
inclusion: always
---

# StockSenseAI — Engineering Standards

## TypeScript

- Enable `"strict": true` in every `tsconfig.json` across the monorepo (`apps/api`, `apps/dashboard`, root).
- No `any` types. Use `unknown` with a type-guard, or model the type explicitly.
- No `// @ts-ignore` or `// @ts-expect-error` without a comment explaining why it is unavoidable.
- All functions must have explicit return type annotations.

## Zod Validation

**Express API (`apps/api`):**
Every route that reads `req.body`, `req.query`, or `req.params` must validate with a Zod schema before touching those values. Use a middleware pattern:

```ts
import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';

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

**React forms (`apps/dashboard`):**
Every `react-hook-form` submission must use `zodResolver`. No form state may reach a network call without passing its schema first.

**Mastra tools (`src/mastra/tools`):**
All tool `inputSchema` and `outputSchema` fields must be Zod schemas. No untyped `z.any()`.

## Logging

- Never use ad-hoc `console.log`, `console.error`, or string literals in `catch` blocks.
- Use a structured logger (e.g. `pino` for the API, `@mastra/loggers` in the Mastra service).
- Log format: `{ level, timestamp, service, message, ...context }`.
- In `catch` blocks, always log the error object, not a plain string: `logger.error({ err }, 'operation failed')`.

## URLs and Secrets

- Zero hardcoded URLs. All base URLs go in environment variables:
  - API: `process.env.VARIABLE_NAME`
  - Dashboard: `import.meta.env.VITE_VARIABLE_NAME`
  - Mastra: `process.env.VARIABLE_NAME`
- Zero hardcoded secrets (API keys, JWT secrets, DB connection strings).
- Every `.env` variable must have a corresponding entry in the nearest `.env.example` with a placeholder value and a one-line comment.
- The pattern `localhost:\d+` or any IP literal must not appear in committed source files (`.ts`, `.tsx`, `.py`). It is acceptable only in `.env.example` as a comment.

## React Component Size

- No React component file may exceed 250 lines of code (excluding imports and type declarations).
- When a file approaches the limit, extract: sub-components, custom hooks, or utility modules.
- `apps/dashboard/src/components/ui/sidebar.tsx` (currently 672 LOC) must be split before any new features are added to it.
- Shared layout primitives belong in `components/layout/`, page-specific logic in `pages/` or co-located feature directories.

## Code Review Checklist

Before marking any PR ready for review, confirm:

- [ ] No `any`, no `@ts-ignore`
- [ ] Every new route has a Zod middleware
- [ ] Every new form uses `zodResolver`
- [ ] No `console.*` calls
- [ ] No hardcoded URLs or secrets
- [ ] No `.env` changes without matching `.env.example` update
- [ ] No component file over 250 LOC
