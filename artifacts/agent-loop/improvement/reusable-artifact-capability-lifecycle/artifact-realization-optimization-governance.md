# Artifact Realization And Optimization Governance

## Purpose

This document governs how an authored architecture plan becomes reusable
source, generated evidence, current qualification, and observable engineering
feedback without turning any one representation into hidden authority.

## Canonical Flow

```text
authored phase plan
  -> realization binding and exact source digests
  -> semantic architecture identities and dependency graph
  -> checker execution plan
  -> bounded, isolated, no-write validation
  -> content-addressed attestations and runtime bundle
  -> currentness and realization projections
  -> generated documentation and bounded observations
```

Each arrow is an explicit contract join. A plan describes intended work; it
does not prove implementation. A checker report observes a candidate; it does
not accept it. A historical acceptance remains true about its original
subject, but it does not prove that the same binding is current after a schema,
checker, route, runtime, or source digest changes.

## Source And State Boundaries

| Surface                             | Owns                                                       | Optimization rule                                            |
| ----------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------ |
| `docs/plan/**`                      | selected or historical intent                              | preserve authored history; project currentness elsewhere     |
| `artifacts/loop-architecture/**`    | reusable semantic and mechanism contracts                  | reuse owners and stable IDs; avoid copied policy prose       |
| `.collab/artifacts/<work>/<run>/**` | sanitized immutable execution evidence                     | require one run manifest and content-addressed subjects      |
| `.collab/memory/**`                 | mutable assignments, claims, sessions, approvals, recovery | never cache as source truth or publish by default            |
| generated documentation             | navigational views                                         | derive from semantic owners and mark authority effect `none` |

## Historical Evidence Reconciliation

A legacy phase-root such as `.collab/artifacts/<work>/phase-*` is not silently
declared a valid `runtime-artifact-bundle/v1`. Use
`legacy-artifact-reconciliation/v1` to bind its repository-relative root,
deterministic file-set digest, byte and phase populations, sanitation counts,
property shape, target run identity, and currentness.

Legacy inspection includes root files and `phase-*` directories only. It
excludes canonical run directories so materializing a reconciliation run below
the same work root cannot recursively ingest itself or invalidate the legacy
source population by construction.

The bridge must not rewrite historical files, copy their contents into its
manifest, or expose terminal handles, personal paths, email-like values, or
other runtime locators. A `bridge_candidate` means only that materialization
may be considered after separate authorization. It is not a bundle, acceptance
receipt, currentness proof, or publication decision.

Currentness is bitemporal:

- `historicalDisposition` states what was concluded about the original subject;
- `acceptedCandidateDigest` and `acceptedAtRevision` identify that subject;
- `currentQualification` states whether today's bindings are assessed;
- `invalidatedBy` names later changes that broke the join;
- `requalificationOwner` owns any fresh decision; and
- `runtimeEffect` remains `none` for the projection.

## Checker Selection And Execution

Incremental validation uses changed paths to find seed checkers, then closes in
both directions over checker dependencies. Dependencies are included because a
selected checker needs their results; dependents are included because a change
to an upstream contract may invalidate downstream conclusions. The result is
topologically batched under worker, parallel-group, and exclusive-resource
limits. Ordering is deterministic so equivalent inputs yield equivalent plans.

Incremental execution is an optimization, not a different acceptance
standard. Empty change sets run full validation, a bounded periodic full canary
compares incremental and full normalized findings, and any mismatch invalidates
the incremental qualification.

The planner is report-only. The execution adapter remains responsible for
timeouts, process isolation, result protocols, read-only enforcement, and
normalized findings. Commands are argv arrays rather than shell strings so
planning does not introduce shell interpretation.

## Safe Reuse And Cache Fences

An exact result cache key includes checker implementation, tool runtime,
schema, source, configuration, owner rule, route catalog, and dependency
closure digests. Cache catalog or routing changes are material because they can
change which conclusions are reachable.

Authority, capability, effect outcome, acknowledgement, provider readback,
worktree ownership, and settlement are never reused as cached truth. They need
fresh owner observation even if source files are unchanged. A checker whose
freshness class is mutable is not cacheable.

Digest-bound checks that read historical Git objects require an explicitly
complete clone. Keep that cost on the dedicated architecture workflow, measure
clone bytes and duration there, and do not make full history a repository-wide
CI default.

Local no-write checking compares tracked and visible-untracked state before
and after execution. CI should additionally use a read-only mount or equivalent
sandbox and route temporary output to `.collab/runtime/**`. The central runner
disables Python bytecode writes for composed checks so interpreter caches do
not violate the same no-write contract. Scoped digests reduce local hashing
cost; periodic full snapshots detect scope-model errors.

## Property And Payload Budgets

Properties create cost through parsing, validation, hashing, serialization,
review, and telemetry cardinality. Use compact stable identities and external
content-addressed subjects instead of duplicating large payloads. A default
profile bounds top-level and recursive properties, nesting depth, inline bytes,
metric dimensions, and series per workload cell.

`omitted`, `unknown`, `unavailable`, and `not_applicable` are different states.
Do not remove a field merely to reduce size when its absence would erase that
distinction. Prefer a small state field plus a limitation code and digest ref.

## Documentation Projection

Architecture documentation should expose four distinct reader needs:

- tutorial or onboarding paths explain how to perform a first safe run;
- how-to guides describe bounded operations;
- reference pages define schemas, fields, commands, and invariants; and
- explanations record tradeoffs and architecture rationale.

Use system-context and container-level views for the default route. Load
component and code detail only for the selected owner. Generated indexes should
link to semantic IDs rather than copy owner prose. Documentation freshness is
checked against owner digests and cannot infer runtime freshness.

## Observability And Improvement

Observe ratios with explicit numerators and denominators, distributions with
sample populations, and unavailable runtime measurements as null with a typed
limitation. Recommended artifact-governance signals include:

- output coverage, checker reachability, and stale-binding ratios;
- bundle-manifest and sanitation coverage;
- incremental/full equivalence, safe cache hit, and false-hit counts;
- wall, CPU, peak RSS, process, parse, and hash costs;
- no-write violations and property/inline-byte budgets;
- default context bytes/files and routing hops;
- replan recurrence, settlement lead time, and false-positive/negative ratios.

Keep Run, Task, Dispatch, worktree, commit, path, user, worker, terminal, prompt,
and transcript identities in content-addressed evidence or traces, not metric
dimensions. Metrics support team and system improvement; they must not become
individual productivity scores or acceptance authority.

## Reuse Decision

Improve an existing owner when semantics already belong there:

- phase realization and currentness: `harness-phase-contract`;
- run manifests and legacy bridges: `runtime-artifact-bundle-contract`;
- checker registry and runtime/effect binding: `tool-adapter-contract`;
- selection, batching, cache, and cost policy: `engineering-optimization-contract`;
- bounded metrics and data quality: `operational-observability-contract`;
- generated navigation: `documentation-surface-contract`.

Create a new package only when none of these owners can express the semantic
responsibility without violating its boundary.

## External References

- [SLSA provenance](https://slsa.dev/spec/v1.2/provenance) and the
  [in-toto Statement](https://github.com/in-toto/attestation/blob/main/spec/v1/statement.md)
  inform digest-bound subjects and typed predicates.
- [Bazel hermeticity](https://bazel.build/concepts/hermeticity) and
  [remote caching](https://bazel.build/remote/caching) inform isolated
  execution and complete cache-key identity.
- [OpenTelemetry metric SDK](https://opentelemetry.io/docs/specs/otel/metrics/sdk/)
  and [attribute requirements](https://opentelemetry.io/docs/specs/semconv/general/attribute-requirement-level/)
  inform bounded attributes and unavailable-value handling.
- [Diátaxis](https://www.diataxis.fr/start-here/) and the
  [C4 model](https://c4model.com/diagrams) inform reader-role and architecture-
  level separation.
- [SPACE](https://www.microsoft.com/en-us/research/publication/the-space-of-developer-productivity-theres-more-to-it-than-you-think/)
  and [DORA metrics](https://dora.dev/guides/dora-metrics/) inform team/system
  improvement measurement without individual productivity scoring.
