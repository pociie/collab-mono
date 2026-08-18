# Worktree Request Coordination Execution Plan

Status: `completed-and-superseded-for-parallel-writer-policy` by
[Same-Worktree Parallel Writer Operating Model Plan](same-worktree-parallel-writer-model-plan.md).

## Purpose And Selected Slice

This one-phase plan implements a report-only request-ingress coordinator for
multiple user sessions in one worktree. It also records reusable operating
knowledge and a diagnostic ledger. The selected slice ends after deterministic
classification, documentation and repository validation; runtime enforcement
and UI product implementation are follow-up work requiring separate authority.

Document role: `execution_plan`.

## Inputs And Authority

- current `AGENTS.md` routing and safety protocol;
- `docs/architecture/{project-structure,module-operating-model,engineering-operating-model}.md`;
- `docs/operations/agent-workflow.md`;
- shared-worktree, runtime-session, active-work-change, work-objective-change,
  plan-readiness and worktree-lifecycle contracts;
- prompt engineering quality knowledge and contract package;
- sanitized Git history and current Orca/Git observations;
- official OpenAI worktree, subagent and multi-agent documentation.

These inputs support design and validation. They do not authorize runtime
session control, Task mutation, branch changes or product UI effects.

## Baseline And Preflight

- Repository: `collab-mono`.
- Starting branch: `main` at the observed clean baseline on 2026-08-14.
- Current checkout: one active Codex writer; a second terminal is an idle shell.
- Active overlap: separate instruction-ingress hardening branches modify root
  loop registry/readme, instruction-admission files and agent workflow docs.
- Path decision: do not modify those overlapping surfaces. Use a new common
  contract, the existing active-work operation package, a new knowledge page,
  this plan and a bounded report topic.
- Collaboration mode: `shared_single_writer` for this repository slice.

Stop if another writer claims an owned path, the target HEAD changes during a
write-sensitive validation, or the checkout gains unrelated dirty changes.

## Owned Paths

- `artifacts/loop-architecture/package/worktree-request-coordination-contract.md`
- `artifacts/agent-loop/operation/active-work-change-impact/**` additions and
  package-local updates
- `artifacts/knowledge/operations/worktree-multi-session-request-coordination.md`
- `artifacts/knowledge/index.md`
- `docs/plan/agent-operation/worktree-request-coordination/**`
- `docs/report/worktree-request-coordination/**`
- the bounded topic row in `docs/report/README.md`

## Execution Contract

1. Record the observed evolution from multi-session state through shared
   worktree, active-work impact, execution admission and prompt governance.
2. Publish reusable knowledge for UI projection, prompt delivery, conflict
   classification, dedicated-loop goal review and orchestration tradeoffs.
3. Define a provider-neutral, closed, digest-bound packet with no prompt body,
   transcript, secret or private reasoning field.
4. Implement a deterministic report-only evaluator and adversarial tests.
5. Extend the existing operation package metadata and operator protocol without
   changing root registries currently owned by another branch.
6. Run focused tests, loop-package validation, Markdown formatting/link checks,
   knowledge validation and repository fitness.

## Acceptance Criteria

- a current session set cannot be replaced by terminal count;
- path ancestor overlap, semantic-domain overlap and mutable-resource overlap
  produce a replan/redistribution decision;
- a second disjoint writer in one worktree is routed to an isolated child;
- unknown ownership, stale targets and safety blockers fail closed;
- dedicated-loop material goal impact requires a fresh human decision;
- a conflict-free writer still requires a complete plan binding;
- read-only and successor-only routes remain available;
- outputs provide per-session dispositions without performing effects;
- all reusable claims identify sources, uncertainty, refresh triggers and a
  non-authority boundary.

## Retry, Rollback And Delivery

The same failed invariant may be corrected twice. A third unchanged failure is
reported as blocked rather than hidden by a new request or session. Rollback is
file-level removal of the new report-only package additions and local metadata
references; no runtime migration is required. Delivery state is
`repository candidate` until independent review and any runtime/UI adoption.
