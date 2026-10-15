# Runtime Context Admission And Lifecycle Convergence

## Knowledge Identity

- Knowledge ID: `knowledge:operation:runtime-context-lifecycle-convergence`
- Knowledge type: `procedure`
- Status: `current`
- Scope: material issue execution from context composition through settled close
- Owners: agent-operation coordinator and runtime adapter owner
- Tags: `context-admission, progressive-disclosure, worktree, completion, outbox, settlement`
- Last reviewed: `2026-08-13`
- Review cadence: `90 days or on intake/runtime adapter contract change`
- Content revision: `issue-execution-intake/v2`
- Projection profile ref: `knowledge:operation:runtime-context-lifecycle-convergence`

## Summary

This procedure turns several independent safety contracts into one dispatch
decision. It prevents a material worker from starting with stale or excessive
context, on the wrong worktree/base, without its active instruction, or without
a usable completion path. It also prevents a worker result or PR merge from
being mistaken for full lifecycle close.

The procedure is decision support and report-only until a runtime adapter
explicitly consumes it. It never grants source, provider, merge or cleanup
authority.

## Scope And Applicability

Apply after an issue has an executable handoff and before any new material
writer dispatch. Continue applying it through completion acknowledgement and
post-completion reconciliation. It covers repository report-only intake v2 and
the evidence an Orca runtime adapter must later produce. It does not migrate
historical v1 records, authorize provider effects, or settle current runtime
resources without fresh receipts.

## Knowledge Claims

| Claim ID                           | Kind      | Statement                                                                                                                 | Confidence | Source refs                                     |
| ---------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------- |
| `claim:context:three-tiers`        | procedure | Portable Projection and Execution Context are separated from a runtime-only Local Execution Envelope.                     | high       | `source:intake-v2`, `source:knowledge-contract` |
| `claim:context:progressive`        | procedure | Disclosure advances from safety and descriptors to selected body and a just-in-time mutation gate under explicit budgets. | high       | `source:intake-v2`, `source:problem-report`     |
| `claim:placement:pre-start`        | procedure | Exact worktree, HEAD, instruction and base timing are verified before agent start.                                        | high       | `source:intake-v2`, `source:workflow`           |
| `claim:completion:three-semantics` | procedure | Completion intent is produced once, delivered until acknowledged, and applied exactly once idempotently.                  | high       | `source:intake-v2`, `source:supervision`        |
| `claim:lifecycle:separate-axes`    | procedure | Dispatch, candidate, delivery, post-merge, knowledge, work item, resources and close remain separate until fan-in.        | high       | `source:post-completion`                        |

## Sources And Provenance

| Source ID                   | Authority                   | Locator                                                                                                | Supports                                  | Limitations                               |
| --------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------- | ----------------------------------------- |
| `source:intake-v2`          | owner contract              | `artifacts/agent-loop/work/issue-worktree-orchestration/schemas/issue-execution-intake.schema.json`    | executable admission shape                | Report-only checker does not dispatch.    |
| `source:knowledge-contract` | framework contract          | `artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md`          | portable knowledge and authority limits   | Local runtime locators are adapter facts. |
| `source:workflow`           | project owner document      | `docs/operations/agent-workflow.md`                                                                    | worktree and execution routing            | Runtime state must be reread.             |
| `source:supervision`        | framework/project procedure | `artifacts/agent-loop/observation/execution-supervision/execution-supervision-governance-structure.md` | structured completion and acknowledgement | Adapter capability must be observed.      |
| `source:post-completion`    | loop contract               | `artifacts/agent-loop/observation/post-completion-reconciliation/loop.yaml`                            | completion axes and close fan-in          | Runtime adoption is separate.             |
| `source:problem-report`     | sanitized observation       | `docs/report/runtime-context-and-lifecycle-convergence/problem.md`                                     | incident population and failure modes     | Snapshot, not live status.                |

## Three Context Tiers

| Tier                     | Contents                                                                     | Portability  | Forbidden content                                          | Consumer                        |
| ------------------------ | ---------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------- | ------------------------------- |
| Knowledge Projection     | selected claims, source/digest, conflicts, omissions, risk and assurance     | portable     | paths, terminals, secrets, raw transcript, authority grant | curator, validator, coordinator |
| Execution Context        | task-specific claims, budgets, sufficiency and projection binding            | portable     | raw transcript and local runtime locators                  | assigned agent and coordinator  |
| Local Execution Envelope | exact worktree selector, local checkout locator, capability and receipt refs | runtime-only | promotion to reusable knowledge or issue body              | runtime adapter                 |

The Local Execution Envelope is not embedded in portable context. Intake stores
only its opaque reference, digest, portability flag and presence of runtime
locators. Consumers resolve it only at the just-in-time mutation gate.

## Progressive Disclosure Levels

Disclosure is a bounded state transition, not arbitrary prompt accumulation.

1. `safety_header`: authority ceiling, task objective, stop conditions and
   accepted revision/digest.
2. `descriptor`: available claim IDs, summaries, source freshness, conflicts,
   unknowns and estimated cost. This allows selection before body loading.
3. `body`: only selected claim bodies and the minimum evidence needed for the
   active decision.
4. `just_in_time_gate`: immediately before mutation, resolve the Local Execution
   Envelope and re-check worktree, HEAD, instruction and completion receipts.
5. `completion_capsule`: after work, publish a bounded result, validation,
   residual risk and completion intent; do not return the full transcript.

An executable intake must include at least safety header, descriptor and
just-in-time gate. Body may be deferred when descriptors plus owner contracts
are sufficient. A completion capsule is output context and is reconciled after
execution rather than used to authorize dispatch.

## Budget And Sufficiency

Track both token and byte budgets because tool output and structured evidence do
not map reliably to model tokens. Record selected and omitted claim counts and
reserve a separate conflict budget. Context is sufficient only when:

- every protected or material claim needed for the next action is selected;
- every omission is known and non-blocking;
- conflicts and unknowns have explicit dispositions;
- used token/byte values do not exceed their budgets;
- projection and execution-context digests/revisions are bound;
- no raw transcript reference is delivered.

Budget compliance alone does not prove sufficiency. If necessary material does
not fit, narrow the task or ask for a larger reviewed budget; do not truncate a
conflict silently.

## Conflict And Unknown Handling

Classify conflicts before deciding admission:

- `normative_conflict`: two owner contracts give incompatible requirements;
- `temporal_conflict`: evidence was valid at different revisions or times;
- `placement_conflict`: requested and observed runtime location differ;
- `capability_conflict`: declared and observed adapter behavior differ;
- `evidence_conflict`: projections of the same lifecycle fact disagree.

Material conflicts must be `resolved` or `scope_narrowed`. An unknown must be
`resolved` or `retained_nonblocking` with an owner and evidence reference. Any
other disposition selects `recompose`, `ask_human` or `blocked`, never
`execute_now`.

## Worktree Topology Terminology

Keep safety ownership separate from physical topology:

- `dedicated_task_root_required`: material mutation needs a settled Task Root;
  it does not by itself require a child worktree or a global writer lock.
- `task_root_scoped_writers`: conflict-free writers work in the verified Task
  Root after atomic path/domain/resource/output/effect claims.
- `task_root_single_writer`: compatibility form for one serialized scoped
  writer after shared-worktree preflight.
- `delegated_child_required`: an isolated child is required for a collision
  that physical isolation can remove, a different accepted base,
  broad/destructive tool isolation, checkpoint recovery, or availability
  isolation.

The placement mode records `dedicated_task_root`,
`task_root_disjoint_writers`, `task_root_single_writer`, or `delegated_child`.
The runtime receipt must still prove the exact requested and observed worktree,
HEAD, and scoped claim for every writer mode.

## Admission Procedure

### 1. Freeze the task and sources

Select one active phase contract and its digest. Discover owner knowledge and
record selected/excluded claim IDs, source freshness, unknowns and catalog
digest. Historical plans and raw transcripts are evidence sources, not active
instructions.

### 2. Compose and assure context

Build a portable Knowledge Projection, independently assure high-risk or
protected claims, and compose a consumer Execution Context against its digest.
Record budgets, counts and sufficiency. Keep all authority effects `none`.

### 3. Resolve topology and local execution

Run worktree settlement and shared-worktree preflight. Choose one topology mode,
then create a runtime-only Local Execution Envelope. Before agent start, obtain
one placement receipt proving:

- requested worktree ref equals observed worker-start worktree ref;
- expected full Git object ID equals actual HEAD;
- selected Task input became the active instruction;
- the base verification happened before agent start.

An accepted create call, live terminal or idle UI does not replace this receipt.

### 4. Prove completion delivery

Smoke-test the exact Dispatch capability that the worker will use. Bind its
receipt to the lane plan. Reject retained failure fingerprints and repeated
failure counts. Use these semantics:

- produce a completion intent once;
- durably retain and deliver it at least once until acknowledged;
- apply the intent exactly once through an idempotency key;
- retain a separate acknowledgement receipt.

“Try to send exactly once” is not a supported delivery guarantee. If the smoke
fails, select the declared coordinator-only or alternate-adapter fallback or
publish one resumable HITL packet.

### 5. Validate one v2 intake

Bind all prior evidence into `issue-execution-intake/v2` and run the schema and
semantic checker. Only `execute_now` opens the writer. `ask_human` contains one
question and resume condition. `blocked` preserves the changed evidence needed
for reassessment.

### 6. Execute with just-in-time revalidation

Resolve the Local Execution Envelope immediately before mutation and compare its
digest and receipts with the admitted record. A changed HEAD, instruction,
capability or owner invalidates admission. Recompose; do not continue because a
terminal is already running.

### 7. Reconcile completion and close

Consume structured completion deliveries and acknowledge them. Treat terminal
state as liveness only. Reconcile these axes separately:

1. dispatch terminal state;
2. candidate result;
3. delivery/acknowledgement;
4. post-merge verification;
5. knowledge publication;
6. work-item reconciliation;
7. resource settlement;
8. lifecycle/session close.

PR merge or worker completion can trigger reconciliation but cannot collapse
the axes. The final close transition requires per-resource terminal settlement
and a provider re-read where provider state is involved.

## Source-Control Delivery And No-Omission Reconciliation

Before a ref change, integration, PR publication or merge, freeze one Git and
provider snapshot and run worktree settlement. Record the exact base repository,
base commit, push repository, head branch, PR repository/base, accepted
contributions, required checks, merge policy and cleanup gate. Orca lineage and
a conventional remote name do not prove any of those facts.

Reconcile every dirty or retained path into exactly one terminal disposition:
integrated, already integrated, deferred with owner, independently retained,
generated and settled, or blocked unknown. The final proof is not “everything
is staged.” After commit, the delivery checkout is clean and these values are
identical:

```text
local candidate HEAD
  = pushed remote branch HEAD
  = provider PR head object ID
```

When multiple open PRs overlap exact paths or semantic domains, serialize them.
Merge the prerequisite PR first, re-read provider `main`, then merge that base
into each published successor branch. Do not rebase or force-push a published
branch. Resolve shared documents by tracing both commits and owner contracts;
choosing an entire conflict side is not semantic reconciliation.

After merge, verify the provider merge commit is reachable from provider
`main`. A clean local main with no local-only commits may fast-forward to that
ref. Divergence, dirty paths, an unknown generated effect, absent checks or an
unapproved review stops synchronization or cleanup. Branch deletion and
worktree retirement occur only after a separate settlement decision.

## Repeated Failure Policy

Fingerprint failures using the stable contract revision plus failure class,
placement/capability digest and relevant environment revision. After the same
fingerprint appears at two no-progress checkpoints, stop equivalent Task or
session creation. A changed blocker digest permits reassessment, not automatic
retry. Valid next decisions are recompose, coordinator-only, alternate adapter,
HITL or abandonment with preserved evidence.

## Validation And Observability

Separate three kinds of evidence:

- contract validity: schema, semantic checker, link and fitness results;
- runtime adoption: percentage of new material dispatches with valid v2,
  pre-start receipt and zero raw transcript refs;
- outcome convergence: placement mismatches, completion smoke failures,
  acknowledgement latency, repeated fingerprints and coverage of the eight
  completion axes.

Suggested metrics include context-admission rejection count, progressive
disclosure budget ratio, raw-transcript rejection count, dispatch placement
mismatch count, completion acknowledgement latency, idempotent duplicate apply
suppression count and post-completion convergence coverage. `unknown` is not
zero, high-cardinality refs remain outside metric labels, and metrics do not
decide completion.

## Legacy And Migration

`issue-execution-intake/v1` remains valid for historical evidence and replay.
Do not rewrite old records to imply evidence that was never collected. Newly
admitted material dispatches use v2. A runtime may first deploy v2 in shadow
mode, but shadow validity is adoption telemetry only and does not authorize a
writer until the enforcement boundary is explicitly promoted.

## Relationships

- [Issue execution pre-route lane](issue-execution-pre-route-lane.md)
- [Agent workflow](../../operations/agent-workflow.md)
- [Problem report](../../report/runtime-context-and-lifecycle-convergence/problem.md)
- [Solution ledger](../../report/runtime-context-and-lifecycle-convergence/solution.md)
- [Issue worktree orchestration](../../../artifacts/agent-loop/work/issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md)
- [Post-completion reconciliation](../../../artifacts/agent-loop/observation/post-completion-reconciliation/post-completion-reconciliation-governance-structure.md)
- [Branch operation governance](../../../artifacts/agent-loop/work/shared-worktree-coordination/branch-operation-governance.md)
- [Worktree settlement](../../../artifacts/gates/hooks/worktree-settlement/hook.json)
- [Source-control delivery phase](../../plan/agent-operation/runtime-context-lifecycle-convergence/phases/25-source-control-reconciliation-and-delivery.md)

## Retrieval Cues

`컨텍스트 점진적 공개`, `raw transcript`, `worktree base mismatch`, `instruction
binding`, `worker_done capability`, `completion outbox`, `exactly once`, `완료된
workspace live terminal`, `post-completion convergence`, `issue-execution-intake/v2`.

## Unknowns And Conflicts

This page cannot prove that Orca runtime consumes v2, that a provider accepted
a mutation, or that a worktree is currently settled. Those require fresh
runtime/provider receipts. The procedure intentionally excludes raw session
logs from delivery context; authorized investigators may inspect them as
restricted evidence and publish only a sanitized, digest-bound result.

The owner contracts use both Task Root and isolated-child safety language. This
page resolves the terminology for intake composition, but a runtime adapter
must still map those terms to its supported topology and report any mismatch as
a material capability conflict.

## Invalidation And Refresh

Refresh this page when intake schema revision, knowledge portability rules,
worktree preflight, completion delivery, post-completion axes or Orca adapter
receipts change. A stale page remains discoverable but cannot authorize a new
dispatch; re-run discovery and bind the current owner-source digests.

## Non-Authority Boundary

This procedure cannot approve task scope, grant source-write or provider
authority, start/stop a worker, acknowledge a delivery, integrate a commit,
publish or merge a PR, or retire a worktree. Those effects require their owner
contracts and fresh capabilities.

## Change History

- 2026-08-13: Added digest-bound source-control delivery, path disposition,
  overlapping-PR ordering and post-merge local synchronization procedure.
- 2026-08-12: Published intake v2 context tiers, progressive disclosure,
  pre-start placement, completion delivery and lifecycle convergence procedure.
