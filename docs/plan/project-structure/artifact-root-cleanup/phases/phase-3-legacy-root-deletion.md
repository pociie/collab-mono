# Phase 3: Legacy Root Deletion

## Entry Gate

Active source and operations have no required reader or writer for either
legacy root.

## Owned Scope

- `resources/**`
- `.collab.artifact/**`
- root ignore and architecture routing needed to prevent recreation

## Completion Contract

- Both tracked roots are removed.
- Legacy runtime-private paths are ignored during the compatibility window.
- Active architecture documents identify only current roots.
- Historical plan references remain historical and do not grant runtime use.

## Validation

- Targeted active-source reference scan returns no legacy runtime paths.
- Running focused generators does not recreate either root.

## Rollback And Successor

Restore only the exact required legacy input if a previously unknown consumer
is proven. Otherwise continue to Phase 4.
