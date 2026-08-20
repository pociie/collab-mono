# Loop Hooks

## Purpose

Hooks define repeatable checkpoints for operating loop packages.
They describe when to inspect context, package shape, execution scope, validation evidence, lifecycle state, and skill quality.

These hooks are not Git hooks.
They are operational protocols used by workers and may call scripts from [../scripts](../scripts/README.md).

`PreHook` and `PostHook` are timing roles applied to these protocols, not a
second hook catalog. Bind a concrete protocol, boundary, trigger, order,
failure policy, authority mode, and receipt through the
[Harness PreHook/PostHook Contract](../package/harness-engineering/references/harness-pre-post-hook-contract.md).
Use [Harness PreHook](./harness-pre-hook.md) before a declared operation and
[Harness PostHook](./harness-post-hook.md) after it. A provider runtime adapter
is separate and is never activated merely because a binding exists.

## Hook Order

Use this order unless the latest user request narrows the work:

1. [Loop Start](./loop-start.md)
2. [Context Selection](./context-selection.md)
3. [Knowledge Discovery](./knowledge-discovery.md) when reusable knowledge may
   inform context selection, issue/plan synthesis, or material source work.
4. [Knowledge Context Assessment](./knowledge-context-assessment.md) after
   Projection and Execution Context validation and before material use.
5. [Package Review](./package-review.md)
6. [Plan Readiness Review](./plan-readiness-review.md) before an expensive or
   multi-phase plan begins execution.
7. [Pre-Route Workflow Resolution](./pre-route-workflow-resolution.md) when the
   loop needs agent architecture, parallel review, root-cause discovery, or
   token/speed/quality improvement evidence.
8. [Agent Composition](./agent-composition.md) when a loop needs reusable role
   profiles, skill binding, or report-only role selection.
9. [Model Cost Selection](./model-cost-selection.md) for every model-backed
   assignment after role bounds resolve and before activation.
10. [Active Work Change Impact Review](./active-work-change-impact-review.md)
    when a new or materially revised requirement arrives while writers,
    contributions, review, or integration remain active.
11. [Work Objective Change Propagation](./work-objective-change-propagation.md)
    after an accepted active-work revision and before affected assignments or
    dependent fan-in resume.
12. [GitHub Work Item Reconciliation](./github-work-item-reconciliation.md)
    before dispatching a GitHub-backed slice and after validation, integration,
    gate, dependency, contribution, or effect state changes.
13. [Worktree Settlement](./worktree-settlement.md) before selecting the current
    checkout for a writer, recovering interruption, integrating, abandoning, or
    retiring a worktree.
14. [Session Checkpoint](./session-checkpoint.md) after readiness acceptance and
    before dispatch when execution uses `.collab/memory`, multiple work
    sessions, resumable work, or parallel agent assignments. Reapply it at
    handoff, fan-in, pause, recovery, and close boundaries.
15. [Session Execution Supervision](./session-execution-supervision.md) after
    dispatch and throughout rolling waits, worker completion, settlement, and
    close so progress, liveness, stalls, and orphaned state remain distinct.
16. [Session Handoff](./session-handoff.md) when the current session must seal
    and offer unfinished work to a distinct new chat or runtime session.
17. [Session Resume Acceptance](./session-resume-acceptance.md) in the target
    session before it accepts ownership, creates successor attempts, or resumes
    dispatch.
18. [Checkpoint Recovery](./checkpoint-recovery.md) when an explicit session
    must resume, restore owned resources, or fork from a recovery anchor.
19. [Workspace Memory Operation](./workspace-memory-operation.md) before
    discovering, collecting, comparing, archiving, selecting, resuming from,
    publishing, or retiring `.collab/memory` across worktrees.
20. [Lifecycle Ledger Reconciliation](./lifecycle-ledger-reconciliation.md)
    when an external task, worker, terminal, or commit reports completion but
    the canonical runtime lifecycle ledger is stale, missing, or contradictory.
21. [Slice Execution](./slice-execution.md)
22. [Validation](./validation.md)
23. [Knowledge Change Publication](./knowledge-change-publication.md) when an
    accepted durable finding should be added, updated, superseded, or archived.
24. [Semantic Contribution Reconciliation](./semantic-contribution-reconciliation.md)
    when several commits, worktrees, or structurally conflicting implementations
    must be proven against the current integration target.
25. [Slice Delivery Checkpoint](./slice-delivery-checkpoint.md) when validated
    output must become a commit set, slice summary, metric snapshot, and
    post-slice session checkpoint.
26. [Phase Acceptance Gate](./phase-acceptance-gate.md) after candidate delivery
    and before the declared successor can become dispatchable.
27. [Lifecycle Transition](./lifecycle-transition.md)
28. [Composition Improvement Review](./composition-improvement-review.md)
    after validated output and resource settlement, so loop, agent, and skill
    reuse/improvement/promotion dispositions become explicit.
29. [Skill Improvement](./skill-improvement.md) when the composition review or
    repeated evidence selects an existing skill improvement.
30. [Operational Observability Review](./operational-observability-review.md)
    at Run, fan-in, integration, recovery, and periodic improvement boundaries
    when source facts must become a catalog-aligned metric snapshot and bounded
    recommendation without acquiring decision authority.

When `loop-plan-generation` creates or updates a plan, its local production
sequence is:

```text
write plan draft
  -> validate the document artifact
  -> hand off to Plan Readiness Review
  -> revise and re-review when required
  -> continue to Pre-Route Workflow Resolution only after readiness acceptance
```

The generic hook order does not imply readiness runs before the plan artifact
exists. It runs after plan evidence has been materialized and validated, and
before agent composition, dispatch, or implementation.

## Core Rules

- Load only the context needed for the current loop action.
- Compose durable knowledge through a catalog-bound context packet; do not
  treat conversational memory or search ranking as verified current knowledge.
- Keep common loop mechanics separate from context-specific guardrails.
- Treat source code, tests, active plans, and user requests as runtime evidence unless the loop package guarantees them.
- Apply source-control governance before file edits and during delivery when the loop will create commits, push, or open a pull request.
- Reconcile accepted intent and invariant-to-target evidence before treating a
  patch conflict, patch-equivalent commit, or stronger-current implementation
  as integrated.
- Reconcile GitHub intent, Orca execution, Git contribution, and runtime-effect
  state without deriving authority from labels, checkboxes, or task status.
- Deliver accepted objective revisions through idempotent provider-neutral
  envelopes and keep delivery, acknowledgement, plan acceptance, Task mutation,
  ownership transfer, and source integration as separate facts.
- Use scripts for repeatable checks, not for architecture judgement.
- Resolve agent workflow architecture from source evidence before assigning
  agents or parallel workers.
- Select reusable agent role profiles only when distinct output contracts are
  visible.
- Define fan-in and aggregation before parallel work starts.
- Bind parallel execution to an explicit work session, agent assignments,
  workspace-wide ownership claims, and a coordinator-owned transfer policy.
- Decide current-worktree eligibility from actual Git, writer, checkpoint,
  lifecycle, and effect evidence. Route a known second writer to a child and
  stop for owner resolution when the writer or dirty state is untracked.
- Treat peer outputs as read-only references until a handoff and ownership
  transfer are accepted.
- Resolve every selected, nested, or inferred architecture through a delivery
  adapter before claiming commit or slice completion.
- Resolve model quality, reasoning, provider compatibility, full-path cost,
  usage observation, and one bounded escalation independently for each
  model-backed assignment.
- Derive a bounded active slice, preflight baselines and tools, and define
  context, validation, retry, evidence, and budget strategy before expensive
  execution starts.
- Start automated checks as report-only.
- Declare every harness binding as `pre` or `post` against an exact lifecycle
  boundary; do not infer timing from a document name.
- A PreHook may recommend prevention or input narrowing only before the effect.
  A PostHook may reconcile or fence successors but cannot claim that an
  already-produced effect was prevented or rolled back.
- Declare hook order, timeout, failure policy, idempotency keys, side-effect
  policy, and receipt type. Similar provider event names do not prove compatible
  behavior or authority.
- Keep reasoning-evidence retention `policy_refs_only_activation_off`; hook
  output never grants hidden-reasoning capture, persistence, decrypt, rollout,
  or production authority.
- Treat worker completion and phase acceptance as separate facts; only a
  revision-bound accepted decision opens a successor gate.
- Do not dispatch future-phase readiness while the predecessor acceptance gate
  is closed.
- Promote checks to hard gates only through lifecycle hardening.

## Hook Report

When a hook is applied, record:

- selected loop package;
- current request classification;
- source evidence consulted;
- knowledge query, catalog digest, selected/excluded items, freshness,
  unknowns, context packet digest, context-assessment status/recommendation,
  consumption state/evidence, or change/publication receipt;
- hook used;
- hook-set and binding ID/digest, timing role, lifecycle boundary, order,
  failure policy, input/output digests, normalized outcome, and receipt ref;
- scripts run;
- workflow pattern and fan-in policy when pre-route workflow resolution was
  applied;
- selected role profiles and skill bindings when agent composition was applied;
- improvement dimensions targeted, such as root-cause discovery, token use,
  speed, quality, governance safety, or reusability;
- model decision, price snapshot, cost envelope, actual usage, validation, and
  escalation refs when model cost selection was applied;
- warnings or blockers found;
- work session, assignment, claim, checkpoint, or recovery refs when runtime
  session governance was applied;
- worktree snapshot, current-versus-child decision, interruption disposition,
  retirement evidence, and improvement fingerprints when settlement was applied;
- GitHub issue graph digest, dependency and parent drift, contribution and
  authority state, gate refs, and selected reconciliation outcome;
- objective and plan revision, architecture-pattern propagation, delivery and
  acknowledgement receipts, missing recipients, lifecycle application, and
  convergence state when active work changed;
- supervision classification, progress and liveness clocks, declared wait,
  repeated fingerprint, and worker disposition refs when execution supervision
  was applied;
- lifecycle divergence, human decision, reconciliation event, projection, and
  successor-fence refs when ledger reconciliation was applied;
- semantic contribution disposition, invariant-to-target mappings, validation,
  and residual-risk refs when integration reconciliation was applied;
- metric population and window, source and join quality, catalog-aligned
  observations, bounded signals, guard metrics, and separately owned decision
  refs when operational observability review was applied;
- next slice or stop condition.
