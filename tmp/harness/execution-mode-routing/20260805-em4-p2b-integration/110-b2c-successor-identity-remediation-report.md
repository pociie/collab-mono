# EM4 P2-B2-C persisted successor identity remediation

## Decision proposed

`PASS-AUTHORITATIVE-PERSISTED-SUCCESSOR`

The B2-C lifetime preflight found that `PromptRunRuntimeClaimBinding.bind()` returned the object
produced by `updateOrchestratorRun()` even though `appendOrchestratorReasoning()` performs the final
run write and returns the authoritative stored object. Route preparation could therefore pass a
stale object to B2-C's exact run-identity authority.

## Remediation

- The internal `OrchestratorRunReasoningWriter` contract now exposes its existing
  `OrchestratorRun` return value.
- `PromptRunRuntimeClaimBinding` returns that final persisted object after emitting the existing
  reasoning trace.
- The focused test distinguishes the patched object from the reasoning-persisted object and proves
  with exact-reference `toBe` evidence that the latter is returned.

No write order or public effect changed:

```text
update orchestrator claim fields
  -> append orchestrator reasoning
  -> emit existing reasoning trace
  -> return the exact final persisted orchestrator object
```

## Validation

- runtime claim binding and route execution preparation focused tests: PASS, 2 files / 2 tests;
- full Chat Gateway suite: PASS, 284 files / 1,116 tests;
- Chat Gateway typecheck: PASS;
- Chat Gateway lint and build: PASS;
- central governance fitness: PASS;
- touched-file Prettier and `git diff --check`: PASS.

B2-C production transfer remains inactive until this prerequisite is committed and the
implementation passes its own independent gate.
