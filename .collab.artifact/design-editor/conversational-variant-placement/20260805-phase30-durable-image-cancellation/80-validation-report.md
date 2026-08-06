# Phase 30 Validation Report

## Passed

- MCP focused cancellation tests: 3 files / 34 tests
- Design Editor focused gallery/tray tests: 2 files / 11 tests
- MCP full tests: 35 files / 197 tests
- Design Editor full tests: 60 files / 231 tests
- `npm --prefix apps/agent/collab-agent-mcp run build`
- `npm --prefix apps/tools/design-editor run typecheck`
- `npm --prefix apps/tools/design-editor run build`
- `npm run typecheck`
- `npm run fitness`
- Prettier on all touched source, contracts, and tests

## Evidence

- A cancellation committed before operation registration prevents provider
  dispatch and terminalizes with `not-dispatched`.
- A cancellation written directly through the durable store while another
  runtime owns the active provider call is observed by the owner and converges
  to `cancelled`.
- An active HTTP abort records `uncertain-after-abort` and
  `settled-observed-units`.
- Restart recovery records `uncertain-after-runtime-loss` when the governance
  ledger shows observed dispatch units.
- Cancellation commands replay idempotently and do not append intent for an
  already-terminal operation.
- The gallery exposes the origin, provider uncertainty, and settlement outcome
  as separate diagnostic facts.

## Validation notes

- Initial full tests inside the filesystem sandbox could not bind loopback
  ports and failed with `listen EPERM`. The unchanged suites passed outside the
  sandbox, where their local bridge contracts are supported.
- The existing production build warning for a JavaScript chunk above 500 kB
  remains.

## Residual risk

- A process crash can still delay convergence until restart recovery runs; the
  durable intent and ledger now preserve the facts needed for that recovery.
- Provider-specific server-side cancellation receipts are not available from
  the current Images HTTP adapter, so completion after abort remains uncertain.
- Actual paid receipt, cost reconciliation, decoded asset, and gallery image
  proof remain blocked on operator credential and cost policy.
