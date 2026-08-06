# Plan Execution Readiness Review

## Review Identity

- Plan ref:
- Roadmap refs:
- Reviewer / decision owner:
- Review mode: report-only
- Reviewed at:

## Plan Generation Handoff

- Document role:
- Generation evidence refs:
- Plan document-validation refs:
- Revision cycle:
- Prior readiness review ref:
- Handoff status:
- Review path: fast / full

## Source Evidence Index

| Evidence | Why required | Loaded by          |
| -------- | ------------ | ------------------ |
|          |              | coordinator / role |

## Analyzer Signals

- Command:
- Accepted findings:
- Rejected findings and evidence:
- Deferred findings, owner, and trigger:

## Active Slice

- Outcome:
- Boundary owner:
- Scope:
- Non-scope:
- Dependencies:
- Compatibility:
- Expected artifact classes:
- Delivery boundary:
- Stop / rollback condition:

## Preflight

| Area             | Check | Result | Attribution / containment |
| ---------------- | ----- | ------ | ------------------------- |
| baseline         |       |        |                           |
| resources        |       |        |                           |
| tool capability  |       |        |                           |
| runner semantics |       |        |                           |
| generated output |       |        |                           |

## Context Capsules And Budgets

| Role | Evidence refs | Output | Context / time budget | Stop condition |
| ---- | ------------- | ------ | --------------------- | -------------- |
|      |               |        |                       |                |

## Agent Composition

- Composition ref:
- Framework catalog ref:
- Project authority map ref:
- Coordinator mode: local_owner / coordination_and_integration / coordination_only
- User runtime selection and narrowed fields:
- Integration-owner binding:
- Human gates and owners:
- Unresolved fields:

| Binding | Responsibility | Source/profile | Activation | Authority | Outcome/output | Parent/validator | Delegation | Commit boundary | Escalation |
| ------- | -------------- | -------------- | ---------- | --------- | -------------- | ---------------- | ---------- | --------------- | ---------- |
|         |                |                |            |           |                |                  |            |                 |            |

## Execution Shape

- Mode:
- Parallelism reason or coordinator-only reason:
- Maximum workers:
- Maximum revision cycles:
- Shared decisions frozen:
- File and mutable-resource ownership:
- Fan-in artifact and conflict policy:

## Delivery Architecture

- Primary and nested pattern stack:
- Registered or extension adapter refs:
- Adapter layers (leaf-to-root id, parent, pattern, adapter, aggregation,
  authority, commit boundary, partial-completion, recovery, metrics):
- Contribution kinds:
- Outer delivery aggregation and partial-completion policy:
- Outer delivery decision authority and evidence refs:
- Commit policy: automatic_after_validation / approval_required / manual_only / no_commit
- Commit authority and evidence refs:
- Recovery scope:
- Metric aggregation refs:
- Inferred architecture source refs and unresolved fields:

## Runtime Session Binding

- Canonical root: `.collab/memory`
- Mode: create / resume
- Work session ref or creation key:
- Workspace / worktree ref:
- Plan, readiness, and active-slice refs:
- Canonical ledger and current projection refs:
- Session checkpoint ref:
- Recovery and legacy-path conflict policy:

## Assignment And Ownership Matrix

| Assignment | Binding / worker ref | Parent | Read refs | Exclusive write claims | Mutable resources | Private output root | Published output ref | Stop condition |
| ---------- | -------------------- | ------ | --------- | ---------------------- | ----------------- | ------------------- | -------------------- | -------------- |
|            |                      |        |           |                        |                   |                     |                      |                |

- Workspace-wide ownership conflict policy: reject overlapping write
- Peer output policy: read-only until accepted handoff and ownership transfer
- Ownership transfer owner:
- Lease heartbeat / stale recovery policy:
- Independent reviewer and final integration owner:

## Review Capacity And Backpressure

- Maximum concurrent assignments:
- Maximum unreviewed outputs:
- Oldest unreviewed age boundary:
- Maximum pending human decisions:
- Fan-in / integration wait boundary:
- New-dispatch pause and queue-drain policy:

## Evidence Strategy

- Canonical ledger:
- Role output refs:
- Generated views:
- Provenance fields frozen before dispatch:
- Recovery representation:

## Validation Ladder

| Level       | Command or review | Contract proved | Escalation trigger |
| ----------- | ----------------- | --------------- | ------------------ |
| focused     |                   |                 |                    |
| owner       |                   |                 |                    |
| integration |                   |                 |                    |
| final       |                   |                 |                    |

- Failed-only retry policy:
- Full acceptance rerun trigger:

## Readiness Decision

- Decision: ready / ready_with_warnings / rescope / blocked
- Warnings and owners:
- Blockers:
- Waivers and expiry:
- Next action:
- Readiness artifact ref:
- Plan or active work-order backlink:

## Revision Feedback

- Accepted findings to apply:
- Rejected findings and evidence:
- Unresolved findings:
- Return target in plan generation:
- Document validation to rerun:
- Analyzer rerun required:
- Next readiness path: fast / full / none
