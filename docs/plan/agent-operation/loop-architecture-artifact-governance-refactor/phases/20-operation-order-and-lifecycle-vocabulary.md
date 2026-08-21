# Phase 20: Operation Order And Lifecycle Vocabulary

- Phase ID: `phase-20-operation-order-and-lifecycle-vocabulary`
- Plan status: `planned`
- Plan ref: `../00-roadmap.md`
- Phase revision: `2`
- Predecessor phase: `phase-10-semantic-rules-and-responsibility-ownership`
- Successor phase: `phase-30-progressive-disclosure-and-documentation-surfaces`
- Authority effect: `none`

## Purpose

Represent guaranteed order, optional order, parallel-safe work, authority
gates, reassessment, and lifecycle mappings without relying on competing prose
number lists.

## Entry Gate

The Phase 05 domain model/context map and Phase 10 rule/owner catalogs are
accepted at compatible exact revisions; each proposed operation edge resolves
to a semantic owner and rule; operation-modeling framework responsibility
remains report-only and does not overlap an active framework-qualification
phase.

## Owned Scope

- versioned protocol-stage and dependency-edge projection;
- preliminary hypothesis versus effective decision semantics;
- hard, optional, parallel-safe, recovery, invalidation, and separate-authority
  edges;
- lifecycle namespaces and cross-lifecycle mappings;
- end-to-end engineering-operation stages from intake through accepted outcome,
  delivery, settlement and improvement;
- mode, coordinator, pattern, role, execution-surface, reusable-artifact,
  worktree, source-control, tool-effect and conformance lifecycle mappings;
- event-lineage, causal-claim, reconstruction, review-publication, and
  narrative-update relationships;
- deprecated-root inventory, relocation, consumer cutover, deletion and
  no-recreation lifecycle edges;
- cycle, unreachable-stage, orphan-edge, and prose-order drift checks.
- explicit separation and compatibility checks between the domain context map
  and executable operation-order graph.

## Non-Scope

No runtime state-machine activation, provider adapter, authority decision,
phase transition, generated-plan execution, or prose-wide hard gate.

## Execution Contract

1. Extract ordered claims from canonical routing, composition, knowledge,
   prompt, execution, validation, acceptance, delivery, recovery, and
   settlement owners.
2. Resolve every edge to its semantic owner and rule ID.
3. Define the minimum hard order, including effective six-mode selection before
   architecture and protected effects after authority/admission.
4. Mark preliminary candidate generation as non-effective where it may occur
   earlier.
5. Model failure, rollback, retry, repeated-fingerprint, and reassessment edges.
6. Define lifecycle-specific state vocabularies and explicit mappings rather
   than forcing unrelated lifecycles into one enum.
7. Define `causationId` as an event-lineage edge and model causal claims as a
   separate evidence-bound assessment with competing hypotheses,
   falsification, join coverage, confidence, limitations, and disposition.
8. Model the investigation path from canonical runtime fact through immutable
   evidence, review/observability, causal assessment, topic narrative, and
   optional knowledge/owner-rule promotion without authority propagation.
9. Model legacy tracked review/evidence as read-only migration input, never as
   an active state or new-output target. Require relocation and zero consumers
   before deletion.
10. Check acyclicity and compare owner prose with the graph projection.
11. Model the hard minimum chain from current facts and bounded slice through
    effective six-mode selection, architecture, reusable-artifact resolution,
    responsibility/capability/effect readiness, worktree/tool preflight,
    instruction admission, execution/materialization, validation, acceptance,
    delivery/integration, settlement and observation.
12. Model selection, activation, completion, acceptance and convergence as
    distinct pattern states; model declared, delivered, checked, observed,
    enforced and accepted as distinct conformance states.
13. Keep worktree, Git, contribution, assignment, session, provider effect,
    validation, acceptance, delivery and settlement as separate state axes with
    exact join edges and typed divergence.
14. Add optional/parallel-safe edges for independent read-only work and
    non-overlapping active-phase lanes, plus invalidation/reassessment edges for
    objective, context, instruction, HEAD/tree, assignment, adapter and
    capability changes.
15. Bind operation edges to the accepted provided/consumed domain contracts and
    translation owners without copying context-map collaboration into an
    arbitrary execution sequence.
16. Check that an operation does not bypass the owning domain by calling a
    checker, hook, registry projection or provider adapter directly, and record
    any required anti-corruption translation at the boundary.

## Optimization Contract

Materialize the hard-order projection as a DAG with stable node/edge IDs,
forward adjacency and reverse-dependency indexes. Produce a deterministic
topological order only as a projection; retain optional, parallel-safe,
recovery and separately owned authority edges rather than serializing them for
implementation convenience.

Define invalidation from changed rule/domain/contract/lifecycle inputs to the
minimum affected subgraph. The change-scoped cycle, reachability, owner and
mapping checks must return the same semantic findings and stable order as a
full graph check for the affected closure. Measure visited nodes/edges,
invalidation fan-out, wall/CPU/RSS and finding-order stability under cold and
warm conditions. Cache keys include graph schema, owner-rule and source
digests; missing inputs force full validation or `unavailable`, never a pass.

## Completion Contract

- Every material protocol order claim is represented or explicitly excluded.
- The graph is acyclic and has no unresolved hard-edge ownership.
- The operation graph and domain context map are distinct, revision-bound
  records; reciprocal domain collaboration is not rejected merely because a
  hard execution graph must remain acyclic.
- Guaranteed and implementation-flexible order are distinguishable.
- Six-mode, architecture, authority, execution, validation, acceptance, and
  settlement boundaries remain separate.
- Loop-package, documentation, plan-readiness, run, phase, pattern, and agent
  lifecycles have named namespaces and mappings.
- Existing prose disagreements are resolved by owner decisions or blocking
  findings.
- `causationId`, timestamp, plan intent, or review recommendation alone cannot
  produce a supported root-cause claim.
- Missing critical joins route causal disposition to `unavailable` and legacy
  reconstruction to `partial` or `unavailable`.
- Every `P-EWO-002`, `P-EWO-004` and `P-EWO-007` operation-order requirement is
  represented or has an owner-blocking disposition.
- No graph path allows a preliminary route, selected role, tool availability,
  worker completion, commit, PR or dashboard signal to bypass separately owned
  activation, authority, validation, acceptance, integration or settlement.
- Deletion cannot precede source-digest preservation, destination
  materialization, consumer cutover, validation, and owner acceptance.
- Every cross-domain operation edge resolves a provided/consumed contract,
  translation owner and rule or remains a typed blocking finding.
- The context-map/operation-order portion of `P-EWO-011` has exact separation,
  compatibility and bypass evidence.
- The Phase 20 portion of `P-EWO-012` has deterministic DAG indexes,
  incremental invalidation/full-check equivalence, measured fan-out and proof
  that parallel-safe work was not accidentally serialized.

## Validation

Run operation-modeling contract tests, graph cycle/reachability fixtures,
context-map/operation-graph separation and compatibility fixtures,
provided/consumed and translation-owner checks, state/transition mapping
fixtures, prose projection drift checks, loop/link fitness, and independent
semantic/phase-policy review.

## Retry And Replan

One graph correction is permitted after a changed edge or owner fingerprint.
Contradictory hard edges, an unowned transition, or a required runtime
framework change routes to replan rather than a guessed topological order.

## External Blocker Policy

An active operation-modeling or phase-topology plan retains its surfaces. This
phase may consume its accepted contract but must not silently modify its
selected candidate.

## Transition And Successor

Phase 30 may be selected after the exact graph, lifecycle mapping, owner prose
dispositions, independent validation, and resources settle.

## Rollback

Remove the new graph projection and restore prior generated views without
altering semantic owner documents. Preserve conflict evidence.

## Evidence

Retain edge-source mappings, lifecycle maps, cycle/reachability reports,
prose-drift findings, candidate identity, reviews, transition, and settlement.
