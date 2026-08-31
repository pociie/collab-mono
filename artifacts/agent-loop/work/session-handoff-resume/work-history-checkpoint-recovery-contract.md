# Work History, Checkpoint, And Recovery Contract

## Purpose

This contract defines provider-neutral facts for detailed work-history tracking,
recoverable checkpoints, rollback planning, checkpoint-based forks, and session
resume. It specializes the durable fact, projection, decision, ownership, and
recovery rules in
[Runtime Work Session Governance](runtime-work-session-governance.md)
without selecting a repository schema, Git command, filesystem implementation,
or current task.

Use the machine-readable
[catalog](./policy/work-history-checkpoint-recovery.policy.json) for report-only
vocabulary validation and the
[Checkpoint Recovery Hook](runtime-work-session-governance.md) at recovery
boundaries.

## Canonical Separation

Keep four concerns separate:

1. **Facts** are append-only events and durable operation receipts.
2. **Recovery anchors** bind one canonical event position to immutable state,
   resource, validation, claim, effect, and continuation refs.
3. **Projections** are replaceable timeline, current-state, checkpoint, and
   diff views rebuilt from canonical facts.
4. **Decisions** authorize pause, resume, restore, fork, compensation, transfer,
   rescope, or stop. A projection or metric never makes the decision.

Rollback never rewrites facts. It records a request, plan, authority decision,
safety checkpoint, compensating operations, validation, outcome, and a new
recovery epoch.

## Work History Event Contract

Every event records:

- schema version, event id and session-local sequence;
- event type, session ref, and slice/run/assignment refs when applicable;
- recovery epoch, correlation id, and immediate causation id or explicit root;
- actor and authority refs;
- classification, occurred-at time, evidence refs, and bounded payload digest;
- prior-event digest when the selected ledger uses digest chaining.

Record observable intent, input/output refs, tool outcome, changed-resource
digests, validation, decisions, and failure codes. Do not record credentials,
secret values, replayable grants, private reasoning, complete environment
dumps, or unredacted raw tool output. Large safe output is stored by immutable
reference rather than copied into every event or model context.

## Recovery Anchor Contract

A recovery anchor contains:

- checkpoint id and kind;
- session, slice, run, and recovery-epoch refs;
- canonical event position, session revision, projection revision, and state
  digest;
- workspace/source revision refs without requiring a Git implementation;
- worktree identity, full HEAD and tree, selected base, integration target,
  staged/unstaged/conflicted/untracked manifests, and dirty-state digest when
  repository work is in scope;
- owned-resource snapshot, patch, blob, and claim refs;
- validation, decision, handoff, external-effect, and continuation refs;
- creation actor, authority, and time.

Checkpoint creation rejects stale event/projection positions, changed resource
digests, unresolved exclusive-write conflicts, unsafe retained content, or
missing continuation material. A rejected checkpoint is a fact but not a
recovery target.

A checkpoint is not automatically a commit. Plan-driven source delivery keeps
`phase_atomic` commit granularity unless an explicit operator checkpoint or
external SHA review boundary selects another policy.

## Recovery Modes

- `resume`: keep current source state, rebuild or refresh derived state, audit
  claims, apply Worktree Settlement, and start a fresh run when needed. Resume
  in place only when the current checkout remains writer-eligible.
- `restore_owned_paths`: restore only accepted, digest-bound resources after
  creating a safety checkpoint and obtaining required authority.
- `fork_from_checkpoint`: preserve current state and begin a new isolated
  workspace/branch/session lineage from the recovery anchor. This is the
  default when preservation is requested or unrelated drift exists. Record
  workspace-manager lineage and actual Git base separately, then verify the
  child's full HEAD before mutation.

External compensation is an operation within an accepted plan, not a fourth
implicit mode. Missing compensators, ambiguous ownership, unverified digests,
or irreversible effects keep the plan blocked.

## Recovery Plan Contract

A plan freezes:

- request and target refs, current and target recovery epochs;
- selected mode and decision status;
- changed, restored, preserved, unowned, and conflicting resource refs;
- external effects and compensator refs;
- required safety checkpoint and ordered recovery operations;
- invalidated validation refs and the revalidation contract;
- required authority and human gates;
- hard-stop reasons, freshness digest, and expiry.

Planning is read-only. Execution rechecks every digest, event position, claim,
authority, and effect before mutation. A changed precondition produces a new
plan; it is never silently widened.

## Recovery Execution Contract

Execute in this order:

1. pause dispatch and freeze new mutation;
2. verify plan freshness and authority;
3. create and verify a safety checkpoint;
4. apply Worktree Settlement and verify current-versus-child eligibility;
5. apply one declared operation at a time with durable receipts;
6. stop on the first uncontained failure;
7. run the invalidated validation ladder;
8. append the recovery outcome and projection state;
9. increment the recovery epoch, create a fresh run, and re-audit ownership;
10. resume only after canonical/projection and worktree reconciliation.

Worker completion, a successful process exit, projection freshness, or an
expired lease does not prove recovery success.

## Authority Tiers

- **Always allowed:** inspect history, list checkpoints, verify digests, rebuild
  replaceable projections from current canonical facts, and produce a dry-run.
- **Approval required:** change tracked or untracked source, restore current
  workspace paths, revert shared commits, transfer ownership, invoke an
  external compensator, or resume across a material readiness invalidation.
- **Forbidden:** delete or rewrite canonical history, silently import a
  projection, mutate outside accepted claims, expose secrets, destructively
  downgrade schema, reset/clean broad workspaces, or infer authority from a
  role/model/worker label.

## Fitness And Hardening

The catalog and checker begin report-only. Promote a rule only after owner,
scope, known violations, false-positive review, migration path, recovery path,
and acceptance exist. A repeated prose reminder should become a focused
contract, test, hook, or fitness rule rather than permanently expanding a root
context file.
