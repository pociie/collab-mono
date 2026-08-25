# Phase 00: Settlement, Baseline, And Adoption Reconciliation

- Phase ID: `reusable-artifact-improvement-program-00`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/reusable-artifact-improvement-program/00-roadmap.md`
- Phase revision: `1`
- Owner: `worktree-settlement-and-reusable-artifact-integration-owners`
- Predecessor phase: `none`
- Successor phase: `reusable-artifact-improvement-program-10`
- Canonical state ref: `.collab/memory/reusable-artifact-improvement-program/phase-00/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Produce one immutable, owner-resolved baseline and an explicit adoption
disposition for the loop-scope candidate, parent plan-realization changes, and
context-tool-memory changes before any common reusable-artifact source is
modified.

## Entry Gate

- the roadmap revision is selected by the plan owner;
- the current integration target and accepted remote base are read explicitly;
- every relevant worktree passes the settlement check or remains read-only;
- parent dirty paths and semantic conflict domains have named owners;
- the scope candidate commit resolves locally without mutation;
- no external pull, push, PR, or branch-flow effect is inferred from Orca
  lineage.

## Inputs And Evidence

- exact roadmap and phase digests;
- current repository, worktree, branch, HEAD, tree, and porcelain status;
- accepted remote integration ref and commit;
- scope candidate commit
  `51a56c2df5f3288510031ceec3ae679245518313` and exact changed paths;
- current parent changes and owner acknowledgements for plan-realization and
  context-tool-memory work;
- shared-worktree preflight, settlement, and source-control contract digests;
- current component responsibility, scope, prompt, tool, context, memory, and
  phase contracts.

## Owned Scope

- immutable baseline and comparison evidence under the selected run's
  `.collab/artifacts/**` boundary;
- semantic reconciliation matrix for scope, plan-realization, context, tool,
  memory, observability, checker registry, and documentation surfaces;
- adoption dispositions and an exact Phase 10 source fence.

## Non-Scope

- modifying common loop-architecture files;
- integrating or rewriting the scope candidate;
- installing external Skills, tools, or MCP servers;
- changing runtime assignments, authority, phase state, GitHub, or branch flow;
- declaring the parent work complete from Git or Orca status alone.

## Allowed Task Kinds

- `baseline_inventory` while the phase is selected and sources are read-only;
- `worktree_settlement_review` for each relevant worktree;
- `semantic_reconciliation` after immutable inputs are captured;
- `phase_validation` after the matrix and source fence are frozen.

## Execution Contract

One coordinator captures the baseline. Readers may inspect owner evidence, but
no writer changes common source. Compare candidate and parent changes by stable
responsibility and semantic conflict domain, not only by patch overlap. Record
for each difference: `adopt`, `compose`, `preserve_parent`, `supersede`,
`defer`, or `require_context`, with owner and validation consequences.

Every task binds this phase id and revision, the exact target revisions, and a
stable fingerprint. Worktree and resource state is captured before transition.

## Observation

Capture source revisions, dirty digest, candidate commit/tree, owner evidence,
path and semantic overlaps, governing-contract digests, unresolved conflicts,
adoption dispositions, excluded paths, generated-output state, and settlement
limitations.

## Completion Contract

- the baseline and comparison are immutable and digest-bound;
- every relevant dirty path and semantic domain is owned or explicitly
  unresolved;
- scope candidate and parent changes have one disposition per stable
  responsibility;
- no existing context-tool-memory or plan-realization change is silently lost;
- Phase 10 has an exact clean worktree/base, source path fence, predecessors,
  migration obligations, and validation owner;
- independent read-only validation accepts the baseline and reconciliation.

## Stop Conditions

- any relevant worktree has unresolved write ownership;
- expected HEAD, target, candidate, contract digest, or parent change set
  drifts;
- a comparison requires editing source to determine ownership;
- the same unavailable owner or unchanged blocker repeats beyond policy;
- private memory, prompt, transcript, credential, or runtime-handle content
  would enter durable evidence.

## HITL Conditions

- two owners claim incompatible semantics for the same common responsibility;
- the accepted Git base or integration target cannot be resolved independently;
- preserving both candidates would create duplicate authority or registry
  owners;
- a destructive cleanup, branch rewrite, or abandonment is proposed.

## Worker Settlement

Readers must be terminal or released. A current-phase retained resource blocks
transition unless a distinct retention owner, reason, wake condition, and
settlement receipt exist. Other-phase or pre-existing resources are recorded
but do not enter current phase totals.

## Validation

- run shared-worktree preflight and settlement checks against the exact
  baseline;
- validate candidate path sets, non-merge identity, and tree reachability;
- validate all referenced local links and exact contract digests;
- independent reviewer confirms reconciliation completeness and no source
  mutation.

## Retry And Replan

The fingerprint joins repository, target, candidate, dirty digest, governing
digests, and owner set. One correction may repair an incomplete baseline. A
repeated unchanged ownership conflict routes to HITL; target or contract drift
creates a new phase revision rather than a correction retry.

## Blocked External Policy

For an external branch, owner, or provider blocker, record owner, digest,
observed state, wake condition, and refresh method. Do not poll or create an
equivalent task until the blocker digest changes.

## Transition And Successor

The transition owner may mark Phase 00 completed and select Phase 10 only from
an accepted validation bound to the exact baseline and reconciliation digests,
with all current-phase resources settled. The transition grants no source-
writing or integration authority by itself.

## Rollback

Supersede the baseline and reconciliation with a new revision while preserving
the prior evidence. Do not clean or rewrite any parent or candidate worktree as
rollback.

## Evidence

- baseline inventory and dirty digest;
- worktree settlement and preflight reports;
- scope-candidate path and responsibility comparison;
- semantic reconciliation matrix;
- independent validation and transition record.

## Outputs

- immutable Phase 00 evidence bundle;
- one adoption disposition per compared responsibility;
- exact Phase 10 clean base, source fence, predecessor set, and owner set;
- accepted or blocked terminal transition record.
