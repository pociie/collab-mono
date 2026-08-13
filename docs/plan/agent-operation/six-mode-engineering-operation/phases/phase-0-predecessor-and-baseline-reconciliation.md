# Phase 0: Predecessor And Baseline Reconciliation

- Phase ID: `phase-0-predecessor-and-baseline-reconciliation`
- Plan status: `selected`
- Plan ref: `docs/plan/agent-operation/six-mode-engineering-operation/six-mode-engineering-operation-roadmap.md`
- Phase revision: `4`
- Owner: `instruction-execution-admission-bootstrap-owner`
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
- The source plan bundle is verified against the seven relative paths and raw
  file SHA-256 values bound in the sanitized Phase 0 reference. The recorded
  aggregate `7abba967861612f452846cb11886d05a8a6bd2b57f01e5e12d006c78a9d65a85`
  is reproduced by the exact source-worktree-root command recorded in that
  reference. The second digest intentionally binds repository-root-relative
  path strings.
- A path-normalized successor manifest rejects a missing, extra, or duplicate
  path, sorts the seven plan-root-relative POSIX paths by unsigned UTF-8 byte
  order, and emits one UTF-8 record per file as
  `<lowercase-raw-sha256><two ASCII spaces><relative-path><LF>`, with no `./`
  prefix. SHA-256 over the complete manifest bytes is
  `c1895858ac89b9c82c46840957d8d062f775ec83442a65fdf6351691774eb518`.
  The target-local revision passes its own plan checks rather than reusing the
  source manifest value.
- The target-local bootstrap may materialize the selected plan and sanitized
  Phase 0 reference in one atomic local commit. That commit becomes the
  immutable candidate for independent review and transition; creating it does
  not itself accept or advance Phase 0.
- The symbolic dedicated Task Root/single-writer binding resolves through
  `local-execution-envelope:runtime-only`, and the work branch plus selected
  base `2b7c20cc` / tree `53059dd8` are verified.
- Current repository instructions and architecture owner documents are bound by
  digest.
- Mutation intent is `docs_only_bootstrap`; no reusable contract, product,
  runtime, provider, or external mutation capability is requested.

## Inputs And Evidence

- `AGENTS.md`, `docs/operations/agent-workflow.md`, and the three selected
  architecture operating documents.
- `artifacts/loop-architecture/core/pre-route-workflow-resolution.md` and the
  selected-base six-mode governance/catalog/knowledge/reference surfaces.
- Exact local and remote Git refs, branch/worktree topology, Orca status and
  worktree/Run metadata, installed Orca/Codex/Git help, and report-only checker
  output.
- Draft PR #88 candidate `2b7c20cc` as the mandatory ancestry/base invariant,
  plus timestamped historical PR #89 snapshots captured in the sanitized
  Phase 0 reference. Exact PR #89 heads and changed-path counts are evidence
  history only.
- The coordinator Phase 0 decision recorded in
  `../phase-0-predecessor-and-scope-decision.md`.
- Purpose-minimal Codex `session_meta` aggregates only; transcript bodies and
  model reasoning are excluded.
- A bounded, sanitized sample of prior Git, Orca, Codex, branch, worktree, and
  completion-smoke work shapes sufficient to test all observable mode
  predicates without retaining mutable handles or private content.

Mutable snapshots, digests, observations, and decisions belong under the
canonical state ref. Immediately before validation, transition, or admission,
that runtime-only evidence must include PR #89's current head and base, a digest
of its current changed-path set, its recomputed PR #88 intersection, and its
recomputed overlap with Phase 1 owned paths.

## Owned Scope

- `.collab/memory/six-mode-engineering-operation/phase-0/**`.
- Target-local adoption/revision of this plan directory and the immutable
  `phase-0-predecessor-and-scope-decision.md` reference for the bootstrap
  commit only.
- Read-only inspection of repository, Git, Orca, Codex, knowledge, reference,
  plans, and report-only checks.
- The semantic conflict domain is the predecessor/base/readiness decision, not
  any source or shared index.

## Non-Scope

- Editing mode governance, catalogs, scripts, knowledge, project reference,
  agent workflow, product source, or historical plans outside this selected
  plan directory.
- Concurrent worker dispatch, session-control mutation beyond required
  Dispatch lifecycle, checkpoint restoration, branch integration, commit
  publication, push, pull-request changes, or enforcement.
- Reading Codex transcript bodies or retaining mutable runtime handles in
  durable docs.
- Treating branch names, Task totals, terminal counts, or commit messages as
  acceptance evidence.

## Allowed Task Kinds

- One target-local `plan_bootstrap_and_baseline_observation` attempt, resolved
  through `local-execution-envelope:runtime-only`, while the phase is selected.
- One bounded target-local `plan_correction` after a rejected independent
  review and only with a changed plan revision/fingerprint.
- One `independent_read_only_validator` after each candidate writer settles.
- One `predecessor_reconciliation` decision after all required observations are
  captured.
- One `transition_only` task after completion, validation, and settlement.
- No concurrent writer/validator Dispatch, delegated source writer, child
  worktree, implementation, retry wave, independent session-control,
  integration, or external-effect task is allowed.

## Execution Contract

Use Orca `orchestration` containing a checkpointed `loop` and one serialized
`pipeline`: target-local writer -> independent read-only validator ->
transition-only owner. The validator depends on the settled writer candidate,
and the transition-only task depends on accepted validation. A rejected review
may return to one bounded correction writer under the retry/replan rules, then
to a fresh independent validator. At most one target-local writer or validator
Dispatch is active at a time; no fan-out or concurrent contribution is
activated.

Each attempt carries this phase ID/revision, objective revision, target
commit/tree, and a fingerprint derived from governing digests, predecessor
refs, worktree topology digest, and installed tool versions. Each Task,
Dispatch, terminal, and release disposition is recorded explicitly. A rejected
`worker_done` capability requires a degraded settlement with coordinator
override plus independent evidence; it is never ordinary acceptance and the
worker does not retry an equivalent lifecycle send. Any unexpected resource
blocks transition until settled by its owner.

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
- binds a fresh runtime-only PR #89 head/base/change-set digest and proves its
  relationship, two fenced indexes, and zero Phase 1 owned-path overlap;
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
PR #89 base/relationship/fence/owned-scope-overlap/authority drift,
private-content exposure, tool identity mismatch, unexpected mutation, unknown
worker/worktree state, repeated identical evidence, or any need for source,
session, integration, destructive, or external authority. PR #89 head-only or
changed-path count drift is not a stop when fresh runtime evidence proves the
stable boundary remains unchanged.

## HITL Conditions

Require a digest-bound human decision for contradictory predecessor owners,
ambiguous acceptance authority, an overlapping branch that cannot be ordered
or fenced, a required destructive operation, unavailable exact refs, or three
phase-level rejections.

## Worker Settlement

Exactly one target-local bootstrap worker is authorized through
`local-execution-envelope:runtime-only`. It may write only the selected plan,
the sanitized Phase 0 reference, and ignored canonical evidence, then publish
`worker_done` exactly once. That lifecycle event settles the Dispatch but does
not accept or advance the phase. After it settles, one separate target-local
read-only validator Dispatch is required. Only after validator acceptance and
settlement may one transition-only owner act. A rejected writer candidate may
route to one serialized correction writer under the phase limits; no child
worktree or concurrent writer/validator Dispatch is authorized.

If Orca rejects a final lifecycle send, the worker stops without retry. The
coordinator may record a degraded settlement only by explicit override bound to
the rejection plus independent candidate evidence. That record preserves the
capability failure and never normalizes the Dispatch as ordinarily accepted.

The current worktree must otherwise remain clean and explicitly owned.
Observed external worktrees and terminals remain under their owners; this
phase records them as external, retained, or unresolved and never releases
them. Any current-phase resource other than the bootstrap Dispatch must be
absent or compatible before transition.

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

The fingerprint includes governing digests, the PR #88 invariant, the stable
PR #89 boundary, worktree-state digest, tool versions, and requested evidence
set. A fresh PR #89 head/base/change-set digest and overlap computation are
runtime inputs, not tracked plan state. Head-only or changed-path count drift
with an unchanged stable boundary invalidates only the affected evidence and
checks; base, relationship, fence, owned-scope overlap, or authority drift
requires replan. Retry only after a changed input, corrected observation
method, or transient tool-read failure. A second same-fingerprint failure
closes the attempt family. Three rejected phase decisions require HITL or a new
phase revision; they do not create equivalent Tasks.

## Blocked External Policy

Record the blocker owner, exact ref/digest, observed state, missing fact, and
wake condition. Reassess only when the wake condition changes. An unchanged PR,
branch owner, remote ref, worktree, or tool capability produces no retry.

## Transition And Successor

The phase owner may transition to `phase-1-contract-and-artifact-responsibility-hardening`
only from an accepted baseline packet, independent review, no-mutation proof,
and compatible ordinary or explicitly degraded resource settlement. The
transition record binds predecessor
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
transition. The revision-bound sanitized provider/ref decision is retained in
`../phase-0-predecessor-and-scope-decision.md`; fresh provider values, their
change-set digest and overlaps, mutable copies, and exact local runtime handles
remain at the canonical state ref.

## Outputs

- `baseline-packet.json` and a human view under the canonical state ref.
- `historical-work-mode-calibration.json` with normalized selection evidence,
  missing-context outcomes, architecture compatibility, and re-execution
  disposition.
- `predecessor-decision.json` naming the Phase 1 base and fences.
- `tool-readiness.json`, `worktree-settlement.json`, and no-mutation evidence.
- One target-local plan-bootstrap commit containing this selected plan and the
  sanitized Phase 0 predecessor/scope reference only.
- Independent review and one digest-bound transition or typed block.
