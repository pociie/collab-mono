# Admin Provider Fan-In Implementation

## Accepted Composition

`ServerBootstrapProviderOperations` is the single concrete Admin fan-in for the
frozen three-step journal:

1. `team-storage` invokes Team in `storage` scope and persists exactly five
   durable resource bindings;
2. `workspace-storage` resolves the encrypted credential only in request scope
   and invokes Board through the exact-token internal route;
3. `first-directory` reloads the five durable bindings and invokes Team in
   `directory` scope.

The composition requires an exact HTTP(S) Workspace service origin and a
32–512 byte internal service token. It rejects provider receipts containing
credential, token, handle, URL, or provider-body material.

Notion storage testing addresses the operator-confirmed page using API version
`2025-09-03`. Obsidian connectivity may be observed, but configuration remains
`read-only` and cannot enter a first-time bootstrap operation until atomic
create-if-absent is proven.

## Durability And Resume

- Admin schema v6 stores provider resource bindings by configuration revision
  and logical resource.
- Exact binding replay returns the prior fact; conflicting replay fails closed.
- Operation intent is durable and can resume only for the same setup session,
  operation, and revision.
- Successful prior steps are not repeated.
- Refresh-visible progress exposes only bounded state, safe failure codes, and
  correlation identity.

## Recovery Material

Bootstrap completion issues one opaque recovery code, stores only its hash, and
returns the plaintext once with `Cache-Control: no-store`. The React flow keeps
the code in component-local memory and enters the normal session only after the
operator confirms it was stored safely.

## Validation

```text
npx vitest run apps/components/generic-sub-domain/admin
  Test Files 20 passed; Tests 116 passed

npm --prefix apps/components/generic-sub-domain/admin run typecheck
  passed

npm --prefix apps/components/generic-sub-domain/admin run lint
  passed
```

## Residuals

- Obsidian first-time creation remains stopped.
- Recovery redemption/reissue remains unimplemented.
- Live Notion mutation was not run without an explicitly disposable parent.
