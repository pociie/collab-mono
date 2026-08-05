# EM5 Communication Activation Parallel Preflight Fan-In

## Result

`RETURN-REMEDIATE` against base `4637f34`.

Three independent, read-only workstreams audited the Agent Runtime owner contract, the
Chat Gateway execution path, and the acceptance/compatibility matrix. All three agree that
EM5 `communication` must not be called effective yet.

## Findings

1. D1 has no explicit PASS activation record bound to reviewed bytes.
2. The integrated legacy `autoRouteSelected` comparison is still the fixed value `false`.
   The accepted EM4-P1 deferral requires a trusted bounded fact and mismatch-only
   differential evidence before D1.
3. The Runtime mode catalog is executable, bounded, zero-grant owner material, but Gateway
   consumes it only through private shadow readiness. No effective execution consumer
   currently claims that profile.
4. The effective request path still selects legacy Conversation routing, runtime material,
   model settings, runtime claim, work-area expansion, and declaration `autoRoute` behavior.
5. D2 remains unpassed. Therefore this phase cannot relax workspace-less
   `development_open`; the workspace-independent path must remain `enforced`.
6. The previous developer-ready smoke supplied a workspace for every request and could not
   prove a workspace-omitted CLI or Socket path.

## Selected Order

```text
workspace-absent enforced-path compatibility
  -> trusted legacy auto-route mismatch-only evidence
  -> D1 exact-byte decision
  -> flag-gated communication activation
  -> independent PASS-COMMUNICATION-ACTIVATION
```

Activation must remain private and rollback-capable. It must not add a public mode input or
observation field, positive workspace authority, provider/tool grant, filesystem mutation,
React change, package export, or module-boundary exception.

## Required Activation Invariants

- confident `communication` only;
- `model.generate` as the sole requested capability;
- empty workstreams and `workspace: not_requested`;
- `enforced` posture while D2 is closed;
- direct execution with zero workers, retries, loops, and workspace/artifact writes;
- no structured-router, specialist agent, declaration auto-route, MCP, tool, shell, or
  workspace collaborator edge;
- exact cancellation, continuation, request-ref, CLI/Socket, status, and public-event
  compatibility;
- one-step rollback to shadow plus the existing effective path.

## Orca Provenance

- run: `run_f49c60cb277d`
- Runtime preflight: `task_f279357e5825` — `RETURN`
- Gateway preflight: `task_e10cb6323fcd` — `RETURN`
- acceptance matrix: `task_ba545c771d47` — `RETURN`
- product files modified by workers: none
