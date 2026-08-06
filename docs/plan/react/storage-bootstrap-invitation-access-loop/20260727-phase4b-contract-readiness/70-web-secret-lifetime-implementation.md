# Web Storage Secret-Lifetime Hardening

## Scope

Coordinator-owned implementation of the already accepted Phase 5
secret-lifetime contract while Phase 4B readiness and source lanes run in
non-overlapping files.

## Changed Behavior

- Removed verified Notion token and Obsidian key fields and setters from the
  shared storage Zustand store.
- Removed the matching `StoragePanel` read/write path.
- Provider credentials now remain only in each mounted setup form's local
  password-field state through test and save.
- A configured provider renders only the existing `"저장됨"` mask and never
  reconstructs a credential from server or browser state.
- Activating an already configured provider skips credential configuration when
  the local form has no newly entered credential, avoiding empty-secret
  replacement.

## Files

- `apps/web/react/src/pages/preset/store/storage-store.ts`
- `apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx`
- `apps/web/react/src/pages/preset/panels/storage/NotionSetupForm.tsx`
- `apps/web/react/src/pages/preset/panels/storage/ObsidianSetupForm.tsx`
- `apps/web/react/src/application/workflows/save-storage-settings.ts`

## Validation

| Command | Result |
| --- | --- |
| `rg` for removed verified-secret identifiers and provider secrets in shared Web stores | no matches |
| `npm --prefix apps/web/react run lint` | passed with four pre-existing warnings and zero errors |
| `npm run typecheck` | passed |
| `npm --prefix apps/web/react run build` | passed |
| targeted `npx prettier --check` | passed |
| `git diff --check` | passed |

The package-local `typecheck` command (`tsc -b --noEmit`) reports the existing
TypeScript `TS6310` referenced-project/no-emit incompatibility. The same source
passes the root build-mode typecheck and the Web production build.

## Residual Risk

The current browser still sends credentials directly to legacy Team and
Workspace endpoints until the Admin facade is implemented. Those endpoints are
still unguarded and process-local; this slice reduces browser lifetime only and
does not claim storage authorization or durable secret persistence.
