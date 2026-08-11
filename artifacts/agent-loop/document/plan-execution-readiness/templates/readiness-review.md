# Plan Execution Readiness Review

Use this full template only for guarded readiness. Ordinary bounded phases use
[Minimal Phase Entry](./minimal-phase-entry.md) and keep that decision in the
canonical runtime ledger rather than creating a tracked readiness document.

## Review Identity

- Plan ref:
- Contract version: `plan-execution-readiness/v2`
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

| Capsule ref | Binding / assignment | Evidence / freshness refs | Output | Discovery policy                 | Context / time budget | Stop condition |
| ----------- | -------------------- | ------------------------- | ------ | -------------------------------- | --------------------- | -------------- |
|             |                      |                           |        | context_request_only / forbidden |                       |                |

Record the immutable source revision or digest, excluded context/non-scope,
and any unresolved context request for each capsule. A stale or mismatched
capsule blocks dispatch.

## A2A Communication Policies

- Canonical vocabulary ref:

| Policy ref | Phase | Source binding | Target binding(s) | Method ref | Purpose / evidence | Expected response | Correlation scope | Budget / interruption | Stop condition |
| ---------- | ----- | -------------- | ----------------- | ---------- | ------------------ | ----------------- | ----------------- | --------------------- | -------------- |
|            |       |                |                   |            |                    |                   |                   |                       |                |

Messages coordinate work but do not publish an accepted output, accept a
handoff, release a lease, or transfer ownership.

## Handoff Publication, Acceptance, And Transfer

| Handoff policy ref | Source assignment | Target assignment | Capsule / output / evidence refs | Digest / freshness rule | Acceptance owner and contract | Transfer policy ref | Next action / stop |
| ------------------ | ----------------- | ----------------- | -------------------------------- | ----------------------- | ----------------------------- | ------------------- | ------------------ |
|                    |                   |                   |                                  | exact / fresh only      |                               |                     |                    |

- Publication event requirements:
- Acceptance event requirements:
- Ownership-transfer decision, old-release, and new-acquisition requirements:
- Changed-digest rejection and correction owner:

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
- Event-trace policy ref:
- Handoff policy refs:
- Ownership-transfer policy ref:
- Checkpoint policy ref:
- Recovery and legacy-path conflict policy:

## Assignment And Ownership Matrix

| Assignment | Binding / worker ref | Parent | Capsule refs | Communication / handoff refs | Exclusive write claims | Mutable resources | Private output root | Published output ref | Stop condition |
| ---------- | -------------------- | ------ | ------------ | ---------------------------- | ---------------------- | ----------------- | ------------------- | -------------------- | -------------- |
|            |                      |        |              |                              |                        |                   |                     |                      |                |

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
- Decision-owner binding and evidence refs:
- Queue-drain target:
- Resume conditions:

## Checkpoint Policy

- Checkpoint policy ref:
- Required kinds: activation / output / validation / fan-in / transfer / backpressure / pause / recovery / close
- Event offset, projection revision, generated-at, correlation, and causation fields:
- Assignment, claim, publication, acceptance, transfer, output, validation, decision, and blocker refs:
- Review depth / oldest age / pending-human-decision fields:
- Projection mismatch and recovery policy:

## Evidence Strategy

- Canonical ledger:
- Role output refs:
- Generated views:
- Provenance fields frozen before dispatch:
- Per-surface provenance requirements and verification refs:
- Output materialization, validation, checkpoint, publication, acceptance, and transfer refs:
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
