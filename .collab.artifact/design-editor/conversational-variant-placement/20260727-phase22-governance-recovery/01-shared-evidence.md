# Phase 22 Shared Evidence

## accepted source finding

The operation store and run-local governance ledger were separate durable
authorities. Restart reconciliation changed only the operation projection to
`released`; the ledger record could remain `reserved`.

## frozen recovery contract

- Reconcile the ledger before terminalizing the operation.
- Match exact `operationId` and `authorizationId`.
- `reserved` becomes `released`.
- `released` replays without mutation.
- `settled` keeps its actual consumed units and settled amount.
- Missing/mismatched ledger identity fails closed.
- A repeated runtime can finish after a crash between the two durable writes.
- No provider method is called.

## implementation scopes

- coordinator:
  - governance port and implementations
  - operation reconciliation use case
  - production composition
  - store/composition tests and documentation
- test worker:
  - one new file-ledger recovery test file only

## test worker provenance

- task: `task_0fd130304952`
- dispatch: `ctx_1591e1dd0c3d`
- worker: `term_a3410426-088b-4d4c-a74f-b00cb73ef691`
- output:
  `apps/agent/collab-agent-mcp/src/design-editor/adapters/outbound/image-generation/file-image-generation-governance-recovery.test.ts`
- status: completed with matching `worker_done`
