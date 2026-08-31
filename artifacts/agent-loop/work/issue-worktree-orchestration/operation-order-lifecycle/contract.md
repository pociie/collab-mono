# Operation Order And Lifecycle Contract

## Purpose

`operation-order-lifecycle-contract/v1` is the provider-neutral, report-only
Phase 20 projection of stable engineering-operation nodes, typed dependency
edges, lifecycle namespaces, exact cross-lifecycle joins, invalidation, and
owner/source bindings. It consumes the exact Phase 05 domain/context-map and
Phase 10 rule/responsibility candidates without converting their accepted
deferments into guessed owners, contracts, translations, or operation order.

A valid report grants no phase, authority, approval, acceptance, integration,
settlement, Git, provider-effect, or runtime-activation effect. The tracked
candidate intentionally remains `report_only_candidate_with_blocking_findings`
while exact predecessor bindings are owner-, rule-, contract-, translation-,
or context-map-pair-pending.

The concrete Phase 20 plan, predecessor plans, Git objects, revision, and
correction fingerprint are isolated in
[`examples/operation-order-lifecycle.phase-20-binding.example.json`](examples/operation-order-lifecycle.phase-20-binding.example.json).
They are historical example inputs, not reusable lifecycle defaults.

The corrected candidate binds both predecessor artifacts by raw and internal
digest and by compatible artifact identity. Phase 05's accepted semantic IR and
context-map contract remain artifact revision/contract-phase revision `2`; the
current Phase 05 plan is revision `4`. Those are distinct identities, while the
Phase 10 catalog and plan contract remain revision `2`.

## Package Layout

```text
operation-order-lifecycle-contract/
  README.md
  schemas/operation-order-lifecycle-contract.schema.json
  vocabularies/property-semantics.json
  examples/operation-order-lifecycle.candidate.json
  fixtures/adversarial-fixtures.json
  scripts/operation_order_lifecycle_model.cjs
  scripts/generate_operation_order_lifecycle_candidate.cjs
  scripts/check_operation_order_lifecycle.cjs
  scripts/test_check_operation_order_lifecycle.cjs
```

## Graph Boundary

The operation graph contains stable node and edge IDs. Only `hard` edges form
the acyclic topological projection. `optional`, `parallel_safe`, `recovery`,
`invalidation`, and `separate_authority` edges retain their own semantics and
are never serialized merely for implementation convenience. Forward and
reverse adjacency are derived on demand from normalized edge definitions;
their digests are tracked, not duplicate adjacency rows.

The hard minimum chain separates current facts, bounded scope, effective
six-mode routing, architecture, domain/contract closure, reusable-artifact
resolution, parallel readiness with an exact join, worktree/tool preflight,
instruction admission, execution, validation, acceptance, delivery,
settlement, and observation. A preliminary routing hypothesis is explicitly
non-effective and cannot reach protected work through a hard bypass. The
checker pins the complete hard-edge set, all four readiness inputs and fan-in
edges, and the separately owned authority, admission, validation, acceptance,
delivery, and settlement gates; it rejects both added skips and removed gates.

Every edge references one normalized binding. A binding names its Phase 05
domain/context-map disposition, Phase 10 owner binding and rule, provided and
consumed contract dispositions, translation disposition, sources, deferments,
and blocking/non-blocking result. Missing accepted facts are findings, never
inferred from a checker, registry, adapter, path, framework, or nearby domain.
The 42 binding findings have three honest dispositions: two exact Phase 05
context-edge deferments, 32 absent context-map domain-pair contracts that do
not claim a deferment, and eight same-domain rule decisions for which contract
and translation are explicitly not applicable.

## Context Map Separation

The Phase 05 context map is a revision-bound
`domain_collaboration_context_map`; this package is a distinct
`operation_order_graph`. Reciprocal domain collaboration is permitted and does
not create a hard execution cycle. A context edge contributes compatibility
evidence only after its provided/consumed contracts, translation owner, rule,
and bypass disposition resolve. All thirteen Phase 05 context edges remain
part of the accepted predecessor; only two match an operation-edge domain pair
exactly. Other cross-domain operation pairs remain missing-context-map-contract
blockers rather than being projected onto a nearby deferment.

## Lifecycle And Decision Semantics

Mode, coordinator, pattern, role, execution surface, reusable artifact,
worktree, Git, contribution, assignment, session, provider effect, validation,
acceptance, delivery, settlement, Loop-package, documentation, plan-readiness,
Run, phase, agent, and conformance lifecycles use separate namespaces. A
mapping is an evidence join, not state equivalence. In particular, selected,
activated, completed, accepted, and converged pattern states remain distinct;
declared, delivered, structurally checked, runtime observed, effect enforced,
and outcome accepted conformance states remain distinct.

The checker compares the complete namespace state vocabularies, exact mapping
joins, and divergence rules rather than checking only their presence. The
divergence rules prohibit inference such as worker completion → phase
acceptance, commit → integration, validation pass → acceptance, provider
readback → settlement, or worktree settlement → session close. Every mapping
names its exact join refs and carries `authorityEffect: none`.

## Causal, Event, And Narrative Boundaries

`causationId` is event lineage only. A timestamp is observation time, and a
topic narrative is authored context. A causal claim separately requires
competing hypotheses, falsification evidence, join coverage, confidence,
limitations, and disposition. Missing critical joins produce `unavailable`;
legacy reconstruction remains `complete`, `partial`, or `unavailable`.

The investigation branch orders canonical runtime fact, immutable evidence,
review/publication, causal assessment, and topic narrative. Knowledge or
owner-rule promotion is optional and carries no authority propagation.

## Deprecated Roots

`artifacts/loop-architecture/evidence/**` and `artifacts/review/**` are
read-only migration inputs, never output targets. Deletion cannot precede
source-digest preservation, destination materialization, consumer cutover,
relocation validation, zero-consumer confirmation, and owner acceptance.
The Phase 10 relocation, deletion, and no-recreation responsibility digests are
bound exactly; disabling any output-target, preservation, materialization,
zero-consumer, validation, authority, or acceptance gate is invalid.
No-recreation enforcement follows deletion as a separate responsibility.

## Invalidation And Optimization

Objective, context, instruction, HEAD/tree, assignment, adapter/capability,
owner/rule/contract, and lifecycle changes seed the minimum affected hard-edge
subgraph. The on-demand adjacency implementation and a separate full edge-scan
oracle must produce identical affected nodes/edges plus cycle, reachability,
owner, mapping, and stable ordered semantic findings. Missing graph
schema, owner-rule, source, or lifecycle digests forces full validation or
`unavailable`, never a pass.

Tracked measurements cover formatted payload bytes, recursive object
properties and array items, exact repeated strings of at least 32 UTF-8 bytes,
node/edge visits, invalidation fan-out, and lookup hops. Cold/warm wall time,
CPU, RSS, and finding-order digests are emitted by `--measure` into the local
execution envelope because they are environment observations. All values are
observations, never automatic gates or proof of improvement.

Every candidate property is covered exactly once by a material semantic group
with semantic owner, consumers, required state, omission and not-applicable
meanings, compatibility default, retirement condition, and overhead
disposition. Identity, predecessor, blocker, graph, invalidation, lifecycle,
context, causal, legacy, validation, generated-effect, measurement, catalog,
and integrity meanings are distinct. Grouped pointer arrays replace one
repeated generic row per pointer at lower serialized catalog overhead.

## CLI Capability And Generated Effect

The private `collab-loop-model` CLI remains a separate report-only capability.
The assigned writer build command is:

```sh
npm --prefix apps/tools/loop-operation-modeling run build
```

Its output root is ignored, reproducible
`apps/tools/loop-operation-modeling/dist/`. A successful final build is retained
for the independent validator and bound to the final source commit. If the
prepared executable cannot be built or probed, the candidate records
`capability_unproven`; no CLI diagnostic or capability is fabricated. Neither
build output nor CLI exit status has authority effect.

For the corrected candidate the build uses existing prepared dependencies and
the `capabilities --json` probe runs on installed Node `v22.23.1`, inside the
repository requirement `>=22.22 <23`. The surface observation is `ready` and
remains report-only; no explicit `.loopop` set or complete phase request is
inferred from capability readiness.

## Validation

```sh
node artifacts/agent-loop/work/issue-worktree-orchestration/operation-order-lifecycle/scripts/generate_operation_order_lifecycle_candidate.cjs --check --print-candidate-binding

node artifacts/agent-loop/work/issue-worktree-orchestration/operation-order-lifecycle/scripts/check_operation_order_lifecycle.cjs --pretty

node --test artifacts/agent-loop/work/issue-worktree-orchestration/operation-order-lifecycle/scripts/test_check_operation_order_lifecycle.cjs
```

The adversarial corpus covers predecessor raw/internal/revision drift, hard
cycles, preliminary promotion/bypass, readiness fan-in and protected-gate
bypass, context-map conflation/revision/compatibility drift, blocker evidence,
lifecycle joins/divergence/collapse, causal collapse, every legacy deletion
gate, semantic incremental-oracle incompleteness, and property-semantics
definitions and pointer coverage. Mutations are resealed before validation. A
structurally valid report may still have candidate-level blocking findings;
exit success means only that the report represents them correctly.

After focused checks, run Loop structure and links plus `npm run fitness`.
Independent semantic and phase-policy validation remains required for the
exact candidate commit and tree. This package cannot accept itself or select a
successor.
