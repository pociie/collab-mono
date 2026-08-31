# Work Coordination Graph POC Evaluation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:work-coordination-graph-poc-evaluation`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `report-only code, fixture, shadow replay and promotion evaluation for typed work-coordination graphs`
- Owners: `agent-operation, worktree-lifecycle and loop-architecture owners`
- Tags: `graph, POC, shadow-replay, parallel-writer, conflict, convergence, promotion`
- Last reviewed: `2026-08-14`
- Review cadence: `90 days or on graph schema, scheduler, runtime event, privacy or promotion-policy change`
- Content revision: `work-coordination-graph-poc-evaluation/v1`

## Summary

Evaluate a graph-based work-coordination implementation without granting it
assignment, execution, Git, plan, candidate or acceptance authority. The procedure
turns graph claims into falsifiable fixtures and separates hard safety invariants
from advisory scheduling quality.

The selected initial balance is bounded full recomputation, cause-preserving
conflict projection, deterministic advisory waves and fail-closed convergence
analysis inside the owning loop operation. Runtime enforcement remains outside the
POC.

## Scope And Applicability

Use this procedure when implementing, reviewing or promoting dependency,
conflict, propagation or convergence analysis for multiple sessions targeting one
logical worktree. It applies to synthetic fixtures and sanitized historical replay.
It does not replace the canonical request, plan, session, candidate, Git or
lifecycle owners.

## Knowledge Claims

| Claim ID                                | Kind           | Statement                                                                                                                                                                                | Confidence | Source refs                                                               |
| --------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------- |
| `claim:graph-poc:hard-gates-first`      | owner-decision | Cycle, drift, dangling-edge, overflow, known conflict false-negative and false-completion failures reject stronger promotion regardless of advisory performance.                         | high       | `source:local:graph-contract`, `source:local:engineering-operating-model` |
| `claim:graph-poc:corpus-triangulation`  | inference      | Exhaustive small graphs, adversarial synthetic snapshots and sanitized historical replay expose different correctness and evidence-collection failures and should be evaluated together. | high       | `source:local:graph-algorithms`, `source:local:graph-contract`            |
| `claim:graph-poc:report-only-promotion` | owner-decision | Fixture success is represented-case evidence only and cannot grant assignment, execution, Git, plan, candidate or acceptance authority.                                                  | high       | `source:local:graph-contract`, `source:local:engineering-operating-model` |

## Sources And Provenance

| Source ID                                  | Authority      | Locator                                                                                                                    | Revision or observation             | Supports                                                          | Limitations                                                |
| ------------------------------------------ | -------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------- |
| `source:local:graph-contract`              | owner-document | [Work Coordination Graph Contract](../../agent-loop/work/issue-worktree-orchestration/work-coordination-graph-contract.md) | current branch revision             | graph identity, algorithms, failure and promotion boundary        | Report-only contract; no runtime adoption evidence.        |
| `source:local:graph-algorithms`            | secondary      | [Work Coordination Graph Algorithms](../sources/work-coordination-graph-algorithms.md)                                     | source analysis reviewed 2026-08-14 | SCC, reachability, conflict waves, convergence and tradeoffs      | Algorithm evidence cannot prove project edge completeness. |
| `source:local:engineering-operating-model` | owner-document | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md#eom-decision-protocol)             | current branch revision             | hard-gate decision order, review lenses and residual-risk routing | Decision support; acceptance remains with owners.          |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `work-coordination graph POC implementation owner`
- Method: `contract comparison, deterministic unit/property fixtures, sanitized shadow replay, strict loop package and repository fitness`
- Residual uncertainty: `production edge collection, real-history labeled corpus, private-candidate adapter, runtime replay and independent acceptance remain unavailable`

## Evaluation Order

1. Bind one closed snapshot to the source packet, target HEAD, governing contract,
   event cursor and stable node/edge identities.
2. Validate kinds, endpoints, self-loops, duplicate identities, digests and bounded
   hypergraph projection before scheduling.
3. Test SCC/cycle gates, typed reachability, conflict components, capacity waves and
   convergence independently.
4. Compare small generated graphs with exhaustive or property oracles. Do not use
   minimum coloring as the candidate-wave acceptance condition.
5. Replay sanitized synthetic and historical snapshots. Preserve expected outcomes
   as reviewed labels; never rewrite them merely to match implementation output.
6. Review architecture, distributed-state, safety, privacy, operator explanation,
   recovery, compatibility and performance separately.
7. Select `retain_report_only`, `revise_poc`, or eligibility for a new promotion
   plan. The evaluation itself cannot activate enforcement.

## Hard Safety Invariants

- equivalent snapshots and permutations have identical semantic output and digest;
- unknown, stale, dangling, cyclic or overflowed evidence fails closed;
- no declared conflict edge appears within a proposed wave;
- a wave never exceeds its current capacity bound;
- a direct conflict expands coordination to the whole connected component;
- event duplication, delay or stale sequence cannot overwrite current intent;
- worker silence, terminal exit and empty queues do not prove completion;
- completion requires terminal current work, acknowledgements, withdrawal of
  obsolete assignments, effect settlement and state convergence;
- every output retains `authorityEffect: none` until a separate promotion decision.

Any known conflict false negative, stale overwrite, false completion, privacy leak
or authority ambiguity rejects stronger promotion. Passing performance or wave
utilization cannot compensate for a hard-invariant failure.

## Evidence Corpus

Use three complementary populations:

| Population                      | Purpose                                                     | Principal limitation                                         |
| ------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------ |
| exhaustive small graphs         | algorithm oracle for SCC, reachability and wave safety      | does not represent production edge collection                |
| adversarial synthetic snapshots | missing edge, cycle, drift, overflow and convergence faults | scenario design may omit unknown failure modes               |
| sanitized historical replay     | measure actual classification and operator usefulness       | labels require review and cannot reveal unobserved conflicts |

Historical snapshots may contain stable refs, revisions, path/domain/resource claims,
event relations and lifecycle states. Exclude prompt bodies, transcripts, private
reasoning, credentials, raw model output and runtime handles.

## Measurements

Hard gates report counts, exact finding codes and fixture identities. Advisory
measurements record their population, window, unit, exclusions and data quality:

- known conflict false negatives and conservative false positives;
- stale or incomplete snapshot frequency;
- objective-impact agreement;
- false-completion findings;
- candidate-wave count, utilization and operator correction;
- graph construction versus analysis latency and memory;
- hyperedge pairwise expansion and overflow frequency;
- replay determinism and cache invalidation behavior.

Do not rank people, models or teams. Do not establish a latency or false-positive
threshold until the stakeholder names the observed population and tradeoff. A
threshold requests review; it does not mutate work state.

## Selected Initial Balance

- use bounded full recomputation before incremental algorithms;
- retain conflict hyperedge causes and derive a capped pairwise projection;
- use deterministic DSATUR-style waves as advisory output, not optimal scheduling;
- prefer conservative unknown/conflict results over unsafe concurrency;
- keep the POC in the owning loop operation before selecting a product module;
- keep direct shared-checkout writes closed; evaluate private candidates and one
  serialized integration owner first.

## Promotion Evidence

A later enforcement plan requires a canonical snapshot adapter, complete-or-unknown
edge collection, adversarial missing-edge and cycle coverage, sanitized real-history
shadow results, bounded overflow, recovery/replay procedures, current capability and
authority evidence, independent validation and explicit governance acceptance.

## Retrieval Cues

`graph POC`, `shadow replay`, `parallel writer evaluation`, `conflict false
negative`, `false completion`, `promotion gate`, `pairwise overflow`, `cycle
fixture`, `convergence blocker`.

## Unknowns And Conflicts

- A passing synthetic corpus cannot measure unobserved production conflicts.
- Conservative extra conflict edges reduce concurrency but are safer than missing
  edges; acceptable false-positive policy remains a stakeholder decision.
- Historical labels may themselves be incomplete or biased toward observed
  incidents and require independent review.
- Full recomputation is easier to audit but may exceed a future measured latency
  budget; no incremental algorithm is selected without graph-size evidence.

## Relationships

- [Work Coordination Graph Algorithms](../sources/work-coordination-graph-algorithms.md)
- [Worktree Multi-session Request Coordination](./worktree-multi-session-request-coordination.md)
- [Work Coordination Graph Contract](../../agent-loop/work/issue-worktree-orchestration/work-coordination-graph-contract.md)
- [Graph POC Roadmap](../../../docs/plan/agent-operation/worktree-request-coordination/graph-poc-roadmap.md)

## Invalidation And Refresh

Refresh when graph semantics, snapshot schema, edge collection, scheduler,
convergence model, runtime event format, privacy classification or promotion policy
changes, or when a reviewed false negative invalidates an edge rule.

## Change History

- `2026-08-14`: created the report-only POC evaluation procedure, hard invariants,
  corpus model, measurements and promotion boundary.

## Non-Authority Boundary

This procedure does not dispatch work, create a candidate, transfer ownership,
change a plan, mutate Git, promote a runtime state or accept an implementation.
