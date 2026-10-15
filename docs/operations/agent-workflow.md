# Agent Workflow

This runbook describes how to start and validate work in this repository. It is
for humans and coding agents working in the project-structure reorganization
branch.

## First Five Minutes

1. Check the current task scope.
2. Inspect `git status --short` and avoid reverting unrelated changes.
3. Read `AGENTS.md`.
4. If the task touches structure, read
   `docs/architecture/project-structure.md`.
5. If the task touches source modules, read
   `docs/architecture/module-operating-model.md`.
6. Locate the owning module through
   `config/project-structure/module-boundary-map.mjs`.
7. For material engineering tradeoffs, use the decision order and evidence route
   in [Engineering Operating Model](../architecture/engineering-operating-model.md#eom-decision-protocol);
   route live Run/Task/Dispatch/worktree state to loop-operation governance.
8. For loop/agent work, inventory reusable `artifacts/agent-loop/**` and
   `artifacts/agents/**` first. A proven workflow or responsibility gap may use
   a validated dynamic blueprint; keep mutable state in `.collab/memory/**` and
   sanitized immutable generated run artifacts in `.collab/artifacts/**`.
   Bind workflow revision, branch, worktree topology, loop, agent assignment or
   workflow activity, and artifact paths explicitly; never infer provenance
   from a path, card, terminal, branch, or worktree name.

Do not start by reading every plan file. Use `docs/plan/**` only when the task
or an active index selects a specific plan.

## Task Types

| Task                                      | Read First                                                                                                                | Validate                                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Documentation only                        | `AGENTS.md`, target doc directory README if present                                                                       | format or link check when available                                                   |
| Project structure                         | `project-structure.md`, `module-boundary-map.mjs`, selected `docs/plan/project-structure/*`                               | `npm run fitness`, targeted config checks                                             |
| Domain/application code                   | `module-operating-model.md`, owning package README or tests                                                               | package `typecheck`, package `test`, then wider checks if needed                      |
| Adapter or runtime code                   | owning module docs, relevant adapter tests, env/run scripts                                                               | package `build` or `test`, runtime smoke when available                               |
| Web UI                                    | app README/config, local app scripts, design docs when relevant                                                           | package `typecheck`, `lint`, visual/smoke checks when relevant                        |
| E2E                                       | `e2e/AGENTS.md`                                                                                                           | `npm --prefix e2e run test:<scope>`                                                   |
| Governance                                | target governance script and current failing evidence                                                                     | target script, then `npm run fitness`                                                 |
| Knowledge discovery or publication        | knowledge governance/contract/hooks, the selected store index, owner sources                                              | contract checker, source/freshness review, target digest and publication receipt      |
| External CLI, MCP, API, or runtime tool   | selected tool profiles, external-tool context reference, tool integration and effect owner                                | external-tool-context checker, live capability/target/auth reread, normalized receipt |
| GitHub issue planning                     | `github-issue-operations.md`, issue-planning loop, relevant knowledge context                                             | handoff completeness, provider re-read, relationship reconciliation                   |
| Cross-worktree integration or external PR | worktree lifecycle, source-control, branch-operation governance, accepted contribution evidence, delivery-target contract | settlement, Git delivery check, integration validation, provider PR/CI status         |

## Command Selection

Prefer the smallest command that can prove the touched behavior.

```sh
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm run typecheck
npm run fitness
```

Use Turbo filters when a package name is the clearest scope:

```sh
npx turbo run test --filter=@collab/feature-conversation...
npx turbo run build --filter=@collab/app-chat-gateway...
```

## Planning Gate

### External tool context

Before a material Orca, Codex, Git, GitHub, Docker, CLI, MCP, API, or runtime effect, use
[External tool context operation](../reference/operations/external-tool-context-operation.md)
to discover the domain Artifact Plugin and select only the required capability
profile. Produce a valid
`external-tool-context/v2` using the
[Tool Adapter Contract](../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md),
then add exact mutable locators and current provider/auth observations only in
the local execution envelope immediately before the effect.

If owner documentation does not cover a required feature, record a classified
gap and choose a bounded probe, dated compatibility note, knowledge change
request, external-owner request, human decision, or block. Do not infer product
guarantees from command presence or require product source when the selected
outcome is ordinary public-surface consumption. Conversely, do not describe a
verify-act-reread CLI sequence as atomic or durably acknowledged without owner
or project-owned implementation evidence.

### GitHub issue planning and handoff

When project instructions request follow-up work or an existing backlog needs
reclassification, use the
[GitHub issue planning loop](../../artifacts/agent-loop/work/github-issue-planning/github-issue-planning-governance-structure.md)
and [issue operations runbook](github-issue-operations.md). Discover and compose
durable context through
[Knowledge Governance](../../artifacts/knowledge/governance/knowledge-governance.md)
and the
[Knowledge Context Contract](../../artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md).
Project-specific prose and source maps belong in the `docs/reference/**`
knowledge wiki; the issue must state one outcome, one next bounded action,
relationships, classification, environment, entry/stop gates, validation,
completion evidence, and promotion boundary.

When knowledge is handed across sessions or worktrees, pass the catalog and
content digests plus an opaque draft/change-set reference. The receiving session
re-runs discovery and freshness checks before use. One publication owner may
update the shared page after settlement and independent validation; knowledge
publication does not mutate the issue or grant source authority.

A label or issue checkbox is durable triage context only. Before source work,
refresh the immutable base and run worktree settlement. Multi-phase roadmap
issues select and link a phase contract; they do not become writer assignments.

Before any ready issue opens a writer lane, run the always-on pre-route intake
from
[`issue-worktree-orchestration`](../../artifacts/agent-loop/work/issue-worktree-orchestration/issue-worktree-orchestration-governance-structure.md).
It must bind a bounded knowledge packet, reusable loop/agent inventory, one
active phase plan and readiness decision, worktree/tool preflight, validation
ladder, a validated component-derived lane plan, and event-driven supervision policy into a valid
`issue-execution-intake/v2` record for every new material dispatch. Version 1
is accepted only as legacy/replay evidence. Version 2 must also bind a portable
Knowledge Projection and consumer Execution Context to a runtime-only Local
Execution Envelope, progressive-disclosure decision, exact pre-start placement
receipt, and completion-delivery receipt. Only `execute_now` permits dispatch;
`ask_human` publishes one consolidated HITL request and `blocked` records the
resume condition.

For incident analysis or cross-contract operational drift, create one topic
under [`docs/report/**`](../report/README.md). Keep stable problem IDs in
`problem.md` and the implementation/validation ledger in `solution.md`. A report
does not replace an executable phase plan, reusable `docs/reference/**`
knowledge, or mutable `.collab/memory/**` state.

Use a written plan before:

- moving package paths;
- changing public package exports;
- changing root workspace, TypeScript, Turbo, CI, or deployment config;
- editing shared governance rules;
- making behavior changes across more than one module.

The plan can be short, but it must name:

- owner module;
- changed artifacts;
- compatibility impact;
- validation commands;
- rollback or stop condition.

### Multi-phase plan contract

When a selected plan has more than one executable phase, keep one roadmap for
ordering and one Markdown plan document per phase. A phase document is the
execution contract for that phase and must name its entry gate, owned scope,
completion contract, validation, retry and replan limits, external-blocker
policy, successor, rollback, and evidence. Do not turn a roadmap checklist or a
worker summary into a substitute phase contract.

Only one phase in a plan may be operationally active. `docs/plan/**` records the
selected contract and durable decisions, but it is not mutable runtime state.
Store the canonical phase snapshot under the run's `.collab/memory` boundary,
bind it to the selected plan and phase document digests, and publish any state
change as a separate transition record. Status copied into cards, terminals,
comments, or prose is a projection and must not advance the plan.

An active roadmap has exactly one selected phase contract. Once its final
completion transition is accepted and resources are settled, mark the roadmap
completed, leave no phase selected, and require every phase contract to be
completed or superseded. This prevents the final phase from remaining selected
and being redispatched after the plan has ended.

A transition owner may advance a phase only when:

- the entry and completion contracts are evaluated against the same plan and
  phase revision;
- independent validation has accepted the exact candidate commit and tree;
- required predecessor and integration decisions are accepted;
- no active or settled-but-unreleased worker, unresolved lifecycle event,
  dirty integration path, or read-only mutation contradicts the transition;
- the transition record names its invalidation conditions and successor
  activation effect.

Worker completion alone never advances a phase. Validation rejection starts a
bounded correction attempt only while its retry budget remains. Repeating the
same rejected fingerprint twice, rejecting the phase three times in total, or
observing an unchanged external blocker closes equivalent Task creation and
routes to replan or HITL. A changed blocker digest permits reassessment, not an
automatic implementation retry.

Use the report-only protocol and checker in
[`harness-phase-contract`](../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/references/phase-operation-protocol.md)
until an independently accepted lifecycle decision promotes stronger
enforcement.

Before constructing the snapshot, project Tasks and workers with the
[phase runtime projection](../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/references/phase-runtime-projection.md).
Do not copy Run-wide Task totals or `worker-list.counts.retained` into the
current phase. A Task counts as an attempt only with the exact phase id,
revision, and fingerprint. A retained row blocks settlement only when the
current phase owns it and terminal/release evidence proves that it is still
releasable, pending, or unknown.

### Instruction execution admission

Before a material execution, a new writer wave, or a phase transition, bind
the instruction to the current six-mode catalog; the independently evidenced
`issue-execution-intake/v2` `execute_now` decision for a mutating mode;
requested and observed Task
Root/worktree/HEAD/tree; capability and authority evidence; separate roadmap
source plan/revision, source-phase projection, and canonical-phase projection;
predecessor disposition; stage-appropriate contiguous transition evidence;
assignment acknowledgements; output and validation contract; completion
signal; and per-resource settlement through the report-only
[Instruction Execution Admission Contract](../../artifacts/agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md).

Use v1 only for compatibility with existing packets. New worker-backed
orchestration uses v2: bind a transport receipt and a distinct worker-side Task
acknowledgement plus the acknowledged instruction digest for every assignment;
bind the exact adapter capability probe before activation; and bind a fresh
`runtime-operation-convergence-report/v2` after execution. A failed probe or
non-converged lifecycle is not admitted and cannot be replaced by terminal
presence or Task status.

Run the project command against the runtime-local packet:

```sh
node artifacts/agent-loop/assessment/engineering-gate/instruction-execution-admission/scripts/check_instruction_execution_admission.cjs --input <packet.json> --json
```

`report_only_candidate` is decision support, not permission or acceptance.
`require_context` keeps the pre-execution boundary closed until missing facts
are supplied. `not_admitted` fences the effect or transition, and
`legacy_unverified` preserves backward compatibility without v1 verification.
`loop` and `orchestration` inherit the `single_task` exact-target,
single-writer, bounded workspace, and effect-authority rules. The intake
decision establishes readiness only; neither it nor this report grants effect
authority. Every referenced owner, checkpoint, transition, snapshot,
completion, and settlement item must resolve through unique, fresh,
role-appropriate evidence. During pre-execution, current resources may not be
completed, released, or retained. A distinguishable `pre_existing` retained
resource is compatible only with an evidenced retention owner, sanitized
reason, wake condition, and settlement receipt.
Require a non-empty transition chain for `phase_transition` or a changed
source-phase/canonical-phase ID, state, revision, or digest, with endpoints
anchored to both projections. Permit an empty chain only for an initial
same-projection `pre_execution` packet that explicitly records a not-applicable
predecessor. Do not compare the roadmap source-plan revision/digest to the
canonical phase projection.
Re-run admission immediately before each parallel wave; changed worktree,
HEAD/tree, assignment set, governing digest, capability, authority, phase
state, or resource inventory invalidates the wave fence. Keep exact mutable
selectors in the runtime-local envelope and never store raw prompts,
transcripts, credentials, or private reasoning in a tracked packet.

When normalized facts change the selected execution mode, also use the
report-only
[AI Execution Mode Transition Contract](../../artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-transition/contract.md).
Bind the current state revision, canonical adjacent primary-ladder path or
saved-primary session branch, required guards, and separate observed state.
Mode promotion is an operating-shape transition, not deployment, control
activation, effect authority, phase acceptance, or output acceptance.

## Lifecycle Hook Gate

Use the provider-neutral
[Harness PreHook/PostHook Contract](../../artifacts/loop-architecture/components/harness-engineering/references/harness-pre-post-hook-contract.md)
when a repeatable check belongs immediately before or after a named lifecycle
boundary. A `PreHook` evaluates readiness before an effect and may recommend
continue, hold, stop, or HITL within its declared authority. A `PostHook`
observes an attempted or completed effect and may validate, reconcile, contain,
or fence a successor; it cannot claim that it prevented, rewrote, or rolled
back an effect that already occurred.

Before relying on a hook result:

- resolve the exact hook-set revision, boundary, matcher/trigger, handler ref,
  ordering, input/output contracts, timeout, failure policy, side-effect policy,
  and authority mode;
- keep report-only hooks side-effect-free and emit a
  `harness-hook-receipt/v1` with digests and limitations;
- treat a missing, timed-out, malformed, or stale required receipt according to
  the declared failure policy, never as an implicit success;
- retain acceptance, merge, deployment, provider mutation, and protected-effect
  authority in their owning decisions;
- require a separate reviewed provider adapter and promotion decision before
  loading repository hook definitions into Codex, Claude, CI, or another
  runtime.

The GitHub planning loop binds its current report-only hooks in
[`github-work-item-hook-set.json`](../../artifacts/agent-loop/work/github-issue-planning/hooks/github-work-item-hook-set.json).
The manifest documents when the existing protocols apply; it does not install
runtime command hooks.

For a GitHub work-item shadow pilot, validate
[`github-shadow-pilot-record/v1`](../../artifacts/agent-loop/work/github-issue-planning/schemas/github-shadow-pilot-record.schema.json)
through the
[shadow pilot protocol](../../artifacts/agent-loop/work/github-issue-planning/references/github-shadow-pilot-protocol.md).
A valid pre-entry record can remain non-executable; do not select a payload,
emit Phase 40 invocations, or create a writer dispatch before predecessor
acceptance, default-branch verification, independent review, settlement, and
`execute_now`.

## Implementation Gate

### Minimal Orchestrator and worktree-local delivery

For a chat-originated engineering request, create one sanitized
`work-execution-binding/v1` before writer activation. Bind the opaque origin
session/turn and request digest to the selected reusable or validated dynamic
loop, agent, exact worktree/branch/base, delivery owner, and callback policy.
Keep the raw prompt and callback/provider locator mapping under runtime-private
state.

After the worktree owner acknowledges the binding and completion capability,
the intake Orchestrator exits normal execution. The worktree loop owner plans,
implements, validates, commits, pushes, and creates or updates the Draft PR in
the top-level Task Root. Delegated children return contribution receipts to
their parent and never operate an external PR.

A deterministic event router consumes canonical lifecycle, CI, and provider
events. Suppress start, progress, heartbeat, bounded retry,
validation-running, CI-pending, and unaccepted `worker_done` events from the
originating chat. Deliver only `hitl_required`, `review_ready`, `completed`, or
`stopped`, deduplicated by instruction digest, work revision, event type, and
event revision. A chat reply is evidence until the owning gate records a fresh
digest-bound human decision packet.

Store mutable callback mappings and active state under private-by-default
`.collab/memory/**`. A sanitized portable projection may be published only
under tracked `.collab/memory/shared/**` after workspace-memory inventory and
fitness validation; it remains non-authoritative. Store sanitized immutable
execution bindings, delivery/notification receipts, and bundle manifests under
tracked `.collab/artifacts/**` as generated evidence.

During implementation:

- keep edits bounded to the selected owner module and its direct consumers;
- avoid unrelated formatting churn;
- add or update tests when behavior changes;
- update docs when the change affects module responsibility or operating
  intent;
- treat generated runtime code as a filesystem effect, not automatically as
  source. Before running an install, typecheck, build, test, or generator that
  can write outside ignored caches, record the producer command, source HEAD,
  output roots, ignore/tracking rule, reproducibility, settlement policy, and
  evidence refs in the assignment. A generated client may be required by the
  runtime while still being regenerated rather than committed.
- leave generated files alone unless the task explicitly selects them as
  committed source or the recorded settlement policy authorizes removal.
- before checkout, switch, rebase, reset, or another ref-changing operation,
  settle every present generated effect: remove reproducible ignored output,
  preserve non-reproducible output in a digest-bound checkpoint, or commit
  explicitly selected generated source. Record the receipt before changing
  refs; do not rely on the destination ref's ignore rules to classify leftovers.

## Verification Gate

Before finishing, report:

- files changed;
- validation commands run;
- failed or skipped validation with reason;
- remaining drift or follow-up risk.

For a completed loop/agent composition, also record the bundle digest and
separate loop, agent, and skill dispositions from the Composition Improvement
Review. `promotion_candidate` is report-only and never an automatic source
change.

For architecture work, `npm run fitness` is the preferred final gate. If it is
too broad for the current slice, run the targeted governance script and explain
why the broader command was skipped.

For an engineering decision, preserve the source/evidence refs, decision
authority, focused validation, and stop/escalation receipt. Do not turn an
observation, completed worker, or passed checker into acceptance authority.

## Multi-agent Or Parallel Work

Parallel investigation is useful when scopes do not overlap. Keep synthesis
single-owner.

- One owner per file.
- One selected next action after read-only review.
- Do not let parallel lanes create competing plan documents.
- If two lanes need the same file, stop and merge the work into one owner.

Before naming or dispatching subagents, inventory the in-scope components from
the module boundary map and active phase contract. A component entry names its
owner, source paths, semantic conflict domains, mutable resources, output
contract, validation boundary, shared-contract refs, dependencies, and bounded
context estimate. Do not create a lane merely because a role name sounds
specialized, and do not use the number of directories, retained workers, or
available terminals as the component count.

Run the report-only bounded lane planner in
`artifacts/agent-loop/work/issue-worktree-orchestration/` before creating
Tasks. Freeze shared-contract decisions first; build writer conflict edges for
write/write and read/write paths, semantic domains, mutable resources,
generated-output groups, and serialized Tool effects; then schedule waves
within the smallest worker, writer, review, integration, child-worktree,
context, and total-lane capacity. Every component must appear exactly once in
coverage. Every Task records explicit dependencies, including an independent
validator that depends on all component lanes and a single integration owner
that depends on validator acceptance.

Before parallel repository work, use the
[shared-worktree coordination package](../../artifacts/agent-loop/work/shared-worktree-coordination/shared-worktree-coordination-governance-structure.md).
The dedicated Task Root is the default ownership boundary: coordinator,
researchers, conflict-free scoped writers, read-only validators, and one
integration owner may use separate dispatches in that same worktree. Each
writer needs an atomic claim over exact read/write paths, semantic domains,
mutable resources, generated-output groups, and Tool effect class. Serialize
Git index/ref, integration, workspace-global, fan-in, and other declared shared
effects. Use a delegated child only for an actual collision, a different
accepted base, broad/destructive tool isolation, checkpoint recovery, or
availability isolation—not for chat count, role, model, review, research,
ordinary commit, or ordinary cross-module scope. Verify an exact non-empty
`id:` or `path:` worktree selector and worker-start receipt;
unknown ownership or mismatch stops mutation. Only settled children integrate
bottom-up, and only the root may fan in or deliver an external PR under an
explicit Git delivery contract.

Use distinct topology terms: `dedicated_task_root_required` establishes a
settled Task Root, `task_root_scoped_writers` places conflict-free writers in
that root, `task_root_single_writer` is the compatibility form for a serialized
claim, and `delegated_child_required` places a writer in an isolated child for
one of the exception conditions above. A source change does not make every
delegated child mandatory; every mode still requires exact placement, claim,
and HEAD verification before agent start.

Before continuing in the current checkout, resuming an interrupted chat, or
retiring a child, apply the
[worktree settlement hook](../../artifacts/gates/hooks/worktree-settlement/hook.json).
The current checkout remains eligible when the proposed claim is conflict-free,
every intersecting dirty path belongs to its accepted slice, unrelated dirty
paths are attributable, and the checkpoint is fresh. Admit a known disjoint
writer in place when capacity permits; serialize shared effects and quarantine
writes when an owner or dirty state is unknown. Orca lineage and the selected
Git base are separate facts and both must be recorded.

Use settlement operation `change_ref` before a command changes the checked-out
source ref when the assignment ran a filesystem-producing tool. Version 3 of
the settlement input records each generated effect and returns
`require_safe_checkpoint` while any effect is still planned, present, or
unknown. Version 5 of shared-worktree preflight requires the corresponding
generated-output policy at dispatch, so later sessions can attribute output to
its producer without reconstructing terminal history.

Different child worktrees isolate local edits but may still conflict when they
target the same integration branch, exact paths, schema, public contract,
generated registry, boundary map, or shared plan. Record a semantic conflict
domain and governing-contract digest for each writer, compare claims across the
repository, and serialize overlapping lanes.

If the integration target or a governing contract changes after a child commit
is created, preserve the commit and fence review, integration, and next-phase
tasks. Reapply or rework it in a fresh child from the accepted target, then run
independent validation against the new contract. Contract drift is not another
implementation retry.

The coordinator is the only run consumer. Workers publish through their
assigned dispatch capability and must not bind or acknowledge the coordinator
run. Continue to the next phase only after independent revalidation and scoped
commit integration, not after worker completion alone.

Supervise active Dispatches through the canonical `worker_done`, `escalation`
and `question` Delivery stream. Use a bounded blocking event wait; treat a
timeout as an immutable checkpoint and never replace it with `sleep` plus
terminal or status polling. Track meaningful progress separately from
liveness. After a stable fingerprint repeats at least twice, the report-only
checkpoint router may request one read-only bottleneck inspector for the Run.
Productive bounded activity, a valid declared wait, or an existing inspector
suppresses activation. Reaching the configured limit routes to replan or HITL,
not another equivalent Task.

Before any new material dispatch, and again before a parallel wave, validate
the progressive context admission and smoke-test both placement and completion
on one bounded probe. The requested exact worktree selector must match the
worker-start receipt, the expected HEAD must match the actual HEAD, the Task
input must become the active agent instruction, and a completion signal must be
accepted with the expected Dispatch capability. `input_accepted`, a running
terminal, or an idle TUI does not prove those facts. Keep portable context free
of raw transcript and runtime locators; resolve exact local selectors only from
the runtime-only envelope at the just-in-time gate. On a repeated
placement, input-delivery, or `worker_done` capability fingerprint, stop the
wave and choose the declared coordinator-only or alternate-adapter fallback;
do not redispatch equivalent workers or poll their terminals.

For cross-worktree fan-in or an external pull request, freeze one delivery
target contract before integration. Record the integration owner, accepted
contribution commits, exact base ref and full commit, base and push remote URLs,
head repository and branch, pull-request repository and base branch, update and
merge policies, required checks, and cleanup gate. Do not infer any of those
facts from an Orca parent, a worktree display name, or a conventional remote
name such as `origin` or `upstream`.

Use one clean integration worktree and one integration branch for the accepted
delivery slice. Workers and validators must not push their child branches as
competing pull requests. Before creating a pull request, query the provider for
an existing open request with the same head repository/branch and target
repository/base; update that request when it exists. A Git-only checker can
prove refs, remotes, ancestry, and checkout state, but provider PR existence,
permissions, and CI status remain separate required evidence.

When a new requirement changes active work, checkpoint affected owners before
rebinding the plan. Preserve interrupted dirty work, orphaned commits, and
superseded contributions; do not use worktree removal or broad Git cleanup as
rollback. Repeated operational problems should add a closed fingerprint and a
report-only regression fixture before governance is strengthened.

After an accepted material change, publish one next objective and plan revision
and deliver a revision-bound change envelope to every affected assignment. Use
the provider-neutral
`artifacts/agent-loop/work/active-work-change-impact/` and bind
a concrete message adapter in composition. Delivery, acknowledgement, plan
acceptance, Task mutation, ownership transfer, and source integration are
separate receipts and authorities. Hold only dependent fan-in while a required
recipient is missing, stale, unknown, or escalated; preserve independent work.

For issue-driven parallel work, use
`artifacts/agent-loop/work/issue-worktree-orchestration/`. Concurrency is
bounded by conflict-free scoped claims, serialized shared effects, and
integration, validation, and human-review capacity. Reusable agent profiles are
resolved into revision-bound live assignments; profiles never prove a worker
ran or grant runtime authority.

Use canonical terms from
`artifacts/knowledge/governance/ubiquitous-language-governance.md`. Keep
provider terminology behind explicit mappings: a GitHub issue is a work-item
adapter record, an Orca Task is a runtime DAG node, a Dispatch is one attempt,
and a Git worktree is not Orca lineage. External tools bind through
`tool-adapter-contract`; procedural extensions are allowed only for a declared
dynamic gap and must retain deterministic, authority, sandbox, evidence, and
fallback boundaries.

## Post-Completion Reconciliation

After `worker_done`, phase acceptance, PR publication/update, merge,
post-merge observation, or a close request, run
`artifacts/agent-loop/observation/post-completion-reconciliation/`. Do not mark
the session or work item completed from one of those events alone.

Evaluate these axes independently:

1. exact Dispatch settlement and worker release, retention, or transfer;
2. exact candidate commit/tree and independent validation;
3. PR publication, checks, review and digest-bound merge decision;
4. target reachability and required smoke/deploy verification;
5. knowledge change validation/publication;
6. GitHub work-item DoD, child and successor reconciliation;
7. worker, claim, effect, branch and worktree settlement;

If containment stops a Dispatch and closes its terminal but worker release is
rejected, preserve all three facts separately. Record lifecycle divergence,
the rejection code, runtime owner, and wake condition. Do not report the worker
as released or create an equivalent retry; only an owner-bound reconciliation
may classify the remaining row as stale provider metadata. 8. canonical/projection convergence, close checkpoint and final report.

After merge and target verification, the knowledge, work-item and resource
lanes may collect and write through distinct non-overlapping owners in bounded
parallel. Serialize their fan-in before canonical session close. A
`not_required` lane is terminal evidence; `unknown`, `unavailable`, `blocked`,
or divergent state is not.

Use the report-only router for a closed next-action recommendation. Its result
does not acknowledge a Delivery, accept a candidate, merge a PR, publish
knowledge, close an issue/session, release a resource, delete a branch, or
remove a worktree. Re-read the owning runtime or provider after each effect.

PR merge, public-contract, production, destructive cleanup, legal hold, and
canonical lifecycle recovery remain HITL or named external-authority gates.
Issue closure, session close, and worktree retirement require separate
receipts.

## Repeated Confusion Rule

If a workflow repeats the same no-progress state, stop broad discovery and write
down:

- what was confusing;
- which source of truth conflicted;
- the smallest doc, governance, or structure fix that would prevent recurrence.

Prefer fixing the underlying ambiguity over adding permanent prose to
`AGENTS.md`.
