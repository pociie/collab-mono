# Work Coordination Promotion Readiness

## Knowledge Identity

- Knowledge ID: `knowledge:operation:work-coordination-promotion-readiness`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `canonical graph snapshot assembly, complete-or-unknown collection, overflow, recovery, shadow review, independent validation and governance acceptance`
- Owners: `agent-operation, loop-architecture, safety and architecture governance owners`
- Tags: `graph, snapshot-adapter, completeness, unknown, overflow, recovery, shadow, false-negative, independent-review, governance`
- Last reviewed: `2026-08-15`
- Review cadence: `90 days or on graph, collector, overflow, recovery, review or control-strength change`
- Content revision: `work-coordination-promotion-readiness/v1`

## Summary

Promote work-coordination decision support only through separately evidenced
layers: normalized source collection, canonical snapshot assembly, bounded graph
analysis, labeled shadow comparison, recovery drills, exact-candidate independent
review and explicit governance acceptance.

The current implementation prepares and validates those evidence shapes but
remains in Phase 4 awaiting independent validation of an exact committed
candidate. Synthetic accepted-review fixtures prove checker behavior only.

## Scope And Applicability

Use this procedure when evaluating a canonical graph collector/adapter or
proposing stronger use than offline report-only analysis. It applies to
sanitized fixtures and later shadow evidence. It does not collect live provider
facts, grant reviewer independence, issue governance acceptance or activate a
runtime adapter.

## Knowledge Claims

| Claim ID                                      | Kind           | Statement                                                                                                                                                     | Confidence | Source refs                                                         |
| --------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------- |
| `claim:promotion:unknown-not-empty`           | owner-decision | A partial, unknown, stale or unavailable required collection must produce no canonical graph snapshot; it cannot be represented as an empty edge set.         | high       | `source:local:promotion-contract`, `source:local:graph-contract`    |
| `claim:promotion:overflow-fences-wave`        | owner-decision | Exceeding any revision-bound node, edge, group, member or pairwise limit emits bounded diagnostics but no snapshot or candidate wave.                         | high       | `source:local:promotion-contract`, `source:local:graph-evaluation`  |
| `claim:promotion:false-negative-hard`         | owner-decision | A reviewed observed conflict missing from graph prediction or a contradicted completion claim requires candidate revision regardless of advisory performance. | high       | `source:local:promotion-contract`, `source:local:graph-evaluation`  |
| `claim:promotion:independent-exact-candidate` | owner-decision | Safety and architecture reviews must be independent, distinct and bound to the exact commit/tree; implementation-owner tests cannot satisfy the gate.         | high       | `source:local:promotion-contract`, `source:local:engineering-model` |
| `claim:promotion:acceptance-not-activation`   | owner-decision | Explicit governance acceptance selects a maximum permitted control strength but remains separate from runtime installation or effect authority.               | high       | `source:local:promotion-contract`, `source:local:tool-governance`   |

## Sources And Provenance

| Source ID                         | Authority      | Locator                                                                                                                                                | Revision or observation     | Supports                                                          | Limitations                                        |
| --------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------- | ----------------------------------------------------------------- | -------------------------------------------------- |
| `source:local:promotion-contract` | owner-document | [Work Coordination Promotion Readiness Contract](../../agent-loop/work/issue-worktree-orchestration/work-coordination-promotion-readiness-contract.md) | current branch candidate    | completeness, overflow, recovery, review and acceptance semantics | Report-only candidate; not independently accepted. |
| `source:local:graph-contract`     | owner-document | [Work Coordination Graph Contract](../../agent-loop/work/issue-worktree-orchestration/work-coordination-graph-contract.md)                             | current branch candidate    | graph identity, edge semantics and promotion prerequisites        | Does not prove collector completeness.             |
| `source:local:graph-evaluation`   | owner-document | [Work Coordination Graph POC Evaluation](./work-coordination-graph-poc-evaluation.md)                                                                  | reviewed 2026-08-14         | hard gates, corpus separation and residual risks                  | Synthetic/history coverage remains bounded.        |
| `source:local:engineering-model`  | owner-document | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md#eom-decision-protocol)                                         | current repository revision | non-compensable hard gates and independent review routing         | Decision support, not runtime authority.           |
| `source:local:tool-governance`    | owner-document | [Tool Capability Resolution Governance](../../agent-loop/execution-preparation/tool-capability-resolution/governance.md)                               | current repository revision | adapter/effect authority separation                               | Live capabilities require execution-time evidence. |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `promotion-readiness implementation owner`
- Method: `closed-schema validation, pure import inspection, completeness/overflow adversarial tests, shadow false-negative/recovery/reviewer/governance decision tests and compatibility regression`
- Residual uncertainty: `exact committed candidate, independent safety/architecture acceptance, real-history labels, provider collector manifests, recovery drills and governance acceptance remain unavailable`

## Canonical Snapshot Procedure

1. Bind one source packet, target HEAD, graph contract, collection contract,
   collector revision and event cursor.
2. Collect node, precedence, conflict, propagation and convergence facts through
   their owner adapters. Preserve source refs and typed status.
3. Validate exactly one collector owner per collection with complete-or-unknown,
   exact-revision, closed-coverage, deduplication, retry and ordering policies.
4. Require every collection to be `complete`, cover the canonical node set and
   declare no missing node ids.
5. Compute counts and compare all overflow dimensions before materializing a
   snapshot.
6. Return no snapshot on incomplete or overflow evidence.
7. For `snapshot_ready`, pass the normalized graph snapshot through ordinary
   graph, tool, plan, ownership, candidate and execution admission.

`complete` means complete against a revision-bound collection contract, not
omniscient knowledge of reality. A collector defect can still create a false
completeness claim and must be addressed through contract tests and shadow
review.

## Shadow And Recovery Procedure

- Use reviewed sanitized cases and retain unknown labels as unknown.
- Compare canonical observed conflict pairs with predicted pairs.
- Count observed-minus-predicted as hard false negatives.
- Treat predicted complete/observed incomplete as hard false completion.
- Keep predicted-minus-observed as an advisory conservative false-positive
  measure.
- Bind all seven required recovery scenarios and passed/failed drill evidence.
- Revise on any hard false negative, false completion or failed required drill.
- Request evidence on any unknown label or missing required drill.

## Review And Acceptance Procedure

1. Commit the candidate and freeze exact tree/contract/adapter/algorithm digests.
2. Obtain distinct independent `safety` and `architecture` reviews.
3. Resolve revise/reject findings; do not substitute implementation-owner review.
4. Present zero-hard-failure shadow evidence, recovery coverage and review
   limitations to the governance owner.
5. Record requested and accepted control strengths plus rollback/review triggers.
6. Validate the packet. Activation, if any, requires another plan and effect
   owner.

## Evaluation And Current Result

| Lens                     | Current implementation evidence                                                                                            | Current disposition                                |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| snapshot determinism     | equivalent collection/item permutations produce identical adapter reports                                                  | pass-for-implementation                            |
| complete-or-unknown      | non-complete status, coverage gaps and missing ids emit no snapshot                                                        | pass-for-implementation                            |
| overflow                 | every bounded count dimension can fence snapshot materialization                                                           | pass-for-implementation                            |
| graph compatibility      | a complete fixture produces a snapshot accepted by the existing graph kernel                                               | pass-for-implementation                            |
| shadow safety            | false conflict negatives and false completion force revision                                                               | pass-for-checker                                   |
| recovery                 | required/missing/failed scenario sets are independently evaluated                                                          | pass-for-checker; real drills pending              |
| collector responsibility | all five collections have one owner and strict completeness/revision/coverage/failure policies                             | pass-for-manifest-checker; live collectors pending |
| deterministic recovery   | all seven scenarios are injected into pure components and containment receipts are digest-bound                            | pass-for-component-drill; production drill pending |
| independent review       | missing, self, duplicate-lens and candidate-mismatched evidence cannot pass                                                | pass-for-checker; actual review pending            |
| governance               | pending, rejected, candidate-mismatched and lower-strength decisions do not accept the requested strength                  | pass-for-checker; actual acceptance pending        |
| authority/privacy        | pure modules have no external I/O/provider imports; unknown/raw fields are sanitized; every report has no effect authority | pass-for-report-only                               |

## Unknowns And Conflicts

- No production collector currently proves its `complete` assertion against live
  Git, Orca, Codex, GitHub, plan or convergence sources.
- The committed shadow fixture is synthetic and cannot measure real false-negative
  frequency.
- Recovery scenario packet tests are not operational recovery drills.
- Collector manifests describe proposed responsibility and cannot prove live
  provider coverage or completeness.
- The current working tree has no exact committed candidate/tree for independent
  review.
- Governance acceptance cannot be inferred from these tests or from this page's
  verification record.
- Conservative conflicts may reduce throughput; no acceptable false-positive
  threshold is selected.

## Relationships

- `knowledge:operation:tool-neutral-work-coordination`
- `knowledge:operation:work-coordination-graph-poc-evaluation`
- `knowledge:source:work-coordination-graph-algorithms`
- [Promotion Readiness Roadmap](../../../docs/plan/agent-operation/worktree-request-coordination/work-coordination-promotion-readiness-roadmap.md)
- [Recovery Runbook](../../agent-loop/work/active-work-change-impact/references/work-coordination-recovery-runbook.md)
- [Promotion Review Protocol](../../agent-loop/work/active-work-change-impact/references/work-coordination-promotion-review-protocol.md)

## Retrieval Cues

`canonical graph snapshot adapter`, `complete edge collection unknown`, `graph
overflow policy`, `shadow false negative`, `false completion`, `recovery drill`,
`independent safety architecture review`, `governance control strength`.

## Invalidation And Refresh

Refresh on source/collection contract, graph schema, overflow limit, recovery
scenario, shadow label, reviewer policy, candidate binding, governance strength
or runtime activation change, or on any reviewed false negative.

## Non-Authority Boundary

This page cannot collect provider facts, approve completeness, accept a review,
grant governance authority, install an adapter, dispatch work, mutate Git/plan/
candidate state or activate a control strength.

## Change History

- 2026-08-15: Added canonical adapter, completeness/overflow, recovery, shadow,
  independent-review and governance-acceptance operating procedure and current
  implementation limitations.
