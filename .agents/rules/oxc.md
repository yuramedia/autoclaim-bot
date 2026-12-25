---
description: Rules for formatting and linting via Bun 1.5 built-ins with Oxc configs in this project
activation: always_on
---

# Formatter & Linter Rules

This project uses Bun 1.5's built-in **`bun fmt`** and **`bun lint`**, configured with `.oxfmtrc.json` and `.oxlintrc.json`. Do **not** use Prettier or ESLint.

## Formatter — `bun fmt`

Config file: `.oxfmtrc.json`

- Run: `bun run format` (writes in place)
- Check: `bun run format:check` (CI mode, no writes)
- Staged files only: `bun fmt --staged`
- Settings: `tabWidth: 4`, `printWidth: 120`, `trailingComma: "none"`, `arrowParens: "avoid"`

## Linter — `bun lint`

Config file: `.oxlintrc.json`

- Run: `bun run lint`
- Auto-fix: `bun run lint:fix`
- Staged files only: `bun lint --staged`
- Active plugins: `typescript`, `unicorn`, `oxc`
- Active categories: `correctness` (error), `suspicious` (warn)

### Disable Comments

Use `oxlint-disable` comments (not `eslint-disable`):

```typescript
// oxlint-disable-next-line no-unused-vars
const _unused = 1;

/* oxlint-disable typescript/no-explicit-any */
function foo(x: any) {}
/* oxlint-enable typescript/no-explicit-any */
```

### Adding Rules

To enable or configure individual rules, add them to the `"rules"` object in `.oxlintrc.json`:

```json
{
    "rules": {
        "no-console": "warn",
        "typescript/no-explicit-any": "error"
    }
}
```

## CI

Both tools must pass in CI before merging, together with typecheck and tests:

```bash
bun run format:check
bun run lint
bun run typecheck
bun test --check
```
