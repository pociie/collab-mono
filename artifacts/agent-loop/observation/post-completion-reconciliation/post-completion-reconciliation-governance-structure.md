# Post-Completion Reconciliation Governance Structure

## Purpose

This package turns a completion signal into an ordered, recoverable set of
delivery and settlement decisions. It keeps Dispatch, candidate, pull request,
target verification, knowledge, work-item, resource and canonical-session
completion as separate axes and reports the next owned lane without performing
the effect.

## Artifact Layout

```text
artifacts/agent-loop/observation/post-completion-reconciliation/
  loop.yaml
  post-completion-reconciliation-governance-structure.md
  schemas/
    post-completion-snapshot.schema.json
    post-completion-decision.schema.json
  examples/
    worker-done-unaccepted.example.json
    merged-followups-pending.example.json
  invariants/
    post-completion-invariants.md
  scripts/
    post_completion_router.py
    test_post_completion_router.py
```

## Context Boundary

Use this loop after a worker completion, accepted phase, PR publication or
update, merge observation, post-merge result, or close request. Use it again
whenever one of those authority-bearing facts changes.

Do not use it to accept a candidate, merge a PR, publish knowledge, mutate an
issue, repair a lifecycle ledger, stop a worker, close a session, or retire a
worktree. The router only classifies the current immutable snapshot.

## Completion Axes

| Axis                     | Required evidence                                          | Separate owner or authority     |
| ------------------------ | ---------------------------------------------------------- | ------------------------------- |
| Dispatch settlement      | exact Task/Dispatch outcome and worker disposition         | Orca lifecycle owner            |
| Candidate acceptance     | exact commit/tree and independent validation               | acceptance owner                |
| PR delivery and review   | provider PR, check and review receipts                     | integration owner and reviewers |
| Merge                    | current target and digest-bound merge decision             | human/provider authority        |
| Post-merge verification  | reachability and smoke/deploy evidence                     | target operation owner          |
| Knowledge publication    | validated change set, target claim and publication receipt | document integration owner      |
| Work-item reconciliation | current graph, DoD and successor disposition               | GitHub work-item owner          |
| Resource settlement      | workers, claims, effects and worktree settlement           | runtime/worktree owners         |
| Session close            | canonical offsets, close checkpoint and final report       | canonical lifecycle owner       |

No axis implies another. In particular, `worker_done`, a completed Task, a
passed check, merged PR, closed issue, completed card, or low metric value is
never substituted for end-to-end convergence.

## Workflow

1. Freeze one post-completion snapshot after a canonical or provider event.
2. Settle the exact Dispatch before output acceptance or terminal reuse.
3. Materialize and independently validate the candidate.
4. Route PR publication, check/review correction, or a merge HITL packet.
5. After merge, prove target reachability and smoke/deploy outcome.
6. Run knowledge publication, work-item reconciliation and resource settlement
   in bounded parallel lanes with distinct owners and no overlapping targets.
7. Fan in the three receipts, reconcile lifecycle/projection offsets, write the
   close checkpoint and final report through their owning adapters.
8. Report `completed` only after the canonical session is completed or
   archived and every required axis is terminal.

## Parallelism And Backpressure

Read-only provider, knowledge-gap, issue-graph, resource and observability
collection may run in parallel. Writes remain single-owner per source path,
knowledge target, work item, branch and runtime claim. Review capacity is a
dispatch constraint; a review backlog holds new optional work but does not
cancel independent accepted work.

The follow-up fan-in waits only for required lanes. A `not_required` knowledge
or post-merge axis is terminal evidence, not a missing receipt. Unknown,
blocked and unavailable remain non-terminal unless an authorized continuation
owner and resume condition are recorded outside this report-only package.

## HITL And Authority

Require a digest-bound human decision for pull-request merge, product direction,
public-contract break, production release, destructive cleanup, legal hold, or
canonical lifecycle recovery. The router reports the missing or pending gate;
it cannot create, resolve or replay it.

Issue closure, session close and worktree retirement have different owners and
receipts. An accepted close recommendation must still execute through each
owning adapter and be re-read before another axis changes.

## Role Separation

| Role                           | Owns                                                                             | Must not own                                                                  |
| ------------------------------ | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| work orchestration coordinator | snapshot fan-in, lane routing, backpressure and close-readiness report           | candidate acceptance, source/issue/knowledge mutation, merge or close effects |
| quality reviewer               | exact candidate and convergence validation                                       | source correction, commit, gate resolution or completion decision             |
| bounded integration owner      | accepted commit set and branch/PR delivery                                       | content reimplementation, merge or issue closure                              |
| document integration owner     | accepted knowledge target publication                                            | claim acceptance, issue mutation or runtime state                             |
| human owner                    | merge, material policy, production, destructive and canonical-recovery decisions | safety-policy bypass or fabricated evidence                                   |

## Governance And Guardrails

Governance defines the completion axes, lane DAG, evidence placement, role
composition, closed decision vocabulary and promotion criteria. Guardrails
keep the router report-only, require provider and canonical re-reads, preserve
unknown as non-terminal, prevent authority collapse, and stop close while any
required axis is pending, blocked, unavailable or divergent.

## Evidence Placement

- SQLite/runtime ledger: append-only Task, Dispatch, Delivery, gate,
  checkpoint, lifecycle, effect and settlement facts.
- Artifact store: policy-approved or encrypted content bytes.
- `.collab/memory/**`: regenerable current session and phase projections.
- `artifacts/knowledge/**`: reusable provider-neutral operating claims.
- `docs/reference/**`: curated project procedures and source maps.
- `docs/plan/**`: selected contracts and completed plan history.
- GitHub: sanitized scope, PR, review, decision, validation and follow-up
  projections.

Portable records exclude prompts, hidden reasoning, transcripts, credentials,
personal data, absolute local paths and replayable approval material.

## Governance Fitness

- Framework governance: runtime convergence, session checkpoints, source
  control, branch operation, knowledge, work-item reconciliation, worktree
  settlement and operational observability.
- Package governance: closed snapshot/decision schemas, deterministic router,
  fixtures and tests.
- Runtime responsibility: adapters collect current facts and perform separately
  authorized effects; this package never does.
- Initial control strength: report-only.
- Promotion: require shadow runs across worker, review, merge, failed smoke,
  follow-up, divergence and close paths; stable join coverage; known false
  positives; an owner; waiver/rollback behavior; and accepted lifecycle
  hardening.

## Guaranteed Local References

- `artifacts/agent-loop/observation/execution-supervision/loop.yaml`
- `artifacts/agent-loop/work/session-slice-delivery/loop.yaml`
- `artifacts/agent-loop/observation/post-completion-reconciliation/runtime-operation-convergence-contract.md`
- `artifacts/gates/hooks/session-checkpoint/hook.json`
- `artifacts/gates/hooks/worktree-settlement/hook.json`
- `artifacts/agent-loop/work/github-issue-planning/github-work-item-governance.md`
- `artifacts/agent-loop/observation/execution-supervision/operational-observability/operational-observability-governance.md`
- `artifacts/agent-loop/work/shared-worktree-coordination/branch-operation-governance.md`
- `artifacts/knowledge/governance/knowledge-governance.md`

## Discovered Evidence

Discover the active objective and plan revision, exact Task/Dispatch and worker
disposition, candidate commit/tree, current target, PR/check/review state,
post-merge evidence, knowledge change set, work-item graph, resources, gates,
canonical offsets, close checkpoint and final report at runtime. Do not copy
live identifiers into this reusable package.

## Reporting

Report snapshot ref, primary decision, closed reason codes, active and blocked
lanes, required human gates, `authorityEffect: none`, close readiness and one
next-action code.

## Update Rules

Add a state or lane only when an observed completion path cannot be represented
without losing authority, evidence, recovery or idempotency semantics. Keep
provider-specific labels behind adapters and add a regression fixture for every
repeated operational gap before strengthening enforcement.
