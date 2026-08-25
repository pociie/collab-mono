# Shared Worktree Coordination Governance Structure

## Purpose

This package uses the Task Root Worktree as the default surface for coordinator,
research, one serialized writer, read-only validation, and integration. A
Delegated Child Worktree is an exception-only isolation record, settles
leaf-to-direct-parent, and never delivers externally.

## Artifact Layout

```text
artifacts/agent-loop/operation/shared-worktree-coordination/
  examples/generation-fenced-write-baton.valid.json
  examples/generation-fenced-write-baton.invalid-stale-generation.json
  examples/private-overlay-preparation.valid.json
  examples/private-overlay-preparation.invalid-stale-base.json
  loop.yaml
  shared-worktree-coordination-governance-structure.md
  schemas/generation-fenced-write-baton.schema.json
  schemas/private-overlay-preparation.schema.json
  schemas/shared-worktree-preflight.schema.json
  schemas/worktree-settlement.schema.json
  scripts/check_generation_fenced_write_baton.py
  scripts/test_check_generation_fenced_write_baton.py
  scripts/check_private_overlay_preparation.py
  scripts/test_check_private_overlay_preparation.py
  schemas/worktree-claim.schema.json
  schemas/worktree-claim-release.schema.json
  scripts/shared_worktree_preflight.py
  scripts/test_shared_worktree_preflight.py
  scripts/worktree_settlement.py
  scripts/test_worktree_settlement.py
  scripts/worktree_claim_registry.py
  scripts/test_worktree_claim_registry.py
  worktree-claim-policy.json
  skill/shared-worktree-coordination-loop-operation/
    SKILL.md
    agents/openai.yaml
    references/coordination-protocol.md
    references/worktree-lifecycle-and-settlement.md
```

## Guaranteed Local References

- [Shared Worktree Coordination Contract](../../../loop-architecture/package/shared-worktree-coordination-contract.md)
- [Shared Worktree Preflight](../../../loop-architecture/hooks/shared-worktree-preflight.md)
- [Worktree Lifecycle Governance](../../../loop-architecture/core/worktree-lifecycle-governance.md)
- [Worktree Lifecycle And Recovery Contract](../../../loop-architecture/package/worktree-lifecycle-recovery-contract.md)
- [Worktree Settlement Hook](../../../loop-architecture/hooks/worktree-settlement.md)
- [Source Control Governance](../../../loop-architecture/core/source-control-governance.md)
- [Runtime Work Session Governance](../../../loop-architecture/core/runtime-work-session-governance.md)
- [Coordination Protocol](skill/shared-worktree-coordination-loop-operation/references/coordination-protocol.md)
- [Generation-Fenced Write Baton Schema](schemas/generation-fenced-write-baton.schema.json)
- [Valid Generation-Baton Example](examples/generation-fenced-write-baton.valid.json)
- [Stale-Generation Example](examples/generation-fenced-write-baton.invalid-stale-generation.json)
- [Private-Overlay Preparation Schema](schemas/private-overlay-preparation.schema.json)
- [Valid Private-Overlay Example](examples/private-overlay-preparation.valid.json)
- [Stale-Base Private-Overlay Example](examples/private-overlay-preparation.invalid-stale-base.json)
- [Preflight Schema](schemas/shared-worktree-preflight.schema.json)
- [Worktree Settlement Schema](schemas/worktree-settlement.schema.json)
- [Atomic Worktree Claim Schema](schemas/worktree-claim.schema.json)
- [Atomic Worktree Claim Release Schema](schemas/worktree-claim-release.schema.json)
- [Atomic Worktree Claim Policy](worktree-claim-policy.json)
- [Worktree Lifecycle And Settlement Protocol](skill/shared-worktree-coordination-loop-operation/references/worktree-lifecycle-and-settlement.md)

## Discovered Evidence

Each run discovers the current Git branch and status, repository and integration
target, worktree inventory, runtime run and dispatch state, active terminals,
workspace-wide path and semantic-domain claims, governing-contract digests,
task DAG, retry fingerprints, validation evidence, and accepted commits. None
of those run-specific values belong in this reusable package.

Settlement additionally discovers actual Git dirty state, workspace-manager
lineage, comments and card state, session/checkpoint freshness, contribution
reachability, task-owned resources, and external-effect outcomes. Provider
metadata remains evidence and does not replace canonical lifecycle facts.
Generated-effect discovery records the producer command and assignment before
execution, then preserves source HEAD, output roots, ignore policy,
reproducibility, settlement state, and receipt across ref changes; ignored
outputs are not assumed absent.

Generation-baton discovery additionally records physical checkout identity,
current generation and holder, exact scope/baseline/preflight/predecessor
digests, one bounded CAS observation, candidate freeze, exact review criteria,
closed validator-eligibility evidence, exact frozen-review and accepted-
integration backlog digests, review/integration capacity, waiter cursor,
wake-event sequence, and path/domain/contract parent-drift evidence. Raw owner
proof, prompt content, transcripts, secrets, runtime handles, terminal
identifiers, and absolute local paths remain outside the tracked packet.

Private-overlay discovery is additive. It binds the exact base commit/tree,
path/blob-or-absence set, canonical read/write/domain/contract/generated-policy/
predecessor/lease digests, opaque locator and SHA-256, private materialization
boundary, absolute expiry, forbidden-effect receipts, A-settlement target
re-observation, immutable review, and GC settlement. Overlay bytes, storage
mapping, prompts, transcripts, secrets, runtime handles, and absolute local
paths remain outside tracked evidence.

## Role Separation

| Role                  | Owns                                                               | Must not own                                              |
| --------------------- | ------------------------------------------------------------------ | --------------------------------------------------------- |
| coordinator           | baseline, dispatch DAG, backpressure, lifecycle consumer           | worker implementation or independent acceptance           |
| bounded source worker | one task root claim (or named exception child) and exact write set | target-branch integration or DAG mutation                 |
| independent reviewer  | contract and commit validation                                     | repair, staging, or commit creation                       |
| integration owner     | accepted commit verification and scoped integration                | accepting unvalidated content or broad dirty-tree cleanup |

## Governance And Guardrails

Governance selects collaboration mode, ownership, retry budget, dependency
gates, and integration authority. Guardrails reject dirty-path overlap,
cross-worktree path or semantic-domain overlap, stale baselines and contracts,
shared writer ambiguity, consumer conflicts, capability-invalid lifecycle
events, and unbounded correction loops.

Preflight is discovery and remains report-only. An allowed writer must then
acquire the atomic repository-local claim at
`refs/collab/worktree-claims/v1`. The claim adapter uses a Git expected-old ref
update and compares all overlapping claims in the same Git common directory;
declared family metadata cannot narrow v1 admission. It reruns a digest-bound
preflight before acquire and a digest-bound settlement before release. Fan-in
minimums are built into the adapter and may only be extended by accepted-target
policy. Integration-owner admission requires the checked-out full ref, HEAD,
physical path, and task-root selector receipt to name the target; release proves
that ref advanced to the settled HEAD. Runtime packets use immutable
assignment-and-HEAD-specific names so a later session cannot silently overwrite
the evidence used by an earlier writer.

The default is one serialized source writer in the task root. Multiple readers
may inspect it; the validator follows the writer checkpoint/release and remains
read-only; accepted integration follows validation. Parallel capacity follows
reader, reviewer, and integration throughput, while children are capped at
three active depth-1 exceptions.

Distinct chat sessions never use the exceptional disjoint-writer mode in one
checkout. A new chat is read-only until the prior writer checkpoints and
releases or transfers claims. A known disjoint writer routes to a child;
unknown ownership fences mutation before routing.

The report-only generation-baton evaluator composes, but does not replace,
preflight v4 and settlement v3. It requires one monotonic generation per
physical checkout, one exact writer, immutable candidate freeze, exact
read-only review binding after writer release, closed validator eligibility,
settled semantic predecessors for writes, backlog/capacity backpressure, and
deduplicated event-driven wake. Every report fixes
`authorityEffect: none` and `acceptedAsEvidence: false`.

The additive private-overlay evaluator is also report-only. An overlay preparer
is not a second physical-checkout writer: it may describe private scratch or a
private Git index/object directory, but any live checkout/index/`HEAD`/ref,
shared object database/cache, or undeclared generated-output effect contains
the attempt. A matching lease/predecessor wake event only requests settlement
and admission recomputation. Promotion remains a separate integration-owner
operation after a newly acquired live-write generation and full revalidation.
This package has no accepted runtime adapter for storage, interception, leases,
event delivery, promotion, or GC.

Disjoint live physical writers are a separate future path-lease capability.
Neither an overlay record nor the current lease observation enables that mode,
and `sharedWriterLimit: 1` remains unchanged.

Paths are canonical repository-relative POSIX identities. The packet never
normalizes aliases into equality: absolute paths, backslashes, `.` or `..`
segments, duplicate separators, trailing separators, and globs fail closed.

## Phase Workflow

### Phase 0 — Freeze And Baseline

Capture repository id, integration target and HEAD, worktree and branch ids,
porcelain status, governing-contract digests, active run consumer, dispatch
inventory, workspace-wide claims, terminal states, task dependencies, and
unresolved terminal events. Assign every existing dirty path and semantic
conflict domain to an owner or mark it unresolved.

Run Worktree Settlement to compare actual Git state with worktree comments,
session/checkpoint state, contribution state, external effects, and active
writers. Record improvement fingerprints for any mismatch.

Exit only when the baseline is immutable and no new writer can enter the shared
checkout during classification.

### Phase 1 — Classify And Isolate

Classify each lane as read-only, coordinator single-writer, or isolated child.
Create child assignments for all source writers affected by mandatory isolation
triggers. Define exact path claims, validation, reviewer, commit policy, retry
budget, and stop conditions.

After an allowed preflight, acquire the repository-shared claim before any
source mutation. If the ref compare-and-swap loses, reread and reclassify; do
not retry the write or fall back to a directory-local lock.

Allow the current checkout only when it has one writer, same-slice dirty
ownership, a fresh checkpoint, and settled lifecycle/effects. Record both the
workspace parent and actual Git base for every child.

Exit only when physical write sets, semantic conflict domains, governing
contracts, and integration ordering are explicit.

For generation-aware work, the same exit also requires a closed baton packet
whose baseline and preflight digests match this classification. A schema-valid
packet is still report-only and does not acquire the baton.

Report-only private preparation may precede a live writer only when the closed
overlay packet proves exact bindings, private materialization, unchanged live
surfaces, and current lifecycle evidence. It neither consumes nor creates a
generation. After writer A settles, the overlay must re-observe the current
target and select exactly one of `no_op`, `fast_forward`, `stale`,
`three_way_rebase`, or `conflict` before any promotion request.

### Phase 2 — Implement In Child Worktrees

Dispatch bounded workers through the canonical run. Each worker implements and
validates one slice, commits only claimed paths, and publishes one structured
handoff. The coordinator does not repeatedly rescan the parent dirty tree while
the worker is running.

Every physical write presents the current generation and exact scope. The
writer freezes commit/tree/scope/generation and validation receipts before
release or transfer. A correction never amends that frozen subject; it creates
a new assignment revision and generation.

Workers exclude fan-in-only indexes and generated registries from their write
sets and return an index intent in the handoff. They hand off the bounded commit,
not a copied mutable checkout.

Exit on a bounded commit, a normalized rejection fingerprint, or a terminal
blocked/escalated result.

### Phase 3 — Independently Validate And Integrate

A read-only reviewer evaluates the child commit, governing-contract digests,
and all declared rejection reasons. If accepted, the integration owner verifies
exact paths, semantic domains, target drift, and predecessors, integrates the
commit, applies accepted fan-in index intents, and runs widened validation. The
settled worker claim is released before integration; the target worktree must
win its own integration-owner claim before mutation. A correction may repeat
only within the fingerprint retry budget.
Governing-contract drift fences the contribution and does not consume that
budget.

The review packet also binds the exact freeze digest, criteria revision/digest,
generation, scope, validation receipts, and one digest-closed validator-
eligibility record. Review is denied until every physical writer is released.
Parent settlement and exact target revalidation are required before rebase or
integration, but a known active parent with disjoint drift does not block
isolated candidate preparation. Non-empty parent drift path/domain/contract
evidence is drift even without scalar target movement, and overlap is recomputed
from canonical evidence.

Exit only on accepted scoped integration or a settled blocked/escalated result.

### Phase 4 — Continue The Product Loop

The next product phase becomes ready only from the Phase 3 acceptance and
integration records. Worker completion alone cannot unblock it. Release settled
workers and claims, retire completed children through the runtime, checkpoint
history, and dispatch the next bounded slice.

## Handoff Contract

Every source-worker handoff contains baseline and result commit ids, child
worktree and branch ids, exact changed paths, validation commands and results,
semantic conflict domains, governing-contract digests, contract decisions,
remaining risks, and the normalized failure fingerprint when rejected. A
fenced contribution also names the fence source, stale and replacement contract
refs, and integration predecessor. It contains conclusions and evidence, not
private reasoning.

## Governance Fitness

- Framework layer: common loop, source-control, runtime-session, and delivery
  governance.
- Context layer: this package's collaboration-mode and phase workflow.
- Run layer: current worktree ids, claims, dispatches, commits, and evidence.
- Initial control strength: report-only preflight and strict human-readable
  ownership rules.
- Generation-baton strength: closed schema and deterministic report-only
  evaluator; no atomic registry, mutation interception, or runtime activation.
- Private-overlay strength: closed additive schema and deterministic report-only
  evaluator; no storage adapter, path-lease enforcement, mutation interception,
  live generation acquisition, promotion, deletion, or runtime activation.
- Promotion: fixture-complete checker, two successful isolated runs, and an
  explicit hard-gate decision.
- Waivers: named owner, bounded duration, exact paths, reason, and compensating
  validation; never an implicit shared-write exception.

## Update Rules

Update common contracts for provider-neutral invariants. Update this package for
shared-worktree routing behavior. Keep runtime ids, incident status, and active
branch plans in session or plan evidence. Do not copy mutable source trees
between workers as a handoff mechanism.

The unaccepted `d2bb4967` claim-registry candidate is provenance only. This
package reuses atomic-CAS and exact-path concepts, while superseding registry-as-
sufficient-proof and repeated CAS polling with monotonic generation,
freeze/review binding, and event-driven waiting. Its ref, policy, schemas, and
mutation script are not imported.

The generation-baton correction candidate
`68b5331e1326222f49431f671da642f9b93feb21` / tree
`624912afbe3ca1cc53b43b0b065ec57edc5b48cd` passed its exact independent
validation and is the preserved v1 report-only baseline. Its five schema,
checker, test, and fixture files remain byte-identical in the private-overlay
slice. The earlier rejected candidate and correction provenance also remain
immutable; no candidate is rewritten by this additive contract.

## Reporting Expectations

Report collaboration mode, baseline identity, active and queued writer counts,
write-set collisions, lifecycle divergence, retry fingerprints, child commits,
review decisions, integration commits, validation, and residual risk.

Run the report-only checker before dispatch:

```sh
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/shared_worktree_preflight.py \
  --repo-root . --input <assignment-head-preflight.json> --format markdown
```

After an allowed decision, acquire and inspect the atomic claim:

```sh
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/worktree_claim_registry.py \
  acquire --repo-root . --input <assignment-head-claim.json>
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/worktree_claim_registry.py \
  list --repo-root .
```

Run settlement before current-checkout reuse, interruption recovery,
ref change, abandonment, integration, or retirement. Current inputs are
preflight v4 and settlement v3; older supported inputs remain diagnostic but
cannot prove generated-output provenance:

```sh
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/worktree_settlement.py \
  --repo-root . --input <assignment-head-settlement.json> --format markdown
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/worktree_claim_registry.py \
  release --repo-root . --input <assignment-head-claim-release.json>
```

Evaluate a closed generation-aware packet separately:

```sh
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/check_generation_fenced_write_baton.py \
  --input <generation-baton-input.json> --format markdown
```

The evaluator observes candidate decisions only. It never mutates Git, stores a
claim, wakes a runtime writer, accepts review evidence, or performs integration.

Evaluate private-overlay preparation separately:

```sh
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/check_private_overlay_preparation.py \
  --repo-root . --input <private-overlay-input.json> --format markdown
```

This evaluator creates no storage, lease, Git object, baton, promotion,
deletion, acceptance, or runtime activation. Its output remains decision
support with `authorityEffect: none`.
