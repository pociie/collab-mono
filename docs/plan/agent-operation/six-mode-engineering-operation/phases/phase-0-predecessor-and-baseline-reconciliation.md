# Phase 0: Predecessor And Baseline Reconciliation

- Phase ID: `phase-0-predecessor-and-baseline-reconciliation`
- Plan status: `selected`
- Plan ref: `docs/plan/agent-operation/six-mode-engineering-operation/six-mode-engineering-operation-roadmap.md`
- Phase revision: `1`
- Owner: `six-mode-baseline-owner`
- Predecessor phase: `none`
- Successor phase: `phase-1-contract-and-artifact-responsibility-hardening`
- Canonical state ref: `.collab/memory/six-mode-engineering-operation/phase-0/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Produce one privacy-safe, revision-bound baseline and predecessor decision that
makes the six-mode implementation slice safe to edit in Phase 1.

## Entry Gate

- The roadmap, operating context, and all five phase contracts pass the
  phase-plan contract, readiness, format, and link checks.
- The docs-first plan-bootstrap candidate commit/tree is accepted as the
  immutable input for this phase.
- The isolated worktree identity and selected base `2b7c20cc` are verified.
- Current repository instructions and architecture owner documents are bound by
  digest.
- Mutation intent is `none`; no worker or source-write capability is requested.

## Inputs And Evidence

- `AGENTS.md`, `docs/operations/agent-workflow.md`, and the three selected
  architecture operating documents.
- `artifacts/loop-architecture/core/pre-route-workflow-resolution.md` and the
  selected-base six-mode governance/catalog/knowledge/reference surfaces.
- Exact local and remote Git refs, branch/worktree topology, Orca status and
  worktree/Run metadata, installed Orca/Codex/Git help, and report-only checker
  output.
- PR #88 candidate `2b7c20cc` and domain-team operation candidate `11ccb8c`.
- Purpose-minimal Codex `session_meta` aggregates only; transcript bodies and
  model reasoning are excluded.
- A bounded, sanitized sample of prior Git, Orca, Codex, branch, worktree, and
  completion-smoke work shapes sufficient to test all observable mode
  predicates without retaining mutable handles or private content.

Mutable snapshots, digests, observations, and decisions belong under the
canonical state ref.

## Owned Scope

- `.collab/memory/six-mode-engineering-operation/phase-0/**`.
- Read-only inspection of repository, Git, Orca, Codex, knowledge, reference,
  plans, and report-only checks.
- The semantic conflict domain is the predecessor/base/readiness decision, not
  any source or shared index.

## Non-Scope

- Editing mode governance, catalogs, scripts, knowledge, reference, source, or
  historical plans.
- Worker dispatch, session mutation, checkpoint restoration, branch
  integration, commit publication, push, pull-request changes, or enforcement.
- Reading Codex transcript bodies or retaining mutable runtime handles in
  durable docs.
- Treating branch names, Task totals, terminal counts, or commit messages as
  acceptance evidence.

## Allowed Task Kinds

- One `baseline_observation` attempt while the phase is selected and ready.
- One `predecessor_reconciliation` decision after all required observations are
  captured.
- One `transition_only` task after completion, validation, and settlement.
- No implementation, writer, worker, retry-wave, session-control, integration,
  or external-effect task is allowed.

## Execution Contract

Use a local-coordinator `pipeline`: owner-source binding -> privacy-safe local
observation -> predecessor/overlap analysis -> tool-readiness decision ->
independent evidence review -> transition decision. The phase is an
`investigation` nested in the roadmap's `loop`; no multi-agent pattern is
selected or activated.

The single attempt carries this phase ID/revision, objective revision, target
commit/tree, and a fingerprint derived from governing digests, predecessor
refs, worktree topology digest, and installed tool versions. Terminal presence
and release state are recorded as `not_requested`; any unexpectedly created
worker or external terminal blocks transition until settled by its owner.

## Observation

Capture exact phase/objective bindings, selected commit/tree, owner-document
digests, local/remote refs, worktree ownership and dirty state, predecessor
path/semantic overlap, current tool versions/help, prior completion-smoke
limitations, checker results, excluded evidence, unknowns, confidence, and
proof that no source or external mutation occurred.

For each bounded historical sample, record the normalized structural facts,
selected mode or `require_context` outcome, missing-context kinds, compatible
agent-pattern disposition, observed execution surface, whether the shape is
re-executable under the current contracts, confidence, and limitations. Do not
infer a mode from a branch name, commit message, Task count, role label, or
terminal presence.

## Completion Contract

Completion requires one accepted baseline packet that:

- classifies every predecessor as `accepted_input`, `wait`, `rebase_after`,
  `integrate_then_revalidate`, `fenced`, or `requires_hitl`;
- identifies one exact Phase 1 base and owned-path set;
- records tool and completion-capability readiness or an explicit degraded
  boundary;
- includes one privacy-safe historical-work calibration covering every mode
  for which sufficient local evidence exists and explicitly records
  `unavailable` rather than inventing evidence for the remaining modes;
- confirms the selected plan remains applicable;
- records current worktree settlement and no unauthorized mutation;
- names all residual unknowns and the next wake condition.

Observation completion alone does not advance the phase.

## Stop Conditions

Stop on dirty or unowned overlapping paths, unresolved semantic ownership,
governing digest drift, missing exact predecessor ref, inconsistent Git base,
private-content exposure, tool identity mismatch, unexpected mutation, unknown
worker/worktree state, repeated identical evidence, or any need for source,
session, integration, destructive, or external authority.

## HITL Conditions

Require a digest-bound human decision for contradictory predecessor owners,
ambiguous acceptance authority, an overlapping branch that cannot be ordered
or fenced, a required destructive operation, unavailable exact refs, or three
phase-level rejections.

## Worker Settlement

No worker is authorized. The current worktree must be clean except for the
accepted plan-bootstrap candidate and must have explicit ownership. Observed
external worktrees and terminals remain under their owners; this phase records
them as external, retained, or unresolved and never releases them. Any current-
phase Task, Dispatch, worker, terminal, or child worktree must be absent or in
a compatible terminal state before transition.

## Validation

Run and bind results to the plan-bootstrap candidate:

```sh
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/check_phase_plan_documents.py docs/plan/agent-operation/six-mode-engineering-operation --pretty
python3 artifacts/loop-architecture/scripts/review_plan_readiness.py docs/plan/agent-operation/six-mode-engineering-operation/six-mode-engineering-operation-roadmap.md --format json
git diff --check
```

Also run the repository's applicable Markdown/link checker and independent
read-only review of the baseline packet. Phase 0 validation proves planning and
evidence consistency, not runtime enforcement.

## Retry And Replan

The fingerprint includes governing digests, predecessor refs, worktree-state
digest, tool versions, and requested evidence set. Retry only after a changed
input, corrected observation method, or transient tool-read failure. A second
same-fingerprint failure closes the attempt family. Three rejected phase
decisions require HITL or a new phase revision; they do not create equivalent
Tasks.

## Blocked External Policy

Record the blocker owner, exact ref/digest, observed state, missing fact, and
wake condition. Reassess only when the wake condition changes. An unchanged PR,
branch owner, remote ref, worktree, or tool capability produces no retry.

## Transition And Successor

The phase owner may transition to `phase-1-contract-and-artifact-responsibility-hardening`
only from an accepted baseline packet, independent review, no-mutation proof,
and compatible resource settlement. The transition record binds predecessor
dispositions, Phase 1 base/owned paths, this phase revision, candidate
commit/tree, validation receipts, and successor readiness. Otherwise transition
to a typed blocked/replan/HITL state and keep Phase 1 planned.

## Rollback

Because this phase is read-only, rollback means superseding an incorrect
observation or decision with a new digest-bound record. Preserve the prior
record and causal link. If the plan-bootstrap candidate itself is invalid,
fork from the selected base and repair only this plan's owned paths; do not
rewrite or clean another worktree.

## Evidence

Durable evidence consists of the accepted plan-bootstrap commit/tree, owner
document digests, sanitized local observation digest, predecessor comparison,
tool-readiness receipt, worktree settlement, independent review, and phase
transition. Mutable copies remain at the canonical state ref.

## Outputs

- `baseline-packet.json` and a human view under the canonical state ref.
- `historical-work-mode-calibration.json` with normalized selection evidence,
  missing-context outcomes, architecture compatibility, and re-execution
  disposition.
- `predecessor-decision.json` naming the Phase 1 base and fences.
- `tool-readiness.json`, `worktree-settlement.json`, and no-mutation evidence.
- Independent review and one digest-bound transition or typed block.
