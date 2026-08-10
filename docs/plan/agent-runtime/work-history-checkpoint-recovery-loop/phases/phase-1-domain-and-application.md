# Phase 1 — Domain And Application

## Outcome

Add provider-neutral domain language for causal history, recovery anchors,
workspace drift, rollback planning, and recovery epochs, plus an application
use case that plans recovery through injected read ports.

## Boundary

The domain may express identity, digests, state, policy, decision, and ordered
recovery operations. It must not import `node:*`, SQLite, Git, filesystem APIs,
React, NestJS, SDKs, or concrete adapters.

The application use case loads a checkpoint and current recovery state, invokes
the domain policy, and returns its immutable decision. It performs no restore.

## Owned Paths

- `apps/components/core-domain/agent-runtime/domain/work-history/**`
- new focused inbound/outbound application port files
- one recovery-planning use case
- focused domain and use-case tests

Existing dirty public facades and composition files remain untouched. Public
export and runtime wiring are deferred to Phase 5.

## Behavior Contract

- no drift: `resume` is ready without destructive approval;
- recoverable owned drift: `restore_owned_paths` requires approval;
- preservation requested: `fork_from_checkpoint` is selected;
- unowned drift or irreversible uncompensated effect: blocked;
- checkpoint/session mismatch or non-advancing recovery epoch: rejected;
- returned arrays and nested records are mutation-isolated.

## Validation

```sh
npm --prefix apps/components/core-domain/agent-runtime test -- domain/work-history/work-checkpoint.test.ts
npm --prefix apps/components/core-domain/agent-runtime test -- test/plan-work-checkpoint-recovery-use-case.test.ts
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime test
python3 artifacts/agents/refactor/skill/hexagonal-project-structure/scripts/check_hexagonal_structure.py apps/components/core-domain/agent-runtime
```

## Rollback And Stop

Delete only the new Phase 1 files if the domain boundary cannot remain
technology-independent. Stop before public exports, composition wiring,
persistence, or Gateway changes.

## Successor

Phase 2 requires a fresh guarded readiness decision against the existing
memory-ledger-v4 migration and verification contract.
