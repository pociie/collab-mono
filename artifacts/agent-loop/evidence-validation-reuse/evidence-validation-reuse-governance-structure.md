# Evidence And Validation Reuse Loop Governance Structure

## Purpose

This package is a reusable prerequisite loop for long-running, multi-phase, or
multi-agent work that repeatedly consumes the same source evidence and
validation results. It separates a shared baseline from run deltas, generates
role-specific evidence views, derives a validation impact graph, and permits
cache reuse only from exact passing receipts.

This loop is not a small-slice or short-plan strategy. The downstream task may
remain broad. The loop reduces repeated repository discovery, repeated context
serialization, and repeated validation while preserving provenance and
fail-closed behavior.

## Artifact Layout

The portable output shape is rooted at a downstream-selected artifact path:

```text
<artifact-root>/<workstream>/
  _shared/
    evidence-snapshot.json
    evidence-index.json
    decision-registry.json
    validation-scope-map.json
    evidence-views/
      <role-id>.json
  <run-id>/
    00-run-context.md
    01-evidence-delta.json
    10-*.md
    50-fan-in-decision-report.md
    80-validation-report.md
```

For example, a downstream design-editor run may select
`.collab/artifacts/design-editor/conversational-variant-placement/` as its
artifact root. This package does not require that product-specific path.

Validation receipts live in a caller-selected cache root, separate from the
portable run report:

```text
<validation-cache-root>/
  <validation-id>/
    <cache-key>.json
```

The package source layout is:

```text
artifacts/agent-loop/evidence-validation-reuse/
  loop.yaml
  evidence-validation-reuse-governance-structure.md
  schemas/
  skill/
    evidence-validation-reuse-loop-operation/
      SKILL.md
      agents/openai.yaml
      references/
      scripts/
```

## Context Boundary

Use this loop before a downstream loop when one or more of these signals exist:

- multiple phases or roles will read overlapping plans, source, tests, or
  runtime evidence;
- the same evidence has already been summarized more than once;
- validation commands are expensive enough that safe reuse matters;
- changed paths can be mapped to validation responsibilities;
- fan-out work needs role-scoped context and a shared fan-in baseline;
- a prior run can provide an explicit snapshot or validation receipt.

Do not use cached results when input coverage, toolchain identity, environment,
command identity, dependency edges, or receipt integrity is unknown.

## Governance

Operate this prerequisite loop before downstream implementation phases.

1. Discover the downstream loop, artifact root, run id, workspace revision,
   source evidence, role responsibilities, and validation inventory.
2. Build or refresh a content-addressed shared evidence snapshot. Preserve the
   previous snapshot long enough to calculate a delta.
3. Generate an evidence index and decision registry rather than rewriting the
   same narrative report for each phase.
4. Generate one evidence view per declared role. A role view contains only
   evidence and decisions explicitly assigned to that role plus shared items.
5. Compare snapshots and emit a per-run delta with added, changed, removed, and
   unchanged evidence ids.
6. Build the validation impact graph from changed paths, direct validation
   rules, and transitive validation dependencies.
7. Compute cache keys from exact validation command identity, resolved input
   content, relevant configuration, declared environment fingerprint, and
   upstream validation keys.
8. Reuse only unexpired passing receipts whose key and validation id match the
   current plan. A missing or malformed field is a cache miss.
9. Record executed validation outcomes as immutable receipts. Failed, blocked,
   or cancelled outcomes are evidence but never cache hits.
10. Hand shared references, deltas, role views, and the validation plan to the
    downstream loop. Do not replace downstream decisions with cache policy.

## Baseline And Delta Separation

The baseline represents evidence that may be shared across phases and roles.
It is replaced only when current source hashes, decisions, or validation scope
change. A run delta represents the difference between a selected previous
snapshot and the current baseline.

Rules:

- identity is the stable evidence id, not a prose heading or phase number;
- content hashes come from source bytes, not timestamps;
- removed evidence remains visible in the delta;
- a first run records all current items as added and declares no base snapshot;
- run reports reference baseline ids and hashes instead of copying full source;
- downstream commentary may summarize evidence, but the snapshot remains the
  machine-readable source for fan-in.

## Role-Specific Evidence Views

Role views are projections, not new sources of truth.

- shared evidence is declared explicitly;
- role-specific evidence is allowlisted by evidence id;
- decision access is allowlisted by decision id;
- every view records the parent snapshot hash;
- missing ids fail generation rather than silently widening the view;
- consumers must return newly discovered evidence to the shared intake step;
- views must not contain credentials or hidden conversation memory.

This allows parallel workers to receive compact context without losing the
common evidence baseline needed at fan-in.

## Validation Impact Graph

The validation scope map is a directed graph:

- changed source paths connect to directly responsible validations through
  path-pattern rules;
- validation dependency edges connect prerequisites to dependent validations;
- impact propagation follows dependents transitively;
- dependency cycles and unknown validation ids are invalid;
- each impacted validation records direct changed paths, upstream validation
  ids, and an exact cache key;
- a validation outside the impacted closure is not executed merely because a
  prior phase ran it.

The graph decides validation impact. It does not claim that a passing receipt
is reusable; cache policy and receipt verification decide that separately.

## Safe Validation Cache

A cache hit requires all of the following:

- the validation is declared cacheable and hermetic enough for its policy;
- the current cache key exactly matches a stored receipt;
- the receipt result is `passed`;
- receipt validation id, cache key, and schema version are valid;
- any maximum age has not expired;
- all upstream validation keys are included in the current key;
- secret values are absent from keys, plans, and receipts.

Use `never` for validations whose relevant external state cannot be
fingerprinted. Use an operator-provided, secret-free environment fingerprint
for runtime, browser, compiler, or platform properties that affect outcomes.
Never infer cacheability only because a command passed once.

## Role Separation

Governance describes how the baseline, delta, role views, impact graph, cache
plan, and receipts are produced and handed off.

Guardrails describe what the loop must not infer or reuse. They prevent widened
role context, guessed input coverage, direct writes to unknown session state,
and success claims based on stale or non-passing receipts.

Typical dynamic responsibilities are:

- evidence curator: resolves source identity and snapshot membership;
- decision registrar: records durable decisions and their supporting evidence;
- role-view projector: applies explicit role allowlists;
- validation mapper: owns impact rules and dependency edges;
- cache verifier: verifies keys, expiry, and passing receipts;
- fan-in coordinator: hands references and deltas to the downstream loop.

These are responsibilities, not required permanent agent profiles.

## Guardrails

Stop or fall back to fresh discovery or validation when:

- a referenced source path escapes the declared workspace root;
- evidence ids, validation ids, or role ids are duplicated;
- a role requests evidence outside its declared view;
- a validation dependency cycle exists;
- input patterns resolve ambiguously or required configuration is omitted;
- a receipt is missing, malformed, expired, failed, blocked, or key-mismatched;
- a cache key would require storing a credential or secret value;
- the downstream loop attempts to treat a cached result as implementation
  evidence after relevant source or environment inputs changed;
- a worker attempts to create or write `.collab/memory` directly instead of
  using its owning runtime capability contract.

## Guaranteed Local References

The following references are guaranteed by this package:

- [loop operation skill](./skill/evidence-validation-reuse-loop-operation/SKILL.md)
- [shared evidence protocol](./skill/evidence-validation-reuse-loop-operation/references/shared-evidence-protocol.md)
- [validation cache protocol](./skill/evidence-validation-reuse-loop-operation/references/validation-cache-protocol.md)
- [runtime memory integration](./skill/evidence-validation-reuse-loop-operation/references/runtime-memory-integration.md)
- schemas under `./schemas/`
- deterministic scripts and unit tests under
  `./skill/evidence-validation-reuse-loop-operation/scripts/`

An active plan may add a versioned `collab-loop-execution-profile/v1` companion
that explicitly selects required and conditional loop participation. The
report-only resolver validates that profile against local `loop.yaml` files; it
does not infer natural-language prerequisites or bind concrete workers.

## Discovered Source Evidence

The package does not guarantee active plan files, workspace source, role names,
prior snapshots, validation commands, cache receipts, or runtime evidence.
Those are discovered for each use.

The package recognizes `.collab/memory` as the canonical runtime-owned root. It
does not guarantee that a selected runtime exposes a compatible projection
capability or that the runtime structure uses this package's filenames.
Ownership, lifecycle, schema, and writes stay with the runtime contract.

## Runtime `.collab/memory` Integration

This loop owns portable artifacts, not runtime persistence. Even when the
runtime memory contract is available:

- do not create or write `.collab/memory` directly;
- do not guess its internal directory or file layout;
- do not point package scripts at it as an artifact output root;
- report projection as `unsupported` or `unavailable` when no compatible
  adapter capability is resolved;
- preserve artifact ids, hashes, provenance, and schema versions so a selected
  adapter can project references without reparsing prose.

A composition adapter must resolve current runtime capabilities before it maps
snapshot references, deltas, role views, validation plans, and receipts into
runtime-owned memory. See the integration reference for discovery questions
and the compatibility boundary.

## Relationship To Common Loop Architecture

This package specializes:

- [Loop Package Standard](../spec/legacy-loop-package-standard.md)
- [Loop Context Contract](../spec/loop-context-contract.md)
- [Loop Composition Guide](../work/workflow-pattern-execution/skill/loop-operation/references/loop-composition-guide.md)
- [Loop Governance Management](../management/loop-governance-management/governance.md)
- [Governance-Managed Loop Inspection Workflow](../../workflows/loop-assurance/governance-managed-loop-inspection/README.md)
- [Execution Provenance Governance](../observation/execution-supervision/execution-provenance-governance.md)

Common loop architecture remains task-neutral. This package owns the reusable
baseline/delta and safe validation reuse protocol.

## Relationship To Downstream Loops

This is a conditional predecessor, not a mandatory global phase. A downstream
loop should reference it when repeated evidence or validation work is expected.

The handoff contains:

- selected artifact root and run id;
- current snapshot hash and previous snapshot hash, if any;
- evidence delta path;
- role view paths;
- validation impact and cache plan path;
- unresolved evidence or validation coverage gaps;
- session projection status.

Downstream loops retain ownership of implementation, product decisions,
domain-specific validation, and completion claims.

## Reporting Format

Report:

- downstream loop and context boundary;
- baseline and delta paths with snapshot hashes;
- role views generated and rejected evidence requests;
- directly and transitively impacted validations;
- cache hits, misses, bypasses, and reasons;
- newly recorded validation receipts;
- unresolved input, environment, or dependency coverage;
- `.collab/memory` adapter capability status without inventing a structure.

## Update Rules

Update this package only when repeated runs reveal a stable missing schema,
impact rule, cache safety condition, role projection rule, or session adapter
capability. Keep run ids, current paths, current hashes, transient validation
results, and active task status in generated artifacts rather than this package.
