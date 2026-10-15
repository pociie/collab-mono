# Shared Worktree Coordination Contract

## Purpose

This contract prevents parallel workers from turning one dirty checkout into an
implicit shared mutable database. It defines when a worktree may be shared,
when a source-writing assignment must move to an isolated child worktree, and
how a validated contribution returns to the integration branch.

The contract complements [Source Control Governance](source-control-governance.md),
[Runtime Work Session Governance](../session-handoff-resume/runtime-work-session-governance.md),
and [Slice Delivery Observability Governance](../session-slice-delivery/slice-delivery-observability-governance.md).
It does not grant source, orchestration, commit, merge, or completion authority.

## Operating Invariant

One Task Root Worktree may host multiple physical path-scoped writers when an
atomic claim registry proves that their write paths, read/write dependencies,
semantic conflict domains, mutable resources, generated-output groups, and
tool effects are disjoint. Shared Git index, HEAD/ref, dependency-graph,
migration, root-formatter, code-generation fan-in, and integration operations
remain serialized. Readers may run concurrently, private candidate writers
remain available when direct checkout mutation is unsuitable, the validator
remains read-only, and one integration owner performs final fan-in after
acceptance. Delegated children are exception-only and never follow merely from
a writer count, role, model, review, research, ordinary commit, or cross-module
scope.

Every physical-checkout write is also bound to one scope-local monotonic baton
generation, assignment revision, exact scope digest, baseline commit/tree,
preflight digest, and semantic-predecessor-set digest. The additive
generation-baton checker is
report-only: it can reject or describe a candidate decision, but it cannot
acquire a claim, intercept a write, persist a generation, accept a review, or
integrate source.

Record each exception child with task-root/direct-parent ids, depth, closed
reason, parent checkpoint ref/HEAD/digest, selected base ref/full commit,
actual child HEAD, exact path/domain claims, predecessor, validator, and
integration owner. Children settle leaf-to-direct-parent; only the root may
horizontally fan in or deliver under an explicit Git delivery contract.

Access to a worktree is not ownership. A worker completion event is not
acceptance. Passing tests are not sufficient when a declared contract gap
remains.

Worktree isolation prevents uncommitted filesystem contamination. It does not
prevent two branches from changing the same schema, public contract, generated
resource, migration order, or integration target.

Use the
[Worktree Lifecycle And Recovery Contract](./worktree-lifecycle-recovery-contract.md)
to decide whether an observed checkout remains eligible for its current writer
and to settle interruption, abandonment, or retirement. Different chat
sessions may observe one logical worktree. A new chat remains read-only until
the request coordinator admits `shared_disjoint_writers` through an enforced
scope claim, or gives it a private candidate or enforced broker view through
`shared_candidate_writers`. Chat intent, prompt text, lease metadata and
post-hoc filesystem observation are insufficient.

## Collaboration Modes

| Mode                       |               Writers | Required conditions                                                                                          | Intended use                         |
| -------------------------- | --------------------: | ------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| `isolated_child_required`  |         one per child | different accepted base, isolatable collision, broad/destructive tooling, recovery, or availability boundary | containment and base separation      |
| `shared_read_only`         |                  zero | immutable baseline identity and no source mutation                                                           | investigation and independent review |
| `shared_single_writer`     |                   one | explicit integration owner, exact staged paths, no unrelated mutation during the slice                       | small coordinator-owned repair       |
| `shared_disjoint_writers`  | capacity-bound scopes | current baseline and claims, no conflict edge, path-scoped effects, serialized shared resources              | ordinary same-checkout parallel work |
| `shared_candidate_writers` |        capacity-bound | current selected base, private overlay or enforced broker, read/write conflict graph, one integration owner  | bounded logical-worktree candidates  |
| `scoped_integration`       |                   one | accepted commit, exact target paths, current target drift and dirty-overlap checks                           | commit-preserving target integration |

`shared_disjoint_writers` is denied when path ownership is expressed only as a
broad directory or glob that can intersect another assignment.

`shared_candidate_writers` is denied for `direct_shared_checkout`; direct
mutation instead uses `shared_disjoint_writers`. Each writer
needs a current selected intent/base, monotonic sequence, loop-free propagation
path, private candidate or enforced broker capability, declared read/write
paths and domains, contained generated effects and no unresolved conflict edge.
Candidate writers cannot stage, change refs or promote the running checkout.

`scoped_integration` additionally requires one locally resolvable, non-merge
commit whose parent is the expected integration-target HEAD and whose changed
paths exactly equal the declared write paths. A missing commit, stale parent,
or under-declared path set is denied before Git is mutated. Dirty-path capture
must retain both source and destination for Git rename and copy records.

## Mandatory Isolation Triggers

Select `isolated_child_required` when any of these conditions is true:

- the current checkout contains unattributed dirty paths that may overlap the
  proposed read/write or shared-resource scope;
- claim enforcement cannot isolate the writer's declared scope from the
  physical checkout;
- another active writer can modify the same path, generated output, registry,
  boundary map, package manifest, schema, public contract, or shared plan;
- the operation requires a different accepted Git base or an independently
  movable contribution identity;
- broad or destructive tooling cannot be reduced to an exclusive shared-
  resource lease;
- the assignment needs a stable base that shared-effect serialization cannot
  preserve in the current checkout;
- ownership, coordinator identity, lifecycle consumer, or integration authority
  is unresolved.

Dirty task roots may host new scoped writers only when every dirty path is
attributed and the proposed read/write/resource scope is disjoint. Use
`scoped_integration` only after independent acceptance and after acquiring its
exclusive integration lease. Unrelated dirty paths may remain, but any overlap
with the accepted commit denies integration.

Before selecting a mode, run Worktree Settlement against the observed HEAD,
raw dirty-manifest digest, dirty ownership, session/lifecycle state, external
effects, and active writer inventory. A known additional writer uses
`shared_disjoint_writers` when every conflict axis and shared tool effect is
admitted; otherwise it serializes, uses a private candidate, or routes to an
isolated child. Disjoint write paths are insufficient when read sets overlap. An unknown or
untracked writer stops mutation for ownership resolution; isolation must not
hide the unresolved claim.

## Required Dispatch Record

Before a worker starts, persist:

- run, task, assignment, dispatch, coordinator, and integration-owner ids;
- originator, intent id/sequence, selected revision, propagation path and replay
  cursor;
- parent and child worktree identity, branch, baseline commit, and dirty-state
  digest;
- candidate mode/base/delta digest, exact write paths, read paths, read/write
  semantic domains, excluded paths, and generated-output policy;
- for each filesystem-producing command, its source HEAD, generated output
  roots, ignore/tracking rule, reproducibility, settlement policy, and evidence
  refs, including outputs that `git status` will hide;
- expected output, acceptance criteria, validation commands, and commit policy;
- dependency edges, reviewer identity, retry budget, timeout, and stop
  conditions;
- the command capability boundary for coordinator-only and worker-only
  lifecycle operations.

The dispatch is invalid if any required value is unknown or if an active claim
intersects the proposed write set. Runtime inputs are immutable,
assignment-scoped records whose names include the assignment and baseline HEAD;
a generic shared `preflight-input.json` or settlement filename is not a writer
coordination mechanism.

Before changing refs, the producing assignment settles its generated effects
and records the receipt. Reproducible ignored output is removed, non-reproducible
output is checkpointed, and generated source is committed only when explicitly
selected. Ref changes must not transfer anonymous generated files into a branch
whose ignore rules differ.

## Generation-Fenced Physical Write Baton

The generation-baton v1 packet is a closed, content-free observation contract
inside this existing owner package. It composes the current preflight and
settlement evidence rather than replacing their schemas or creating a second
coordination ledger.

The current baton binds:

```text
(physicalCheckoutIdentity, generation, assignmentRevision, scopeDigest,
 baselineCommit, baselineTree, preflightDigest, predecessorSetDigest)
```

Acquisition observes one bounded compare-and-swap receipt. It requires the
exact current generation and requests exactly `current + 1`. When multiple
contenders share that observation, exactly one winner may be reported and each
loser becomes a deduplicated event waiter. The checker does not perform the CAS;
an accepted runtime adapter must later prove atomic persistence and mutation
interception. Continued contention must not spin or repeat a terminal poll.

A held writer presents the same generation and exact scope for every write.
Missing, stale, future, widened, or mismatched evidence fails before a write
candidate is reported. Unknown writer inventory, unknown dirty ownership, a
duplicate scope owner, changed semantic predecessors, stale preflight, or
overlapping parent/contract drift fails closed. Other active writers with
distinct preflight-bound scope digests do not invalidate this scope-local
baton.

Every path in scope, candidate, or parent-drift evidence is a canonical,
repository-relative POSIX path. The evaluator rejects absolute paths,
backslashes, `.` or `..` segments, duplicate separators, trailing separators,
and globs instead of normalizing aliases into equality. Runtime providers must
resolve filesystem aliases before producing the closed packet; an unresolved
alias is unknown ownership, not disjointness.

Before release or transfer, the writer freezes one immutable candidate binding
commit, tree, parent commit, changed paths, semantic domains, governing
contracts, generation, assignment revision, preflight, predecessors, and
validation receipts. Post-freeze mutation under the same generation is denied;
correction requires a new assignment revision, generation, candidate, and
review subject.

The independent review is read-only and is denied while the reviewed subject's
writer or scope remains active. Other conflict-free scoped writers may continue
because review binds an immutable subject. It binds the freeze digest, exact commit/tree/scope/generation,
criteria revision/digest, validation receipts, and one closed validator-
eligibility record. Eligibility binds the reviewer, candidate-author assignment,
freeze, criteria, policy, capability, independence, correlation, and read-only
mode evidence digests; the review's booleans are consistency facts, never
sufficient eligibility proof. Its author cannot create or repair the candidate.
A checker result that the review matches has `authorityEffect: none` and
`acceptedAsEvidence: false`; the separate validation and integration owners
retain their decisions.

A frozen candidate waiting for review and a same-checkout accepted candidate
waiting for integration block reacquisition of their own scope. Unrelated
candidate backlog blocks only when declared review or integration capacity is
exhausted. Their exact freeze digests are explicit backlog evidence. A blocked
assignment records one waiter keyed by assignment revision, named wake
condition, evidence cursor, and registered generation. An unsettled semantic
predecessor therefore fences acquire/write while still allowing one deduplicated
`semantic_predecessor_settled` waiter. Only these events may request admission
recomputation:

- `baton_generation_advanced`;
- `semantic_predecessor_settled`;
- `owner_resolution_recorded`;
- `review_capacity_available`;
- `integration_capacity_available`;
- `parent_coordinator_settled`;
- `target_or_contract_revalidated`.

Duplicate, stale, out-of-order, unrelated, wrong-assignment, or wrong-cursor
events leave the waiter closed. A matching event means only “rerun settlement
and admission”; it never grants a baton, authorizes a write, accepts a review,
or permits integration.

Active-parent settlement is an integration or rebase predecessor, not a
blanket blocker to candidate preparation in an already admitted isolated child.
Preparation may continue only when the current parent owner is known and the
observed drift is disjoint from every claimed path, semantic domain, and
governing contract. Any non-empty parent drift path, semantic-domain, or
contract-id evidence is drift even when target commit/tree/dirty scalars are
unchanged. Overlap is recomputed from canonical evidence, and a conflicting
declared overlap flag fails closed. Parent mutation, parent Run consumption,
rebase, review intended to survive integration, and integration remain fenced
until the parent settles and the exact target commit/tree/dirty digest and
contracts are revalidated.

### Correction provenance

A rejected candidate remains preserved in its immutable work-item record and
has no acceptance effect. A correction assignment must bind its own revision,
Git objects, generation, immutable candidate, validator eligibility, and review
subject; none are defaults of this reusable coordination contract.

### Compatibility and claim-registry provenance

Request coordination v1, preflight v5, settlement v4, and claim-registry v1
records remain readable. A record without complete generation, immutable
freeze, exact-review, and event-wake evidence is `legacy_unfenced`; it supports
read-only investigation or explicit owner reconciliation only.

The unaccepted `d2bb4967` candidate is predecessor evidence, not an imported
package revision. This slice reuses its observation that claim acquisition
needs atomic CAS evidence and exact path/fan-in treatment. It does not import
the candidate's ref-resident registry, policy file, claim/release schemas, or
mutation script. Generation continuity, immutable freeze/review binding, one
bounded CAS observation followed by event waiting, parent-drift separation,
privacy closure, and explicit non-authority supersede the candidate's claim as
sufficient writer proof. Tree equality with another history is not acceptance.

The closed schema is
[`generation-fenced-write-baton.schema.json`](./schemas/generation-fenced-write-baton.schema.json),
and the deterministic report-only evaluator is
[`check_generation_fenced_write_baton.py`](./scripts/check_generation_fenced_write_baton.py).

## Additive Private-Overlay Preparation

The closed
[`private-overlay-preparation/v1`](./schemas/private-overlay-preparation.schema.json)
packet is an additive, report-only preparation contract. It does not alter or
migrate generation-baton v1, preflight v5, settlement v4, or request-
coordination v1 evidence. A serialized generation-baton v1 record remains
readable for its existing purpose, but it is `overlay_unproven` whenever a
private overlay is required and the complete overlay packet is absent.

An overlay preparer is not a second physical-checkout writer. Its immutable
subject binds the objective and assignment revisions, base commit/tree, every
canonical repository-relative path and base blob/mode or explicit absence,
desired state, exact read/write sets, semantic domains, governing-contract
path/blob/content SHA-256 values, generated-output policies, predecessors, path
leases, and their canonical sorted digests. It also binds a content-free opaque
locator, observed lowercase SHA-256, materialization boundary, absolute expiry,
invalidation evidence, forbidden-effect receipts, and settlement/GC policy.
The locator and digest reveal neither overlay bytes nor the runtime-private
locator-to-storage mapping and grant no authority.

Preparation may describe only assignment-private `private_scratch_tree` or
`private_git_index` materialization. A private Git index requires its writable
object directory to be private and may use the shared repository object
database only as a read-only alternate. The preparer must not address or mutate
the live checkout, live index, `HEAD`, refs, shared Git objects, shared build or
package/editor caches, or undeclared generated outputs. Unknown or changed
effects produce containment; the deterministic
[`check_private_overlay_preparation.py`](./scripts/check_private_overlay_preparation.py)
never creates storage, writes Git, obtains a baton, promotes, deletes, or
activates runtime behavior.

Every overlay has a bounded lifetime and is invalidated by objective or
assignment replacement, base/criteria/contract/predecessor/lease drift,
locator loss, expiry, or unknown effects. A waiter is unique to the exact
assignment, lease/predecessor subject, condition, generation, and evidence
cursor. Duplicate, stale, out-of-order, or unrelated events leave it waiting;
a matching event requests settlement and admission recomputation only.

After live writer A settles and releases, overlay B re-observes A's generation,
disposition and release receipt; the exact target commit/tree/dirty digest and
owner inventories; every bound target path/blob or absence; current contract,
predecessor and lease state; capacity; and forbidden-effect evidence. The
report selects exactly one disposition in this precedence:

1. `no_op` when all desired post-images already match and no semantic,
   contract, generated-effect, rename, textual, or intended-behavior conflict
   remains;
2. `fast_forward` when the target is the base or all intervening path/read/
   domain/contract/generated/predecessor evidence is disjoint;
3. `stale` when required objects, ancestry, ownership, criteria, or lifecycle
   evidence is missing or invalid;
4. `three_way_rebase` only for one complete, deterministic, conflict-free
   private result; or
5. `conflict` for textual, rename/delete, read/write, semantic, contract,
   generated-effect, or intended-behavior collision.

A textual merge cannot compensate for semantic or governing-contract conflict.
The conflict report preserves opaque subject refs and digests and routes the
decision to semantic and integration owners. At most one correction may create
a new immutable assignment/overlay/review subject after an independently
changed failure fingerprint. A repeated fingerprint, changed criteria, or a
second rejection stops for replan.

Promotion is never performed by private preparation. It first requires an
unexpired frozen overlay, independent read-only review by someone other than
the preparer or integration owner, A-settlement re-observation, and available
review/integration capacity. A separately authorized owner reruns settlement
and preflight, acquires exactly the next live-write generation, and revalidates
all target/binding/effect evidence before mutation. Drift stops or contains the
generation. Any resulting live candidate is a new immutable generation-baton
subject and requires a new review; the overlay review is not copied forward.

GC is a separate adapter effect after terminal disposition and requires closed
review/promotion/recovery/legal-retention predecessors, settled leases and
predecessors, known locator ownership, current policy, and unchanged live
surfaces. Unknown private storage disposition remains `gc_unknown`; it never
authorizes a broad scan or deletion. The repository currently supplies no
accepted storage, interception, lease, event, promotion, recovery, or GC
adapter. Disjoint live writers are admitted by the sibling atomic scope-claim
path; this overlay contract neither grants nor replaces that admission.

## Cross-Worktree Conflict Domains

Ownership is evaluated at two levels:

- physical ownership binds exact paths to one writer in one worktree;
- integration ownership binds semantic conflict domains to one ordered lane for
  a repository and integration target.

Every source-writing assignment records a repository id, integration family id,
integration target ref and expected HEAD, exact write paths, semantic conflict
domains, governing contract ids and digests, and any required integration
predecessors. Active assignments with a different worktree id are still
compared. Claim registry v1 fail-closes by comparing every exact path and
semantic domain in the same Git common directory; a declared integration family
is planning metadata and cannot narrow admission. A future partition requires
an authoritative family policy and separate promotion evidence.

An exact-path collision in one worktree is a shared-write overlap. An
exact-path collision across worktrees is a cross-worktree overlap. A semantic
domain collision is an integration conflict even when paths are disjoint.
Without an explicit predecessor and settled handoff, all three conditions stop
the later writer or fence its successor gates.

Examples of semantic conflict domains include a database schema, migration
sequence, public API, package manifest, boundary map, generated registry,
shared plan, and validation fixture family.

## Atomic Claim Admission

Report-only preflight discovers conflicts but cannot close the race between its
snapshot and the first write. A source writer therefore acquires an atomic
claim after an allowed preflight and before mutation:

- the registry is one canonical JSON blob addressed by the repository-local
  `refs/collab/worktree-claims/v1` ref in the shared Git common directory;
- acquisition hashes a proposed registry and updates the ref with
  `git update-ref <ref> <new> <expected-old>`, rereading and retrying when the
  compare-and-swap fails;
- the acquisition packet references an immutable preflight input by path and
  SHA-256; the adapter reruns preflight against current Git, requires an allowed
  role-specific decision, resolves the target ref, and derives baseline, paths,
  domains, worktree identity, and common-directory identity rather than trusting
  duplicate caller fields;
- an integration-owner claim additionally requires the current full symbolic
  ref and HEAD to equal the verified target, and binds the task-root selector
  receipt to the physical checkout path;
- claims are compared across all linked worktrees in the same Git common
  directory, even when declared families or immediate target refs differ;
- the registry stores only a digest of the assignment owner token; the raw
  token remains in ignored runtime state;
- release requires the matching owner token plus an in-worktree settlement
  input and SHA-256. The adapter reruns settlement, verifies assignment,
  worktree identity, exact scope, current candidate, accepted/integrated state,
  and the role-specific decision. Integration-owner release also proves the
  stored target ref now equals the settled current HEAD; a clean directory or
  idle terminal never releases it.

Integration indexes and generated registries that aggregate multiple child
contributions are `fan-in-only` paths. A worker must not claim or edit them. It
returns a bounded index intent with its commit, and the integration owner
applies the aggregate change after accepted contributions are ordered. The
accepted-target policy file extends a non-removable built-in minimum; callers
cannot provide a replacement policy.

Conflict decisions derive a typed, revision-bound graph under the
[Work Coordination Graph Contract](../issue-worktree-orchestration/work-coordination-graph-contract.md).
Retain shared resource/domain causes as hyperedges and use the pairwise graph
only for connected-component and advisory wave analysis. A connected component
identifies the full coordination/replan group; it does not authorize rollback
or source mutation. Coloring, matching and critical-path output never replace
this contract's exact ownership, target, candidate and integration checks.

## Contribution State And Contract Drift

Use these contribution states independently from worker lifecycle state:

```text
working
  -> committed_unreviewed
  -> fenced_contract_drift
  -> rebased_or_reworked
  -> review_accepted
  -> integration_ready
  -> integrated
```

`superseded` and `orphaned_contribution` are terminal evidence states, not
successful integration. A preserved commit remains immutable evidence even
when its worker is released or its original acceptance contract is stale.

When the target HEAD or a governing contract digest changes after the recorded
baseline:

1. preserve the bounded commit and its exact parent;
2. fence reviewer, integration, and next-phase successors;
3. record the change source, affected conflict domains, and new contract ref;
4. resolve integration ordering with the owner of the competing lane;
5. create or refresh an isolated child from the accepted target;
6. apply or rework the preserved contribution and independently revalidate it.

Contract drift is not a failed correction and does not consume the retry budget
of the prior failure fingerprint. A materially changed governing decision
creates a new acceptance baseline.

## Coordinator And Worker Boundary

There is exactly one canonical run consumer. The coordinator owns run binding,
dependency changes, acknowledgement, integration decisions, and worker release.

Workers may publish progress, questions, structured results, and one terminal
completion event through the capability assigned to their dispatch. They must
not rebind the coordinator run, acknowledge the coordinator inbox, alter the
task DAG, stage unrelated paths, or infer commit authority from filesystem
access. After a supervised worker starts, follow-up control uses the structured
dispatch channel rather than ad hoc terminal input.

External-tool adapters do not become another coordinator. Common coordination
contracts own assignment, lifecycle, baton and evidence meaning; provider
owner guides own exact tool-use procedure; the adapter owns provider mapping;
and the current effect owner owns the local execution envelope and normalized
receipt. The portable
[`external-tool-operation-binding/v1`](../../execution-preparation/tool-capability-resolution/tool-adapter/contract.md) joins
those refs but has no authority effect.

A worktree-wide or group notification is ambient observation only. All sessions
except an exactly bound recipient preserve their existing assignments and do
not acknowledge, inspect, resume, settle or write for the observed task. Worker
completion is delivered as an actionable lifecycle signal only to the exact
run consumer, bound by session, assignment, attempt and run. Its acknowledgement
does not transfer worktree ownership, advance the write-baton generation or
authorize source mutation; each requires its own current gate and receipt.

Provider terminal enumeration and worktree membership are operational
observations, never assignment discovery. An adapter that cannot target and
reconcile the exact lifecycle recipient fails closed or emits a non-actionable
observation; it must not fall back to an actionable broadcast.

## Contribution And Integration Protocol

1. Create the source-writing assignment in a new child worktree from the
   recorded parent commit.
2. The worker changes only claimed paths, runs targeted validation, and creates
   a bounded commit when its commit policy permits.
3. An independent reviewer validates the commit and declared contract against
   the recorded baseline and governing-contract digests. The reviewer remains
   read-only.
4. The integration owner verifies commit identity, changed paths, validation
   evidence, current target drift, active cross-worktree claims, semantic
   conflict domains, and integration predecessors.
5. After commit and review settlement, release the child worker claim. Before
   touching the target, the integration owner acquires a new claim for the
   accepted paths and any fan-in intents in the target worktree. If another
   claim wins that interval, integration stays fenced; do not bypass it.
6. Integrate the validated commit with an explicit cherry-pick or equivalent
   commit-preserving three-way operation. `cp`, directory synchronization, and
   mutable-checkout copying are not source integration because they discard the
   candidate parent, provenance, and conflict base.
7. The integration owner applies any declared fan-in-only index intent after
   accepted contribution ordering is known.
8. Run widened validation, record the integration commit, settle lifecycle
   events, release the integration claim with the settlement digest, and retire
   the child worktree through the managing runtime.

If the target branch is dirty, integration stops when the accepted commit
overlaps an existing dirty path. Unrelated dirty paths are not staged, reverted,
or reformatted.

## Retry And No-Progress Control

Every rejection has a normalized failure fingerprint consisting of the failed
invariant, affected contract field, relevant path set, and validation command.
Correction may be retried at most twice for the same fingerprint. A third
observation settles the assignment as `blocked` or `escalated`; it does not
automatically dispatch another correction worker.

Changing wording, worker identity, or timestamps does not create a new
fingerprint. A new attempt is allowed only when evidence, implementation, or
the governing decision materially changes.

The required dependency order is:

```text
correction -> independent revalidation -> scoped commit -> next phase
```

The next phase depends on the accepted revalidation and scoped integration
record, not directly on worker completion. If any declared rejection reason
remains, the gate stays closed without recursively recreating the same tasks.

## Backpressure

Parallelism is limited by scoped conflicts, Tool-effect serialization, review,
and integration capacity, not by available worker slots. Do not dispatch a new
writer when:

- an accepted contribution for the same scope is waiting for integration, or
  unrelated integration backlog has exhausted declared capacity;
- the independent reviewer queue has reached its declared capacity;
- the integration owner cannot review every active write lane;
- a lifecycle divergence or unacknowledged terminal event is unresolved.

This applies the review-rate backpressure and isolated-worktree guidance in
[The Orchestration Tax](https://addyosmani.com/blog/orchestration-tax/),
[Your parallel Agent limit](https://addyosmani.com/blog/cognitive-parallel-agents/),
and [The Code Agent Orchestra](https://addyosmani.com/blog/code-agent-orchestra/).
The persistent plan, progress, checkpoint, and independent-evaluation model is
also consistent with [Long-running Agents](https://addyosmani.com/blog/long-running-agents/).

## Recovery And Settlement

- Accepted terminal event: acknowledge, record outcome, release the worker.
- Rejected or capability-invalid terminal event: fence successor dispatch,
  reconcile canonical and external lifecycle evidence, then create a fresh
  dispatch capability if work remains.
- Missing worker with a preserved commit: validate the commit as an orphaned
  contribution; do not fabricate worker completion.
- Dirty shared checkout collision: freeze writers, snapshot status once, map
  each path to an owner, and move remaining writes to children.
- Cross-worktree path or semantic collision: freeze the later lane, record an
  integration predecessor, and resume only after the earlier lane settles.
- Atomic claim collision: preserve both inputs, reread the registry ref, and
  freeze the losing lane; never overwrite the winner or bypass the CAS result.
- Worker requests a fan-in-only path: remove the path from its claim, emit an
  index intent, and defer the aggregate edit to the integration owner.
- Generic runtime coordination record was overwritten: treat its evidence as
  stale, recapture an assignment-and-HEAD-scoped baseline, and reacquire rather
  than inferring ownership from the surviving file.
- Governing contract changed after commit: preserve the commit, mark it
  `fenced_contract_drift`, close successor gates, and revalidate from the
  accepted contract and target baseline.
- Worktree retirement: require a clean checkout, settled lifecycle, and a
  reachable integrated, superseded, or explicitly retained contribution.
- Unknown ownership: stop integration and request an explicit owner decision.

Recovery preserves existing user changes and immutable event history.

## Report-Only Promotion

Automated preflight begins report-only. The atomic claim is a bounded local CAS
effect that follows an allowed preflight; it cannot turn a denied or unknown
preflight into permission. Promotion to a hard dispatch gate
requires fixture coverage for clean, dirty, overlapping, stale-baseline,
cross-worktree overlap, semantic-domain overlap, contract-drift,
consumer-conflict, worktree-retirement, and lifecycle-divergence cases; at
least two successful real runs; no known false-negative ownership collision;
concurrent-CAS, linked-worktree visibility, owner-token release, and
fan-in-only rejection evidence; and an explicit governance decision.

Generation-baton promotion additionally requires an accepted runtime adapter
that atomically persists generations, intercepts every mutation surface,
survives process/workspace-manager restart, delivers canonical wake events,
migrates or reconciles legacy claims, and proves false-negative behavior under
crash and contention. The v1 schema, examples, and checker do not provide those
capabilities.
