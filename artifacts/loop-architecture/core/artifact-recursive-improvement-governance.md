# Governed Recursive Artifact Improvement

## Purpose

Governed recursive artifact improvement turns accepted runtime observations
into bounded proposals for evolving reusable artifacts. Recursion means that an
observed outcome from one accepted revision may become evidence for a later
cycle. It does not mean that an agent may rewrite, validate, approve, publish,
retire, or remove itself.

Initial control strength is `report_only`. The loop produces decision evidence
and an operation candidate. Existing ownership, acceptance, migration,
publication, and effect contracts retain their authority.

## Improvement Control Loop

```text
revision-bound artifact portfolio
  -> monitor accepted use, failure, drift, duplication, cost, and gaps
  -> analyze responsibility, consumers, dependencies, and alternatives
  -> plan create, improve, split, merge, retire, remove, or retain
  -> evaluate operation-specific non-compensatory rubric
  -> validate an immutable sandbox candidate
  -> route recommendation to separate decision and effect owners
  -> observe accepted downstream outcome
  -> bind that outcome as evidence for a later cycle
```

This is a MAPE-K-shaped control loop. The managed artifacts remain separate
from the report-only improvement controller. Shared knowledge contains exact
snapshots, lineage, evidence, decisions, rejected alternatives, outcome
observations, and invalidation conditions rather than raw prompts, transcripts,
private reasoning, credentials, or runtime handles.

## Operation Vocabulary

| Operation | Meaning                                                                  | Minimum boundary                                                                     |
| --------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `create`  | add a stable responsibility not covered by admitted reuse or composition | discovery exhausted, owner and prospective consumers identified                      |
| `improve` | change quality while preserving semantic identity                        | exact baseline/treatment, compatibility, regression and rollback evidence            |
| `split`   | partition one mixed-responsibility artifact                              | responsibility and consumer partition is lossless and migratable                     |
| `merge`   | combine overlapping artifacts                                            | union coverage, conflict resolution, aliases and consumer migration are explicit     |
| `retire`  | stop new selection while preserving existing recovery and history        | successor or accepted no-replacement decision, consumer watch and deprecation window |
| `remove`  | make an already retired artifact absent from the active source surface   | zero active consumers, retention/tombstone, settlement and recovery evidence         |
| `retain`  | explicitly preserve the current artifact                                 | no-change rationale and next observation trigger recorded                            |

`retire != remove`. Retirement changes selection eligibility. Removal is a
separate material effect and is never performed by this contract.

## Evidence Order And Rubric

Apply rubric criteria in this non-compensatory order:

1. bind objective, portfolio snapshot, exact revisions and candidate
   fingerprint;
2. evaluate mandatory authority, provenance, responsibility, consumer,
   dependency, privacy, licensing, validation, recovery, migration, and role
   separation criteria;
3. evaluate operation-specific qualifying floors;
4. compare only eligible candidates on reuse, cohesion, coupling, change
   amplification, discovery latency, context size, maintenance cost, migration
   cost, recovery, and operator load;
5. retain observational signals without promotion or ranking effect;
6. route `recommend`, `reject`, or `require_context` to the named owner;
7. observe downstream outcomes without rewriting the original evidence.

A scalar score, weight, average, rating, or total is prohibited. A favorable
comparative observation cannot compensate for one failed, unavailable, or
conflicting mandatory criterion. When eligible candidates trade off objectives,
preserve the Pareto set and route the material preference to its owner.

## Operation Invariants

### Create

- compare the complete current catalog before proposing a new identity;
- show that admitted reuse and composition cannot cover the stable
  responsibility;
- exclude task paths, prompts, provider choices, incidents, and live state;
- name version, owner, interface, consumers, validation, support, and retirement.

### Improve

- preserve semantic identity and responsibility;
- bind baseline and candidate revisions to the same workload and outcome;
- version or migrate incompatible interfaces;
- keep primary benefit and guardrail regressions separate.

### Split

- one source produces at least two distinct artifacts;
- responsibility coverage and public behavior are lossless;
- every consumer and dependency maps to one or more new artifacts;
- new cycles, ambiguous ownership, and hidden shared state are rejected.

### Merge

- at least two sources produce one artifact;
- overlap is semantic, not merely textual or embedding similarity;
- the union of responsibilities, interfaces, evidence, and consumers is
  preserved or explicitly deprecated;
- conflicting owners, lifecycle policies, or authority effects require context.

### Retire And Remove

- retirement records selection stop, successor, watch period, migration,
  retention, recovery, and invalidation;
- removal additionally requires independently verified zero active consumers,
  settled worktrees and executions, retained audit/legal history, tombstone or
  alias policy, and a separately authorized effect;
- usage count alone never proves zero consumers or removal safety.

## Component-Class RSI Profiles

Apply RSI at the stable responsibility unit of each component class. Do not
optimize every artifact through the same usage or size metric.

| Component class     | Recursive improvement unit                                       | Typical split/merge evidence                                                     | Protected boundary                                      |
| ------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------- |
| workflow            | stage graph, handoff, fan-in, validation and failure transition  | independent subgraphs versus duplicate graphs with compatible failure semantics  | topology and output accounting                          |
| loop                | entry, continuation, exit, retry, checkpoint and convergence     | separate retry/convergence domains versus duplicate entry/exit contracts         | bounded iteration, recovery and settlement              |
| agent profile       | responsibility, output, evidence, stop and reporting contract    | independent outputs versus identical responsibility/output contracts             | no live assignment, persona, activity or authority      |
| agent architecture  | independence, handoff, aggregation, correlation and settlement   | independent subtrees versus duplicate coordination and aggregation models        | no agent-count or consensus proxy                       |
| skill               | trigger, procedure, input/output, failure and helper             | independent procedures versus duplicate steps and failure recovery               | no role or lifecycle authority                          |
| hook                | lifecycle trigger, ordering, receipt, timeout and failure policy | distinct boundaries/policies versus same matcher, ordering and receipt           | no implicit rollback or acceptance                      |
| contract/checker    | vocabulary, schema, invariants, decision order and fixtures      | unrelated record kinds versus duplicate semantics and vocabularies               | no self-validation or weakened hard gate                |
| knowledge/reference | claim, provenance, applicability, conflict, bias and freshness   | different owners/cadence/facets versus duplicate claims with conflicts preserved | no popularity, citation-count or bias-free claim        |
| dynamic blueprint   | finite residual-gap composition and expiry                       | independent gaps versus identical registered composition and compatible expiry   | no permanent topology, self-promotion or authority gain |

The exact profiles live in the
[Artifact RSI Profile Catalog](../package/artifact-improvement-cycle-contract/vocabularies/artifact-rsi-profile-catalog.json).
Every inventory row binds one profile. A missing class-specific entry is a
classification or extraction gap; it is not proof that the capability is
absent and does not automatically authorize `create`.

## Portfolio Snapshot And Shadow Gate

Before an actual operation:

1. collect entry artifacts, content digests, responsibility and owner evidence;
2. collect bounded literal-reference consumers and dependency edges;
3. preserve missing semantic dependencies and deleted historical identities as
   unknown;
4. collect Git change/co-change observations without labeling them as create,
   improve, split, merge, retire or remove;
5. replay independently labeled representative, edge, negative and adversarial
   cases;
6. report per-operation and per-component confusion counts;
7. require reviewed historical labels, semantic consumer/dependency closure,
   accepted-outcome joins, migration and rollback before selecting an actual
   evolution phase.

The current report-only snapshot projects registry-backed canonical workflow
examples and validated agent-review architecture examples without copying or
promoting them. It also inventories independently addressable loop, agent
profile, skill, hook, contract/checker, knowledge/reference and dynamic
blueprint entries. Arbitrary runtime records and prose that merely mention a
workflow or architecture do not become reusable portfolio entries.

Literal reference edges are not semantic dependency proof. Co-change is not
merge evidence. Absence from the graph is not zero-consumer proof. A perfect
synthetic shadow result cannot estimate live false-positive or false-negative
rates when historical operation labels remain unavailable.

## Evidence-Closed Readiness Sequence

Use the following algorithm before selecting any real portfolio evolution:

1. collect Git change candidates at exact base and target commits with a
   privacy-preserving author pseudonym and without assigning operation labels;
2. freeze the label guide, then obtain blind artifact-semantics and
   consumer-compatibility reviews from identities other than the candidate
   author;
3. preserve disagreement and `require_context`, adjudicate conflicts through a
   third identity, and freeze calibration, validation, temporal holdout and
   artifact-family holdout partitions;
4. project typed consumer/dependency edges through separately measured static,
   registry, owner, runtime and worktree adapters;
5. compute operation-specific target closure; propagate every partial or
   unavailable required adapter and never infer zero consumers from absence;
6. replay only resolved holdout cases, report per-operation and per-component
   TP, FP, FN and TN, and mark zero-denominator rates `unavailable`;
7. report Wilson intervals, abstentions, unsafe admissions and unsafe removal
   admissions without a compensating aggregate score;
8. generate a report-only candidate only after joining exact portfolio, graph,
   replay, rubric, accepted outcome, migration, rehearsed rollback, target
   revision and effect-envelope evidence;
9. require candidate author, deterministic validator, independent validator,
   decision owner and effect owner separation;
10. route an eligible report to a separately authorized effect review. The
    report itself cannot mutate, retire or remove an artifact.

The four rubric profiles are independent gates: historical label reliability,
semantic consumer closure, historical holdout replay, and evidence-closed
candidate eligibility. Failure in one profile cannot be offset by a favorable
metric from another profile.

## Recursive Lineage And Anti-Self-Judgment

Each cycle binds `cycleId`, nullable `parentCycleRef`, baseline snapshot,
candidate fingerprint, rubric catalog digest, validator identities, decision,
and outcome. A child cycle must reference an observed parent outcome; a path or
revision number alone does not prove recursion.

The following are forbidden:

- changing a checker or rubric and using that changed evaluator to accept the
  same candidate;
- one identity acting as candidate author and independent validator;
- a candidate changing its baseline, workload, evidence corpus, success
  threshold, rollback evidence, or authority mapping;
- automatic promotion, source mutation, retirement, removal, or successor
  activation from a favorable report;
- unbounded retries, recursion depth, candidate count, time, or cost.

Freeze evaluator, catalog, rubric, baseline, and workload digests before
candidate generation. Archive sanitized rejected variants and counterevidence.
Stop equivalent retries after an unchanged rejected fingerprint and route to
replan.

## Mechanism Allocation

- deterministic inventory and typed dependency graphs own exact identity,
  consumer reachability, cycle detection, cardinality, and closed vocabulary;
- set-cover or constrained search may propose reuse/composition coverage;
- similarity, co-change analysis, clustering, and graph cuts may discover
  split/merge candidates but never decide them;
- model-backed assessment may classify responsibility and explain tradeoffs but
  cannot prove independence, digest integrity, migration, consumer absence, or
  acceptance;
- shadow, replay, paired workload, canary, and rollback observations support
  stronger evidence only when their populations and accepted-outcome joins are
  exact.

## Metrics And Goodhart Boundary

Observe separately:

- successful reuse and capability coverage;
- discovery-to-adoption time;
- dependency and consumer closure;
- change amplification and consumer breakage;
- responsibility cohesion and duplication overlap;
- maintenance and review cost per accepted use;
- migration, rollback, regression escape, and stale-consumer counts;
- improvement lineage depth and retained parent benefit.

Do not combine these into an RSI score or rank people, teams, agents, models, or
providers. Proposal or acceptance counts are observational and must not become
targets. Attribute improvement only through the exact chain from snapshot and
candidate to accepted output and downstream outcome.

## Composition With Existing Contracts

- discover existing coverage through the Reusable Artifact Discovery Contract;
- use the Engineering Decision Rubric Contract for generic component evidence;
- use Engineering Optimization only after hard constraints and floors pass;
- use the Artifact Package Migration Contract for accepted path and consumer
  migration work;
- use Operational Observability for outcome snapshots;
- use Agent And Loop Extraction Governance for reusable loop and agent
  promotion evidence;
- use the Composition Improvement Review Hook to create a report-only operation
  candidate after completion and settlement.
- collect current entry and bounded graph evidence through the Artifact
  Portfolio Snapshot and evaluate operation rules through the shadow corpus
  before selecting an evolution phase.
- use the Historical Label Corpus, Semantic Consumer Graph, Historical Holdout
  Replay and Evidence-Closed Candidate outputs for exact readiness joins; keep
  every output report-only until a separate effect transition is authorized.

## Promotion Boundary

This governance and its reference checker do not activate an improvement loop.
Historical replay, false-positive/negative review, representative consumers,
independent validation, owner acceptance, migration, rollback, and a separate
lifecycle/effect decision are required before stronger use.

## Related Contracts

- [Artifact Improvement Cycle Contract](../package/artifact-improvement-cycle-contract/README.md)
- [Engineering Decision Rubric Contract](../package/engineering-decision-rubric-contract/README.md)
- [Reusable Artifact Discovery Contract](../package/reusable-artifact-discovery-contract/README.md)
- [Artifact Package Migration Contract](../package/artifact-package-migration-contract/README.md)
- [Engineering Optimization Governance](engineering-optimization-governance.md)
- [Agent And Loop Extraction Governance](agent-loop-extraction-governance.md)
- [Composition Improvement Review](../hooks/composition-improvement-review.md)
