# Execution Rules

## Workflow Rules

- **Never invoke `task_update` or `orchestrator` workflows automatically.** Use only direct file editing and terminal commands for implementation.

- **Never modify `.kiro/specs/tasks.md`** while implementing or fixing individual tasks. Only mark tasks `[x]` when the user explicitly requests a checkpoint update after lint, typecheck, and tests pass.

## Code Quality Rules

- **Preserve existing business logic and schemas** when fixing lint, type, or import errors. Do not refactor functionality unless explicitly requested.

- **Always run `npm run lint` and `npm run typecheck`** after modifying TypeScript files to catch errors early.

## CI/CD Rules

- **Keep CI workflows strict** - use `npm run lint`, `npm run typecheck`, and workspace tests for quality gates. Add `|| true` to `npm audit` to prevent transitive peer-dependency warnings from failing CI.
