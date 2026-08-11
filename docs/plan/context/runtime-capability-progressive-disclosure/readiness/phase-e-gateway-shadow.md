# Phase E Gateway Shadow Readiness

## Decision

- Plan: `docs/plan/context/runtime-capability-progressive-disclosure-work-order.md`
- Predecessor:
  `docs/plan/context/runtime-capability-progressive-disclosure/delivery/phase-c-d-delivery.md`
- Slice: `phase-e-gateway-shadow-observation`
- Decision: `ready_with_warnings`
- Review path: full boundary review because Agent Runtime composition and Chat
  Gateway runtime wiring are additive public/cross-module changes
- Owner: Chat Gateway composition integrates; Agent Runtime owns the planner

## Active Slice Contract

- Outcome: an opt-in, non-blocking Chat Gateway observer runs one repository
  discovery/model recommendation/admission round and emits a sanitized
  report-only trace.
- Scope: Agent Runtime composition factory, one Gateway observer port/adapter,
  dedicated feature-flag provider, and the narrow route-execution observation
  call site.
- Non-scope: selected body reads, prompt mutation, sufficiency reload, manifest
  schema change, tool/MCP activation, public socket envelope changes, eager
  artifact replacement.
- Compatibility: flag defaults off; disabled path performs no scan/model call;
  enabled failure is swallowed after a sanitized trace and cannot block route
  execution.
- Rollback: unset `COLLAB_RUNTIME_CONTEXT_DISCLOSURE_SHADOW` or set it to a
  value other than `1`/`true`.

## Authority And Trace Contract

- Model and fallback output remain candidate-only; deterministic Agent Runtime
  policy owns admission.
- The observer receives the existing structured-output use case and workspace
  path but no tool executor, approval authority, runtime driver, or MCP client.
- Success trace contains only report-only marker, index/source digest,
  descriptor counts by kind, selector kind, candidate/admitted/rejected counts,
  rejection reason counts, estimated token count, rounds used, authority effect
  `none`, and rollback disposition.
- Failure trace contains a stable failure code and rollback disposition, not an
  exception message or source content.
- The observer does not alter manifests, public responses, routing decisions,
  context refs, runtime claims, or execution policy.

## Preflight And Validation

- Agent Runtime typecheck and focused tests pass before composition wiring.
- Gateway already owns workspace-bound route execution and run trace recording.
- Focused tests must prove disabled no-op, enabled sanitized success, failure
  isolation, exact flag parsing, and no public payload mutation.
- Validation ladder: Agent Runtime focused/typecheck/build, Gateway focused
  tests/typecheck, both package full tests, then root typecheck/fitness because
  a public composition surface crosses a module boundary.
- Retry: rerun only observer/provider tests after local corrections; rebuild
  Agent Runtime before Gateway typecheck when public declarations change.

## Warnings And Containment

- Live provider token/currency usage is not exposed by the current structured
  output port. The trace reports descriptor/material estimate counts only.
- The shadow round adds background filesystem/model work only when explicitly
  enabled; default-off contains latency and cost.
- Other concurrent plan-document changes remain outside this slice and are not
  modified.
- Branch/upstream warnings remain contained by no commit/push/PR action.

## Re-Review Triggers

- observer result must enter effective prompt/context/manifest behavior;
- more than one model or reload round is introduced;
- exception messages, source refs, bodies, MCP config, or credentials would
  enter trace/public events;
- a new tool, write, approval, or external-effect capability is required;
- root typecheck/fitness failure cannot be attributed.
