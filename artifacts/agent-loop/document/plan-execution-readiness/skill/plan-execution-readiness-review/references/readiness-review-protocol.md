# Readiness Review Protocol

## 1. Verify The Generation Handoff

Confirm the plan exists and the plan-generation owner supplied:

- plan ref and document role;
- source or generation evidence refs;
- document-format, link, package, or other plan-validation refs;
- revision cycle and prior review ref when applicable.

The plan must be materialized before analysis. Missing validation is recorded as
a warning or blocker according to the repository's document contract.

## 2. Discover Evidence

Load only evidence needed to decide the next executable slice:

- latest request and selected plan;
- repository and module instructions;
- current worktree and branch state;
- source and contract references directly affected by the slice;
- validation commands and current baseline;
- tool or environment requirements.

Create a short source index. Historical reports remain discoverable but are not
loaded unless they constrain the active decision.

## 3. Run Structural Analysis And Select Review Path

Run the report-only analyzer. Classify each finding as:

- accepted: the plan should be corrected or supplemented;
- rejected: source evidence shows the signal is already covered elsewhere;
- deferred: not needed for this slice, with owner and trigger;
- blocking: execution cannot be bounded or validated safely.

Thresholds are advisory. A large roadmap may be healthy when it produces a
small active-slice contract.

Use `fast` review for small, low-cost, single-owner plans without unresolved
public-boundary, parallelism, external-tool, expensive-validation, or baseline
signals. Use `full` review when any of those signals applies or when readiness
revision is repeating.

## 4. Derive The Active Slice

The active slice should answer:

| Field         | Question                                                      |
| ------------- | ------------------------------------------------------------- |
| Outcome       | What one observable result changes?                           |
| Owner         | Who owns synthesis and completion?                            |
| Scope         | Which artifact classes and behaviors may change?              |
| Non-scope     | What remains untouched or deferred?                           |
| Dependencies  | What must be true before work starts?                         |
| Compatibility | Which existing contracts or consumers must remain stable?     |
| Delivery      | Which branch, worktree, or review unit contains the change?   |
| Validation    | What is the narrowest proof and when does it escalate?        |
| Stop          | Which discovery requires re-scope, approval, or model change? |

Split the slice when it includes independent outcomes, sequential release
boundaries, or several shared-contract decisions.

## 5. Create Context Capsules

Give each role only:

- a stable capsule id, source revision or digest, binding ref, and assignment
  ref;
- active-slice objective;
- owned paths or read-only boundary;
- relevant source and contract refs;
- output contract and artifact destination;
- validation or review criteria;
- freshness evidence, excluded context, forbidden assumptions, broader
  discovery policy, and stop condition;
- advisory context or time budget.

The coordinator retains the roadmap, cross-role history, and synthesis context.
Missing or stale evidence yields a `context_request`; a worker must not expand
its capsule silently.

## 6. Select Execution Shape

Choose coordinator-only work by default. Add roles only when they produce
distinct outputs from meaningfully different evidence.

Before parallel work, verify:

- shared decisions are frozen;
- mutable resources and files have one owner;
- worker packets are smaller than coordinator context;
- fan-in input and conflict policy are defined;
- tool capability smoke passed;
- fan-in cost is lower than serial execution.

## 7. Freeze A2A, Handoff, And Checkpoint Contracts

For each permitted A2A edge, record the canonical communication-vocabulary
ref, method ref, source and target bindings, purpose, evidence, expected
response, correlation scope, budget or interruption policy, and stop
conditions. Do not duplicate the canonical method enum in the readiness
artifact.

For each output boundary, record a handoff publication policy and target
acceptance contract with exact output/resource digests and freshness. If the
target needs write ownership, require a later transfer-owner decision, old
lease release, and new lease acquisition against the accepted digest. A
message, worker completion, validator verdict, or handoff acceptance never
implies transfer.

Freeze checkpoint kinds and projection fields for activation, output,
validation, fan-in, transfer, backpressure, pause, recovery, and close. Require
event offset, projection revision, correlation/causation, assignment/claim,
publication/acceptance/transfer, output/validation, decision/blocker, and
review-capacity refs.

## 8. Freeze Evidence Contract

Choose a canonical structured or append-only ledger for:

- role and lifecycle state;
- timestamps and output refs;
- findings and decisions;
- validation results;
- warnings, waivers, and recovery.

Generate Markdown projections when needed. Do not require every projection to
repeat the full ledger.

Include per-surface provenance requirements and stable ledger refs for output
materialization, validation, checkpoints, handoff publication/acceptance, and
ownership transfer.

## 9. Decide Readiness And Route Feedback

- `ready`: execution contract is complete and proportional.
- `ready_with_warnings`: warnings have owners and containment.
- `rescope`: work order is too broad, dependent, or expensive.
- `blocked`: authority, contract, environment, or tool capability is missing.

Record the decision owner, review artifact ref, plan backlink, and immediate
next action. The analyzer never makes this decision.

For `rescope`, return accepted findings, unresolved findings, the plan section
or contract to revise, and validation to rerun. Increment the revision cycle,
materialize the plan update, rerun the analyzer, and review again.

For `blocked`, stop execution and record the condition that permits another
review. For accepted decisions, link the readiness artifact from the plan or
active work order before enabling execution.
