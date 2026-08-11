# Session Slice Delivery Loop Governance Structure

## Purpose

This package turns a validated execution slice into a truthful commit set,
slice completion summary, session checkpoint, and final observability report.

It is architecture-neutral. It supports every common loop pattern and accepts
context-defined or AI-inferred patterns only after they project into a complete
delivery adapter contract.

## Artifact Layout

```text
artifacts/agent-loop/operation/session-slice-delivery/
  session-slice-delivery-governance-structure.md
  loop.yaml
  architecture-adapters.json
  skill/
    deliver-session-slice/
      SKILL.md
      agents/openai.yaml
      references/
        architecture-compatibility.md
        delivery-protocol.md
        lifecycle-ledger-reconciliation.md
        final-reporting.md
      scripts/
        check_delivery_architecture_compatibility.py
        check_delivery_record.cjs
        test_check_delivery_architecture_compatibility.py
        test_delivery_schemas.cjs
  templates/
    slice-completion-summary.md
    session-final-report.md
  schemas/
    architecture-adapter.schema.json
    architecture-adapter-set.schema.json
    canonical-lifecycle-evidence.schema.json
    slice-delivery-record.schema.json
    session-final-report.schema.json
```

## Context Boundary

Use this loop when:

- a validated slice needs commits and a session checkpoint;
- parallel, routed, iterative, supervised, hierarchical, quorum, review-only,
  or monitoring contributions must be aggregated correctly;
- a context package declares a nested or inferred architecture;
- Git and session evidence must be reconciled after interruption;
- an external task or worker is complete while canonical lifecycle facts are
  missing, stale, or contradictory;
- all slices are terminal and a metric-backed final report is required.

Do not use it to select product architecture, bypass validation, infer write
permission from a role, commit unrelated dirty changes, or turn metrics into an
automatic completion decision.

## Governance

1. Load the active session, slice, readiness, ownership, and validation refs.
2. Resolve the session's agent composition, contribution bindings,
   coordinator mode, delegated subtree decisions, independent validation,
   single integration owner and unresolved human gates.
3. Resolve primary, nested, and inferred patterns through the architecture
   adapter registry.
4. Reject delivery when any layer lacks dependency, aggregation, authority,
   evidence, partial-completion, recovery, or metric semantics.
5. Classify contributions as source change, finding, validation, route decision,
   approval, or monitoring.
6. Apply leaf-to-root pattern gates and retain rejected, deferred,
   non-selected, dissenting, and failed evidence.
7. Confirm acceptance criteria, validation, ownership claims, and explicit
   stage paths.
8. Apply the readiness-selected commit policy and named integration-owner
   binding. In `coordination_only` mode, the orchestrator cannot create the
   integration commit.
9. Record commit intent, actual commit set or `no_commit` reason, and
   reconciliation status.
10. Compare external execution state with canonical lifecycle state through an
    accepted ledger-read evidence snapshot. A trusted reader verifier must
    authenticate or re-read the snapshot binding, receipt, digest, and latest
    offset; JSON Schema validates structure only. On divergence, fence
    successors and require a human recovery action before canonical append and
    projection rebuild. A self-asserted canonical state, ref list, or local JSON
    file is not completion evidence.
11. Generate the slice summary and metric snapshot, then apply the post-slice
    session checkpoint.
12. When all criteria are terminal, aggregate compatible metric scopes and
    generate the final report before session completion or archive.

## Architecture Compatibility

The guaranteed adapters cover:

- `pipeline`;
- `fan_out_fan_in`;
- `expert_pool`;
- `generator_validator`;
- `supervisor`;
- `hierarchical_delegation`.

Every adapter also declares `objectiveChangePropagation`. Pipelines fence from
the earliest invalidated stage, fan-out/fan-in waits on affected branches,
expert pools revalidate routing, generator-validator loops renew validation,
supervisors revise their Task set, and hierarchical delegation propagates down
and aggregates acknowledgement upward. The field selects delivery semantics;
it does not send a message, publish a plan, or mutate runtime state.

Quorum, veto, consensus, coordinator-only, read-only review, monitoring, and
context-specific dispatch modes are normalized as aggregation or contribution
capabilities rather than pretending they are always new primary patterns.

Nested patterns apply leaf to root. Hierarchical subtrees may create isolated
subtree commit sets, but parent integration remains a separate gate. Failed
inner gates cannot be overwritten by outer synthesis.

Unknown inferred patterns use the extension contract in
[architecture compatibility](./skill/deliver-session-slice/references/architecture-compatibility.md).
An unknown label is acceptable; incomplete delivery semantics are not.
Context packages publish extensions as `delivery-architecture-adapters.json`
and validate them with the adapter-set schema. The compatibility checker
discovers that filename under `artifacts/` or accepts an explicit
`--extension-registry` path.

## Role Separation

Governance owns:

- delivery adapter resolution;
- contribution and aggregation classification;
- commit, checkpoint, summary, metric, and recovery contracts;
- report-only compatibility findings.

Guardrails own:

- unresolved architecture or authority stops;
- validation and ownership enforcement;
- unrelated-diff exclusion;
- truthful failure, dissent, and non-selection preservation;
- protection against metric-driven completion fabrication.

Runtime adapters own Git, SQLite, filesystem projection, orchestration, or
provider mechanics. This package names their ports and evidence, not their
implementations.

## Phase Profile

| Phase                    | Pattern                               | Purpose                                                              | Output                    |
| ------------------------ | ------------------------------------- | -------------------------------------------------------------------- | ------------------------- |
| Intake                   | `pipeline`                            | load session, slice, readiness, ownership, validation, and Git facts | delivery source index     |
| Architecture Resolution  | `expert_pool` + `generator_validator` | select registered adapters or validate an extension                  | resolved pattern stack    |
| Contribution Aggregation | selected pattern stack                | apply architecture-local acceptance leaf to root                     | accepted contribution set |
| Delivery Gate            | `generator_validator`                 | audit validation, claims, stage paths, intent, and commit result     | slice delivery record     |
| Session Checkpoint       | `pipeline`                            | publish summary, metrics, next action, and recovery state            | slice checkpoint          |
| Final Reporting          | `fan_out_fan_in`                      | aggregate delivery, quality, cost, coordination, and recovery scopes | final session report      |

## Structured Outputs

The canonical session ledger stores facts and decisions. Package templates and
schemas define portable projections:

- architecture adapter registry;
- slice delivery record;
- slice completion summary;
- session final report.

The current slice-delivery record requires `lifecycleLedger` and a closed
`commitOutcome.outcomeCode`; it no longer accepts free-form
`commitOutcome.reason`, commit purpose, or residual-risk narrative. Commit
purpose and residual risk use closed codes. Existing records remain historical
evidence, but a new projection must add these fields and must use
`alignment: blocked` when the legacy record cannot prove canonical lifecycle
alignment. Migration cannot invent historical ownership or human decisions.

The current final-report projection likewise uses `decisionOwnerRef`, opaque
identity/evidence refs, closed remaining-risk and follow-up codes, bounded
metric scalars, and closed units. It rejects the former free-form
`decisionOwner`, `criterion`, `remainingRisk`, metric interpretation or
recommendation, and follow-up prose fields. Legacy reports remain historical;
they are not silently relabelled as current-schema completion evidence.

Commit messages remain ordinary repository history. The session ledger maps
commit hashes to session, slice, assignment, validation, and evidence refs
without requiring local runtime ids in public commit messages.

## Evidence And Metrics

Slice reporting includes:

- accepted/rejected/deferred/non-selected contributions;
- aggregation decision and authority;
- validation and ownership audit;
- commit intent, commit set, reconciliation, and residual dirty state;
- progress, cost, quality, delivery, coordination, and recovery metrics;
- next slice, pause, rescope, block, or completion candidate.

Session reporting aggregates only compatible scopes. It preserves pattern,
branch, revision, task, subtree, dissent, and quality labels before totals.

## Governance Fitness

- Framework governance: common loop, session, provenance, source-control, and
  delivery governance.
- Context governance: this package's adapter registry, projections, skill, and
  report-only checker.
- Individual governance: active session facts, current architecture selection,
  commits, validation, metrics, and coordinator decisions.
- Default strength: report-only compatibility checking; existing safety and Git
  approval policies remain authoritative.
- Promotion: require repeated cross-package use, stable adapter semantics,
  accepted migrations, and low false-positive behavior.
- Waivers: record missing adapter field, owner, containment, expiry, and next
  review; a waiver does not authorize commit with ambiguous ownership.

## Guardrails

Stop delivery when:

- a pattern stack cannot resolve to adapters;
- quorum, veto, routing, revision, dynamic-task, or subtree evidence is missing;
- commit or decision authority is unclear;
- stage paths exceed accepted source contributions or claims;
- worker completion is substituted for aggregation or validation;
- final synthesis loses leaf evidence, dissent, failure, or route non-selection;
- Git and session records cannot be reconciled safely.

## Guaranteed Local References

- [loop profile](./loop.yaml)
- [architecture adapters](./architecture-adapters.json)
- [deliver session slice skill](./skill/deliver-session-slice/SKILL.md)
- [architecture compatibility](./skill/deliver-session-slice/references/architecture-compatibility.md)
- [delivery protocol](./skill/deliver-session-slice/references/delivery-protocol.md)
- [lifecycle ledger reconciliation](./skill/deliver-session-slice/references/lifecycle-ledger-reconciliation.md)
- [final reporting](./skill/deliver-session-slice/references/final-reporting.md)
- [slice completion template](./templates/slice-completion-summary.md)
- [session final report template](./templates/session-final-report.md)
- [architecture adapter schema](./schemas/architecture-adapter.schema.json)
- [architecture adapter-set schema](./schemas/architecture-adapter-set.schema.json)
- [canonical lifecycle evidence schema](./schemas/canonical-lifecycle-evidence.schema.json)
- [slice delivery schema](./schemas/slice-delivery-record.schema.json)
- [session final report schema](./schemas/session-final-report.schema.json)
- [architecture compatibility checker](./skill/deliver-session-slice/scripts/check_delivery_architecture_compatibility.py)
- [slice delivery record checker](./skill/deliver-session-slice/scripts/check_delivery_record.cjs)
- [checker regression test](./skill/deliver-session-slice/scripts/test_check_delivery_architecture_compatibility.py)
- [schema and semantic regression test](./skill/deliver-session-slice/scripts/test_delivery_schemas.cjs)
- [common delivery governance](../../../loop-architecture/core/slice-delivery-observability-governance.md)
- [slice delivery checkpoint](../../../loop-architecture/hooks/slice-delivery-checkpoint.md)

## Discovered Source Evidence

Discover at runtime:

- active request, plan, readiness review, and selected architecture candidate;
- context package `loop.yaml`, role profiles, communication policies, and
  context-defined adapter extensions;
- `.collab/memory` facts and projections;
- current worktree, branch, diff, ownership claims, validation, commits, PR, and
  CI state;
- prior reports only when referenced by the active session or recovery record.

## Relationship To Common Loop Architecture

This package specializes:

- [Pre-Route Workflow Resolution](../../../loop-architecture/core/pre-route-workflow-resolution.md)
- [Execution Provenance Governance](../../../loop-architecture/core/execution-provenance-governance.md)
- [Runtime Work Session Governance](../../../loop-architecture/core/runtime-work-session-governance.md)
- [Source Control Governance](../../../loop-architecture/core/source-control-governance.md)
- [Slice Delivery And Observability Governance](../../../loop-architecture/core/slice-delivery-observability-governance.md)

## Reporting Format

Report the resolved pattern stack and adapters, contribution classification,
aggregation and authority, validation and ownership audit, commit policy and
set, session checkpoint, metric snapshot, residual risk, and next action.

## Update Rules

Add an adapter only when a repeated architecture cannot project into an
existing adapter without losing completion, authority, evidence, recovery, or
metric meaning. Do not add aliases for decorative pattern names. Keep current
task ids, branches, exact metrics, and run status out of this package.
