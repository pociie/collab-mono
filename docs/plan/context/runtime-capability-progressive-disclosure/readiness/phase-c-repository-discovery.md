# Phase C Repository Discovery Readiness

## Decision

- Plan: `docs/plan/context/runtime-capability-progressive-disclosure-work-order.md`
- Predecessor delivery:
  `docs/plan/context/runtime-capability-progressive-disclosure/delivery/foundation-a-b-delivery.md`
- Slice: `phase-c-bounded-repository-discovery`
- Decision: `ready_with_warnings`
- Decision owner: local coordinator/integration owner
- Review path: guarded minimal entry because filesystem containment and secret
  redaction are safety-relevant
- Source-control action: none

## Active Slice Contract

- Outcome: an Agent Runtime outbound adapter converts bounded repository agent,
  skill, MCP, and loop source files into the existing sanitized descriptor
  index contract.
- Owner: Agent Runtime adapter layer
- Scope: one Node filesystem adapter and focused adapter tests
- Non-scope: model selection, materialization of selected bodies, sufficiency
  retry, Chat Gateway wiring, feature flags, effective prompt changes
- Compatibility: no public API, runtime behavior, artifact reader, response, or
  manifest change
- Dependencies: completed foundation contract and passing Agent Runtime package
  baseline
- Stop: root containment, deterministic ordering, source digest, or MCP secret
  exclusion cannot be proven

## Preflight And Capsule

- Baseline: foundation focused/typecheck/full package checks passed
- Tools: local Node filesystem and Vitest are available; no network, provider,
  MCP process, or external service is required
- Capsule: adapter port, domain descriptor/index contract, current local skill
  discovery patterns, one repository MCP config fixture shape, module/loop
  architecture rules
- Excluded: MCP command/env values beyond synthetic redaction fixtures, Gateway
  orchestration, provider credentials, unrelated repository files
- Owner and write claims: local coordinator owns only new discovery adapter/test
  paths

## Limits And Guardrails

- explicit maximum depth, visited entries, readable file bytes, total source
  bytes, and descriptor count
- `.git`, `node_modules`, build/coverage/generated runtime directories excluded
- symlink entries skipped; every read target revalidated inside canonical root
- stable ordering and SHA-256 source/index digests
- MCP command, args, env, URL credentials, authorization, and secret-like fields
  never projected into descriptors
- malformed/oversized sources fail closed or are excluded with deterministic
  behavior; no unbounded fallback scan

## Validation

- focused: repository discovery adapter tests including source kinds, stable
  digest/order, symlink escape, limits, and MCP redaction
- owner: Agent Runtime typecheck
- package: Agent Runtime full tests because a shared outbound capability is
  added
- architecture: forbidden domain/application imports and diff check
- retry: rerun the focused adapter test after corrections; broaden only when
  shared contracts change

## Warnings And Containment

- Branch prefix/upstream warnings remain unchanged and contained by no delivery
  action.
- Repository source formats are intentionally recognized by narrow file names
  and metadata parsers. New formats are deferred rather than guessed.
- This adapter remains uncomposed and cannot affect runtime behavior in Phase C.

## Re-Review Triggers

- a new public composition surface is needed;
- discovery must read outside the workspace root or follow symlinks;
- raw source bodies or executable MCP fields must enter selector context;
- the slice expands into model or Gateway behavior.
