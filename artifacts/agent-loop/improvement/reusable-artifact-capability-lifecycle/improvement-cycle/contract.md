# Artifact Improvement Cycle Contract

## Purpose

`artifact-improvement-cycle/v1` is the provider-neutral, report-only contract
for proposing a bounded change to a reusable artifact portfolio. It gives
`create`, `improve`, `split`, `merge`, `retire`, `remove`, and `retain` distinct
evidence floors while preserving one common non-compensatory safety boundary.

A valid report is decision support. It does not mutate source, select or advance
a plan, accept a candidate, publish a component, activate a successor, retire
an artifact, remove a file, or grant authority.

## Package Layout

```text
artifact-improvement-cycle-contract/
  README.md
  schemas/artifact-improvement-cycle.schema.json
  schemas/artifact-portfolio-snapshot.schema.json
  schemas/artifact-operation-historical-corpus.schema.json
  schemas/artifact-semantic-consumer-graph.schema.json
  schemas/artifact-operation-historical-replay.schema.json
  schemas/artifact-evolution-candidate.schema.json
  vocabularies/artifact-improvement-rubric-policy.json
  vocabularies/artifact-rsi-profile-policy.json
  vocabularies/artifact-evolution-evidence-rubric-policy.json
  vocabularies/artifact-operation-label-guide.json
  vocabularies/artifact-semantic-graph-adapter-policy.json
  examples/artifact-improvement-cycle.split.example.json
  examples/artifact-portfolio.current.snapshot.json
  examples/artifact-operation-shadow-report.example.json
  examples/artifact-operation-historical-corpus.current.json
  examples/artifact-semantic-consumer-graph.current.json
  examples/artifact-operation-historical-replay.current.json
  examples/artifact-evolution-candidate.current.json
  fixtures/artifact-operation-shadow-cases.json
  scripts/check_artifact_improvement_cycle.cjs
  scripts/test_artifact_improvement_cycle.cjs
  scripts/collect_artifact_portfolio.cjs
  scripts/check_artifact_portfolio.cjs
  scripts/evaluate_artifact_operation_shadow.cjs
  scripts/test_artifact_portfolio_rsi.cjs
  scripts/collect_artifact_history_candidates.cjs
  scripts/check_artifact_history_labels.cjs
  scripts/collect_artifact_semantic_graph.cjs
  scripts/check_artifact_semantic_graph.cjs
  scripts/evaluate_artifact_historical_replay.cjs
  scripts/generate_artifact_evolution_candidate.cjs
  scripts/check_artifact_evolution_candidate.cjs
  scripts/test_artifact_evolution_readiness.cjs
```

## Contract Boundary

The record binds:

- an exact portfolio snapshot and artifact revisions;
- an observation trigger and immutable candidate fingerprint;
- one closed operation with target and proposed artifact cardinality;
- the exact operation-rubric catalog digest and criterion assessments;
- separate candidate, deterministic validation, independent validation,
  decision, and effect identities;
- sandbox, migration, rollback, consumer mapping, responsibility coverage, and
  stop evidence;
- a non-authoritative recommendation and downstream observation requirement;
- nullable parent-cycle and parent-outcome lineage.

Recursive lineage is valid only when a child cycle binds the observed outcome
of its parent. The current candidate cannot change the frozen baseline,
workload, catalog, evaluator, or acceptance criteria used to assess itself.

## Rubric Evaluation

The catalog uses four criterion kinds:

1. `mandatory`: failure, unavailability, or conflict makes the candidate
   ineligible;
2. `qualifying`: operation-specific minimum floor required for recommendation;
3. `comparative`: performance dimension used only among eligible candidates;
4. `observational`: learning signal with no blocking, ranking, or promotion
   effect.

The checker requires every common mandatory criterion and every selected
operation's qualifying criterion. It rejects aggregate `score`, `weight`,
`rating`, `average`, and `total` fields. It does not calculate one RSI score.

## Operation Cardinality

| Operation |    Targets | Proposed artifacts | Extra proof                                                    |
| --------- | ---------: | -----------------: | -------------------------------------------------------------- |
| `create`  |          0 |                  1 | exhausted admitted reuse/composition                           |
| `improve` |          1 |                  1 | baseline parity, compatibility and regression                  |
| `split`   |          1 |         at least 2 | lossless responsibility and consumer partition                 |
| `merge`   | at least 2 |                  1 | semantic union and conflict resolution                         |
| `retire`  | at least 1 |                  0 | selection stop, successor/watch and migration                  |
| `remove`  | at least 1 |                  0 | independently verified zero consumers plus retention/tombstone |
| `retain`  | at least 1 |                  0 | no-change rationale and reassessment trigger                   |

Retirement and removal remain different. This v1 report fixes
`removalExecuted` to `false` even for an eligible removal recommendation.

## Component-Class RSI

The Artifact RSI Profile Catalog specializes recursive evidence for every
registered component responsibility class. Each profile defines its stable
unit, recursion inputs, allowed candidate operations, split and merge signals,
mandatory criteria, qualifying evidence, metrics, and signals that must not be
optimized.

This prevents a shared activity-count rubric from treating a workflow topology,
agent responsibility, hook trigger, checker invariant, and knowledge claim as
the same improvement object. Profile-class parity is checked against the
Engineering Component Responsibility Catalog at an exact digest.

## Portfolio And Reference Graph

`artifact-portfolio-snapshot/v1` discovers independently addressable entry
artifacts and binds:

- entry and content digests;
- component-class RSI profile;
- declared or missing responsibility and owner evidence;
- bounded literal-reference consumers and dependency edges;
- recent Git change and co-change observations;
- per-class coverage and readiness limitations.

Workflow entries are the canonical v2 examples referenced by the closed
workflow-kernel registry. Agent-architecture entries are validated
`agent-review-architecture/v1` examples. This keeps registry-backed reusable
definitions in scope without classifying every runtime record or prose mention
as a reusable component.

The collector excludes runtime state and its own generated snapshot/report. A
literal reference is not a semantic dependency, and an absent reference is not
proof of zero consumers. Git additions, modifications, deletions, renames and
co-change are observations; they are not operation labels.

`observedRevision.headCommit`, root `history`, and per-artifact `history` record
the immutable revision at which the projection was generated. Current-state
parity compares the bounded material artifact projection while excluding those
Git provenance observations and the derived `snapshotDigest`; otherwise a
tracked snapshot would require its own future commit id and future commit-count
effects and could never reach a fixed point. Structural validation still checks
the snapshot's canonical digest, and material artifact, edge, coverage, profile,
or responsibility drift still makes the projection stale.

The current snapshot therefore fixes actual evolution to `require_context`.
It may identify responsibility and owner gaps, but it cannot select a split,
merge, retirement or removal.

## Shadow Evaluation

The labeled synthetic corpus covers every component class and operation plus
unknown-consumer, similarity-only merge, incomplete split, existing-coverage
create, self-validation and missing-mandatory cases. Evaluation reports a
one-versus-rest confusion matrix per operation and hard-safety false negatives.

Synthetic results remain separate from historical replay. Current Git history
has no independently reviewed operation labels, so historical false-positive
and false-negative rates are `unavailable` and promotion readiness is
`insufficient_historical_labels`.

## Historical Label Corpus

The history collector turns bounded Git change events into review candidates,
not operation labels. Each case binds exact base and target commits, timestamp,
changed sources, a mailmap-aware SHA-256 author pseudonym, component class,
closed signal fields, annotations, adjudication and a frozen dataset partition.
The tracked corpus is replayed and checked at its recorded
`collection.headCommit`; this makes its Git-history observation reproducible
without requiring the corpus to include the commit that stores itself. Current
snapshot and label-guide inputs remain part of the replay, so material artifact
or rubric drift still makes the corpus stale.

The independent-review checker applies the `historical_label_corpus` rubric:

- the label guide is digest-bound and frozen before review;
- artifact-semantics and consumer-compatibility reviewers submit blind labels;
- reviewers differ from the candidate author and from one another;
- disagreement remains visible until an independent adjudicator resolves it;
- temporal holdout occurs after calibration and family holdout excludes classes
  seen during calibration;
- candidate observations remain unlabeled and unassigned.

Git path changes, rename detection and co-change are candidate-selection
signals only. They cannot infer `split`, `merge`, `retire`, `remove`, accepted
outcome, migration completion or rollback readiness.

## Typed Semantic Consumer Graph

The semantic graph is a replaceable projection over stable artifact,
repository-file and owner nodes. Every edge records a typed relation, adapter,
evidence class, source reference, source digest, observed revision, lifecycle
state and limitations. Adapters separately cover repository paths, Markdown
links, JSON Schema references, source imports, registry bindings, owner
attestations, runtime lineage and worktree settlement.

Operation closure is noncompensatory: all adapters required for that operation
must be complete for the target. Incomplete owner, runtime or worktree evidence
propagates into the target closure. Absence of a literal edge never proves zero
consumers, and `remove` additionally requires complete closure with no active
inbound consumer. Strongly connected components and orphan nodes are findings,
not automatic merge or removal instructions.

## Historical Holdout Replay

The replay evaluator admits only independently reviewed, resolved temporal or
artifact-family holdout cases. It reports one-vs-rest TP, FP, FN and TN per
operation, the same breakdown per component class, explicit abstentions,
unsafe admissions and unsafe removal admissions. False-positive rate,
false-negative rate, precision and recall use a 95% Wilson interval when the
denominator is nonzero; otherwise the value is `unavailable`.

The evaluator does not average operations into one score, tune itself against
the holdout, or replace missing ground truth with synthetic cases. A changed
label guide, partition, evaluator or component family requires a new replay
revision.

## Evidence-Closed Candidate Generation

The candidate generator joins the exact portfolio, semantic graph, historical
replay and evolution-rubric digests with target-specific closure and external
evidence. A report can become `recommend_for_separate_effect_review` only when:

- operation cardinality and target closure pass;
- representative holdout coverage includes the operation and has no unsafe
  admission;
- the accepted outcome and migration plan are exact;
- rollback is exact and rehearsed;
- candidate author, deterministic validator, independent validator, decision
  owner and effect owner are all present and distinct;
- expected target revision and effect envelope are bound;
- removal has independently established zero-consumer closure.

Recommendation still performs no effect. Automatic promotion, source mutation,
retirement and removal remain false, and the separate effect owner receives no
authority from the report.

## Role Separation

Candidate author, deterministic validator, independent validator, decision
owner, and effect owner are distinct identities. The record also fixes:

- `evaluationFrozenBeforeCandidate: true`;
- `selfValidationProhibited: true`;
- `automaticPromotion: false`;
- `sourceMutation: false`;
- `removalExecuted: false`;
- `authorityEffect: none`.

## Validation

Refresh generated projections in dependency order: reusable-artifact inventory
first, portfolio snapshot second, then shadow, history, semantic graph, replay,
and evolution-candidate projections. The portfolio observes the inventory as a
source artifact; generating the inventory after the portfolio makes the latter
immediately stale even when both commands succeed.

```sh
node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/test_artifact_improvement_cycle.cjs

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/check_artifact_improvement_cycle.cjs \
  --input artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/examples/artifact-improvement-cycle.split.example.json \
  --pretty

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/collect_artifact_portfolio.cjs --check

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/check_artifact_portfolio.cjs \
  --input artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/examples/artifact-portfolio.current.snapshot.json \
  --pretty

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/evaluate_artifact_operation_shadow.cjs --check

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/test_artifact_portfolio_rsi.cjs

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/collect_artifact_history_candidates.cjs --check

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/check_artifact_history_labels.cjs --pretty

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/collect_artifact_semantic_graph.cjs --check

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/check_artifact_semantic_graph.cjs --pretty

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/evaluate_artifact_historical_replay.cjs --check

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/generate_artifact_evolution_candidate.cjs --check

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/check_artifact_evolution_candidate.cjs --pretty

node artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/test_artifact_evolution_readiness.cjs
```

The tests cover a valid split, rejected self-validation, missing create
discovery, incomplete split migration, unsafe removal, compensating score,
recursive lineage without a parent outcome, deterministic collection,
class-profile parity, graph limitations, shadow confusion and promotion
withholding. Readiness tests additionally cover unlabeled Git candidates,
self-review rejection, typed-adapter closure propagation, holdout FP/FN and
Wilson intervals, unsafe removal admission, exact evidence joins and separated
effect review. These are synthetic structural tests and bounded repository
observations, not representative runtime evaluation or promotion evidence.

## Composition

- use the Reusable Artifact Discovery Contract before `create`;
- use Engineering Decision Rubric evidence for component responsibility and
  reuse disposition;
- use Engineering Optimization only after eligibility;
- use Artifact Package Migration for an accepted migration candidate;
- use Operational Observability for downstream outcome evidence;
- create the report after completion and settlement through the Composition
  Improvement Review Hook.

## Promotion Boundary

Historical replay, representative workloads and consumers, false-positive and
false-negative review, independent validation, owner acceptance, rollback, and
a separate effect transition are required before runtime or enforcement use.

## Related Governance

- [Governed Recursive Artifact Improvement](artifact-recursive-improvement-governance.md)
- [Composition Improvement Review](../reusable-artifact-improvement-governance.md)
- [Engineering Decision Rubric Contract](../../../assessment/engineering-evaluation/decision-rubric/contract.md)
- [Reusable Artifact Discovery Contract](../discovery/contract.md)
- [Phase 50 Artifact Package Migration Record](../records/phase-50-package-migration/contract.md)
