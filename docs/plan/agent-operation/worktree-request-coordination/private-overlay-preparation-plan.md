# Private-Overlay Preparation Plan

Document role: `single_phase_execution_plan`.

Planning baseline: commit
`68b5331e1326222f49431f671da642f9b93feb21`, tree
`624912afbe3ca1cc53b43b0b065ec57edc5b48cd`.

Selection state: `planning-candidate-not-activated`.

Control strength: `report_only`. Authority effect: `none`.

## Outcome, Non-Scope, And Boundary

Add one provider-neutral private-overlay preparation contract to the existing
shared-worktree coordination owner package. The contract will let a bounded
assignment prepare an immutable candidate against an exact Git base without
becoming a second writer of the physical checkout. A separately authorized
integration owner may later consider that candidate only after current-writer
settlement, target re-observation, a newly acquired live-write generation,
revalidation, immutable freeze, and independent review.

This plan does not activate an overlay runtime, grant a path lease, acquire a
write baton, mutate a checkout, accept a candidate, integrate a contribution,
change a Git ref, push, or deliver a pull request. It does not modify the
accepted generation-baton v1 schema, checker, tests, examples, or their
commits. A future implementation remains report-only until a separate runtime
adapter and promotion decision are independently accepted.

An overlay preparer is a private candidate producer, not a second
physical-checkout writer. Its allowed mutation surface is one assignment-owned
private scratch tree or private Git index/object directory outside the live
checkout and outside shared caches. The live worktree, live Git index, `HEAD`,
refs, shared object/cache state, and undeclared generated outputs remain
read-only.

Disjoint live writers are not enabled by this slice. A future path-lease
capability for concurrent physical writers would need its own selected plan,
atomic runtime adapter, complete read/write interception, crash recovery,
expiry, event delivery, migration, and independent promotion evidence. An
overlay scheduling lease is only a predecessor/backpressure fact and cannot be
renamed or interpreted as that future authority.

## Supersession And Preserved Baseline

The independently accepted generation-baton candidate at the planning
baseline remains immutable predecessor evidence. Its former pending integration
disposition is superseded by this user-selected private-overlay objective: no
rebase, parent integration, or history rewrite is requested. The overlay slice
composes generation-baton v1 only at the later promotion boundary and does not
amend its packet shape.

The prior plan,
[Same-Physical-Checkout Writer Sequencing Plan](same-physical-checkout-writer-sequencing-plan.md),
remains historical evidence for the accepted baton candidate. This document is
the selected execution contract for the additive overlay slice. Any statement
in the prior plan that expects immediate parent integration is superseded for
this objective; its commits, rejection history, correction provenance, and
non-authority boundary remain preserved.

## Planning Evidence Snapshot

The following content identities establish what this plan read at the frozen
planning baseline. They are evidence, not reusable implementation admission.
The implementation owner must capture a new accepted commit/tree and verify
every path/blob/content digest immediately before dispatch.

| Path                                                                                                              | Git blob at `68b5331e...`                  | Content SHA-256                                                    | Role                             |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------ | -------------------------------- |
| `artifacts/loop-architecture/package/ai-execution-routing-policy-catalog.json`                                    | `1749cc9f0c3f76a9f011ce652711ce31b82a10a8` | `b2781604df7153365f6fdb0dfefe40cb41190f8a6243155b88b4e17237e5be57` | routing policy                   |
| `artifacts/loop-architecture/package/prompt-engineering-contract/README.md`                                       | `708b346140cf4bd2f8b31cba40f141287ffa833a` | `3203023fadb5ea5f2f78e0a353884183174814f7fbacd0a06cf9fece9d296eb1` | prompt contract                  |
| `artifacts/loop-architecture/package/prompt-engineering-contract/schemas/prompt-engineering-contract.schema.json` | `10d22214deaee3f711688ef87844d0bdb3d93b78` | `286fde2861643be941929c625aca60dc60ab61758fbb24c4ad94f9a582cf7a51` | prompt shape                     |
| `artifacts/loop-architecture/package/shared-worktree-coordination-contract.md`                                    | `03626c286c69d12f70b1e42ac4ff168a7cb079d4` | `2beaf554294005e5abe5e7b13649bec72998859edf1d857beffa721effb2dbbe` | semantic owner                   |
| `artifacts/loop-architecture/hooks/shared-worktree-preflight.md`                                                  | `e8ca5c9f58be1ea42396f0a3cc5ff2b7cb4fb5db` | `f006005e7d487a073579375a5aecb23be14b17d43f0365c941b80813b5bb6d79` | dispatch preflight               |
| `artifacts/loop-architecture/hooks/worktree-settlement.md`                                                        | `e484e24d382ccfeaac796a22c06148c04f80c761` | `74c9e76fe53c3b09a524a49c38cde4607d6de255da48f301278521a350900cbc` | settlement                       |
| `artifacts/agent-loop/operation/shared-worktree-coordination/schemas/generation-fenced-write-baton.schema.json`   | `31856f8a823bf606559fdcb1e6c8a4f076012f76` | `a932b80db7ea6cb59b3ad4d117ef4b66838251a74201cf9bd85a5d53e59ff7b9` | accepted v1 boundary, read-only  |
| `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/check_generation_fenced_write_baton.py`      | `583e929ffc500af77c9e98b72505205cc60471a2` | `c32e595e34cde3769eacad0487625b4ed6a6f5f55c690498801d84552ba1f0c4` | accepted v1 evaluator, read-only |
| `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_check_generation_fenced_write_baton.py` | `6f14f0f375d7e6b47783ad97d263393c127ee183` | `e167f162726e0bc9b380fc542a9f72c70c03bc3da527c848150c2a5cde3a0b15` | accepted v1 fixtures, read-only  |

The frozen baseline also records a clean NUL-manifest digest of
`e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.
Worktree settlement returned `allow_current_writer`, and preflight returned
`allow_single_writer` for the four planning-owner paths. Those decisions apply
only to this documentation candidate and grant no future overlay capability.

## Six-Mode And Agent Workflow Resolution

The selected AI execution mode is `orchestration`. The primary architecture is
an ordered `pipeline`; the nested architecture is `generator_validator`.

| Routing fact            | Resolution                                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------- |
| work purpose            | `plan` now; one separately activated `implement` and `validate` slice later                                      |
| effect intent           | current bounded documentation mutation; planned overlay evaluation is report-only local evidence                 |
| output shape            | one planning candidate, then a future immutable overlay contract candidate and exact review                      |
| temporal shape          | one executable phase with ordered checkpoints and at most one correction                                         |
| contribution shape      | dependent generator, independent validator, and separate integration-owner decisions                             |
| uncertainty/novelty     | medium/adjacent; the generation baton is accepted, but overlay materialization and promotion are unproven        |
| risk/reversibility      | high/reversible for report-only files; critical gates remain closed around live mutation and integration         |
| validation separability | independent; a validator cannot author, repair, stage, or promote the reviewed candidate                         |
| capability readiness    | planning adapter verified; private overlay, path-lease, live-generation promotion, and crash-safe GC are unknown |
| lifecycle readiness     | current planning Dispatch is verified; future implementation/review/integration must be reprobed                 |

`single_task` is rejected because generation, independent validation,
A-settlement re-observation, and promotion are materially separate
contributions. `loop` is rejected because this is not a multi-phase roadmap;
the only iteration is one bounded correction inside the phase.
`fan_out_fan_in`, `expert_pool`, `supervisor`, and
`hierarchical_delegation` are rejected because the lanes and dependency order
are static and no parallel synthesis or dynamic worker assignment is required.

The ordered pipeline is:

```text
accepted plan/base and exact path/blob/read/write/contract bindings
  -> generator creates one additive report-only overlay contract candidate
  -> private materialization and deterministic decision fixtures
  -> immutable candidate freeze
  -> independent read-only validator accepts or rejects the exact subject
  -> at most one changed-fingerprint correction and exact revalidation
  -> owner settlement and target/contract re-observation
  -> separately selected future activation or retained report-only result
```

Every pattern state remains distinct: selected, activated, completed,
accepted, and converged. This plan selects the pattern only. A future worker
completion, schema-valid packet, passing test, commit, review, or wake event is
not acceptance, convergence, or authority.

## Prompt-Engineering Boundary

The future model-backed generator and validator are materially distinct
consumers. Each needs its own validated
`prompt-engineering-contract/v1` reference and digest before activation. The
generator may use `direct_zero_shot`, `retrieval_grounding`,
`structured_output`, and one bounded `external_feedback_revision` only when
their activation evidence and budgets are present. The validator uses the exact
criteria and immutable subject but does not receive private generator reasoning
or a repair capability.

Tracked prompt contracts store instruction-layer refs, digests, methods,
budgets, tool/effect policies, evaluation, privacy, stopping, and external
controls. They do not store prompt bodies, messages, transcripts, credentials,
private reasoning, absolute local paths, runtime handles, or overlay contents.
The maximum correction count is one. An unchanged failure fingerprint, changed
criteria inside correction, or protected-claim loss stops the phase.

## Entry Gate And Readiness Contract

The one implementation phase may start only when all of these facts are fresh:

1. An authorized owner selects this exact plan revision and one accepted base
   commit/tree. The implementation worktree is clean or has exact same-slice
   dirty ownership and a fresh checkpoint.
2. Worktree settlement and shared-worktree preflight admit exactly one
   physical-checkout implementation writer for the fixed future write set.
3. The accepted generation-baton v1 files match the captured path/blob/content
   identities and remain read-only in this slice.
4. Every fixed read/write path resolves to its captured base blob, or an exact
   `absent` sentinel is proven for a new path. Any alias, rename ambiguity,
   missing object, or path not under the repository root stops dispatch.
5. The read-set, write-set, semantic-domain, generated-output, governing-
   contract, predecessor, and path-lease digests are canonical and current.
6. The runtime adapter capability probe verifies private scratch or private
   index/object materialization without any live-checkout, live-index, ref,
   shared-cache, or undeclared-output mutation. A capability name alone is not
   evidence.
7. The generator output contract, independent validator criteria, correction
   budget, failure fingerprint, timeout, GC policy, and completion delivery
   capability are bound before the writer starts.
8. Review and integration queues have capacity. The coordinator is the sole
   Run consumer, and the implementation worker cannot consume the parent Run,
   accept its own candidate, or integrate it.

Tool readiness: before future dispatch, smoke-test the exact overlay adapter,
private storage target, evaluator runner, independent completion delivery, and
validation commands under the selected execution environment. Discovery names
or a successful planning launcher are not readiness evidence.

Active slice: one additive private-overlay preparation v1 contract, evaluator,
examples, and focused tests inside the existing shared-worktree owner package.

Context budget: this plan, the accepted generation-baton v1 contract/schema/
checker/tests, shared-worktree preflight and settlement, routing policy, prompt
contract, incident ledgers, and reusable knowledge page. Do not fan out full
repository or terminal history.

Canonical evidence strategy: exact Git commit/tree/path/blob identities,
canonical SHA-256 digests, immutable candidate and validation receipts, and
settlement/GC receipts. Prose and runtime projections reference those facts and
cannot replace them.

Validation ladder: focused overlay schema/evaluator tests; existing generation-
baton, preflight, and settlement tests; strict loop package/link checks; plan
readiness, knowledge, privacy and formatting checks; central repository fitness;
then independent review bound to the exact commit/tree.

Rollback: preserve the accepted baton baseline and remove only additive,
unaccepted overlay files through a separately owned correction. Never rewrite
the accepted baton commits or use history deletion as rollback.

## Fixed Future Path Boundary

At implementation activation, the packet must recapture the accepted base and
full Git blob for every existing path below. These exact paths, not directories
or globs, are the maximum source-writing scope for the single phase.

### Future write set

- `artifacts/agent-loop/operation/shared-worktree-coordination/examples/private-overlay-preparation.invalid-stale-base.json`
- `artifacts/agent-loop/operation/shared-worktree-coordination/examples/private-overlay-preparation.valid.json`
- `artifacts/agent-loop/operation/shared-worktree-coordination/loop.yaml`
- `artifacts/agent-loop/operation/shared-worktree-coordination/schemas/private-overlay-preparation.schema.json`
- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/check_private_overlay_preparation.py`
- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_check_private_overlay_preparation.py`
- `artifacts/agent-loop/operation/shared-worktree-coordination/shared-worktree-coordination-governance-structure.md`
- `artifacts/knowledge/operations/worktree-multi-session-request-coordination.md`
- `artifacts/loop-architecture/hooks/shared-worktree-preflight.md`
- `artifacts/loop-architecture/hooks/worktree-settlement.md`
- `artifacts/loop-architecture/package/shared-worktree-coordination-contract.md`
- `docs/report/worktree-request-coordination/solution.md`

The two examples, schema, checker, and test paths are expected to be `absent`
at the planning baseline. The implementation packet must prove their absence at
its accepted base rather than assume it. Existing paths require their full base
blob. No generation-baton v1 file, root workspace, registry, parent worktree
file, runtime/source module, package index, or unrelated report path is writable.

### Mandatory read set

- `AGENTS.md`
- `config/project-structure/module-boundary-map.mjs`
- `artifacts/agent-loop/operation/shared-worktree-coordination/schemas/generation-fenced-write-baton.schema.json`
- `artifacts/agent-loop/operation/shared-worktree-coordination/schemas/shared-worktree-preflight.schema.json`
- `artifacts/agent-loop/operation/shared-worktree-coordination/schemas/worktree-settlement.schema.json`
- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/check_generation_fenced_write_baton.py`
- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/shared_worktree_preflight.py`
- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_check_generation_fenced_write_baton.py`
- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_shared_worktree_preflight.py`
- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_worktree_settlement.py`
- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/worktree_settlement.py`
- `artifacts/loop-architecture/core/ai-execution-governance.md`
- `artifacts/loop-architecture/core/pre-route-workflow-resolution.md`
- `artifacts/loop-architecture/package/ai-execution-routing-policy-catalog.json`
- `artifacts/loop-architecture/package/prompt-engineering-contract/README.md`
- `artifacts/loop-architecture/package/prompt-engineering-contract/schemas/prompt-engineering-contract.schema.json`
- `artifacts/loop-architecture/package/shared-worktree-coordination-contract.md`
- `docs/architecture/engineering-operating-model.md`
- `docs/architecture/module-operating-model.md`
- `docs/architecture/project-structure.md`
- `docs/operations/agent-workflow.md`
- `docs/plan/agent-operation/worktree-request-coordination/private-overlay-preparation-plan.md`
- `docs/plan/agent-operation/worktree-request-coordination/same-physical-checkout-writer-sequencing-plan.md`
- `docs/report/worktree-request-coordination/problem.md`

Every write path is also a read dependency at its base state. The packet binds
the sorted union without duplicating entries.

### Semantic domains and governing contracts

The fixed semantic domains are:

- `shared-worktree:private-overlay-preparation`;
- `shared-worktree:generation-fenced-promotion`;
- `worktree-request-coordination:multi-session-intent`;
- `validation:private-overlay-fixtures`.

The governing contract set binds exact ids, refs, base blobs, and SHA-256
content digests for shared-worktree coordination, generation-baton v1,
preflight v4, settlement v3, AI execution routing, prompt engineering, and this
selected plan. A changed contract id, path, blob, or digest fences generation,
review, promotion, and successor activation. The packet cannot use a current
filename with a stale digest or a digest without a path/blob identity.

## The Single Executable Phase

### Phase — Additive Report-Only Private-Overlay Preparation Contract

#### Exact overlay binding

The closed `private-overlay-preparation/v1` input will bind:

```text
objective revision + assignment revision
  + base commit + base tree
  + sorted (path, base blob or absent, role, mode) bindings
  + read-set digest + write-set digest
  + semantic-domain digest + governing-contract-set digest
  + generated-output-policy digest
  + predecessor-set digest + path-lease observation digest
  + content-free opaque overlay locator + overlay SHA-256 digest
  + materialization policy + expiry + settlement/GC policy
```

All paths are canonical repository-relative POSIX paths. Existing file
bindings use full Git blob object ids and file modes; additions use an explicit
`absent` sentinel; deletions bind the prior blob and desired absence. The base
commit must resolve to the base tree, each path/blob must resolve inside that
tree, and every read/write/contract digest is recomputed from canonical sorted
material. A set cannot be widened after materialization starts.

The overlay locator is an opaque, content-free reference. It cannot encode a
filesystem path, patch, file content, prompt, transcript, credential, runtime
handle, terminal identity, branch, or ref. The runtime-private adapter owns the
locator-to-storage mapping. The tracked record carries only that opaque ref and
a lowercase SHA-256 digest over canonical overlay manifest/delta material. A
digest is an integrity and equality signal, not encryption, confidentiality,
authority, or proof that the underlying bytes still exist.

#### Overlay preparer and mutation boundary

The preparer reads source bytes only from the exact base commit/tree/blob set
and writes only to its private materialization. It must not:

- write, stage, delete, chmod, rename, or generate inside the live checkout;
- change the live Git index, `HEAD`, a branch, tag, remote-tracking ref, or
  worktree registration;
- write new objects into the shared Git object database;
- write into a shared build, package-manager, test, model, or editor cache;
- run a generator without a declared private output root, producer command,
  source base, reproducibility, tracking rule, settlement policy, and evidence
  ref;
- call a physical write-baton operation while it is only preparing an overlay;
- claim that a path lease, overlay record, file permission, or successful tool
  call makes it a live writer.

A filesystem-effect monitor or adapter receipt compares live checkout/index/
ref/shared-cache snapshots before and after preparation. Any unknown or changed
forbidden surface returns `contain_unknown_effect`; it does not retry or report
candidate completion.

#### Private materialization

The runtime adapter may implement one of two closed modes:

1. `private_scratch_tree`: reconstruct only the declared base blobs into an
   assignment-private directory, apply the candidate delta there, and keep all
   generated outputs under declared private roots.
2. `private_git_index`: place `GIT_INDEX_FILE` and the writable Git object
   directory under assignment-private storage, use the repository object
   database only as a read-only alternate, and materialize any work tree under
   the same private storage. No command may address the live work tree or write
   the shared object database.

The adapter must prove the effective environment and target roots without
putting absolute local paths or replayable locators in tracked evidence. An
unsupported editor, watcher, generator, build, test, or Git command fails
closed and routes the future implementation to an isolated child or serialized
live writer; it never falls back to direct shared-checkout writes.

#### Lifecycle and expiry

The report-only lifecycle is:

```text
declared -> materializing -> prepared -> frozen -> awaiting_reobservation
  -> revalidated -> promotion_candidate
  -> promoted | no_op | stale | conflicted | rejected | superseded | expired
  -> gc_pending -> settled
```

`promoted` in this overlay record means only that a separately authorized live
writer used the exact overlay as input and produced a generation-fenced
candidate. It does not mean review acceptance, Git integration, delivery, or
runtime activation.

Every overlay has an absolute expiry, a maximum lifetime, an objective and
assignment revision, and invalidation conditions. The earliest of time expiry,
objective replacement/withdrawal, assignment supersession, base/contract/
predecessor drift, locator loss, unknown effect, or GC policy expiry closes
preparation. Expiry never authorizes deletion while review, promotion,
recovery, legal retention, or unknown-effect reconciliation remains open.

#### Path-lease, predecessor wake, and A-settlement re-observation

An overlay may wait on `path_lease_released`,
`semantic_predecessor_settled`, `live_writer_generation_advanced`,
`owner_resolution_recorded`, `review_capacity_available`,
`integration_capacity_available`, or `target_or_contract_revalidated`.
One waiter is keyed by assignment revision, condition, predecessor/lease
identity, registered generation, and evidence cursor. Duplicate, stale,
out-of-order, wrong-assignment, wrong-lease, wrong-predecessor, or wrong-cursor
events leave it closed.

The path lease expresses scheduling exclusivity over an overlay write set. It
does not permit live mutation and is not the future disjoint-live-writer
capability. A matching wake requests full settlement and admission
recomputation only.

When live writer A settles, overlay B must re-observe all of the following from
canonical evidence before selecting a rebase decision:

- A's assignment, generation, immutable candidate/integration disposition,
  release/settlement receipt, and any retained predecessor;
- current target commit, tree, raw dirty-manifest digest, active-writer and
  dirty-owner inventories;
- every B read/write path and current blob/absence state;
- semantic domains, governing-contract blobs/digests, path-lease state,
  predecessor set, review/integration capacity, and overlay expiry;
- live checkout/index/ref/shared-cache snapshots needed to prove B did not
  mutate them during preparation.

The event, terminal status, worker completion, clean Git display, or A's commit
alone cannot supply this re-observation.

#### Deterministic post-settlement decision

The evaluator returns exactly one of these mutually exclusive decisions in the
listed precedence order:

| Decision           | Deterministic condition                                                                                                                                                                                                               | Result                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `no_op`            | The exact desired post-image or absence for every overlay write path already matches the re-observed target, and semantic/contract validation reports no remaining intended change.                                                   | Preserve the digest receipt, skip live generation acquisition, and settle/GC.                                                                      |
| `fast_forward`     | The overlay is unexpired; its base is the current target or the target advanced only outside every bound read/write path, semantic domain, governing contract, generated output, and predecessor.                                     | Rebind an unchanged delta to the current target in private storage, create a new overlay revision/digest, and revalidate; do not touch live state. |
| `stale`            | Required objects/evidence are missing; objective, criteria, lease, locator, or contract binding is expired/withdrawn; target ancestry is not proven; or a changed read dependency cannot be classified safely.                        | Preserve evidence and stop. No merge or correction is implied.                                                                                     |
| `three_way_rebase` | The original base blobs, current target blobs, and overlay post-images are present; a deterministic three-way merge has one conflict-free result; rename/copy identity is unambiguous; and no semantic/contract conflict is detected. | Materialize a new private overlay revision, recalculate every digest, and run the full validator matrix. The old review is stale.                  |
| `conflict`         | Textual merge conflicts, delete/modify or rename ambiguity, read/write overlap with A, semantic-domain or governing-contract collision, undeclared generated effects, divergent intended behavior, or validator disagreement remains. | Freeze both inputs, release no live permission, and escalate to the semantic/integration owner.                                                    |

The evaluator must not pick `fast_forward` merely because Git paths are
disjoint or pick `three_way_rebase` merely because a textual merge is clean.
Semantic conflict and changed acceptance criteria are non-compensatory.

#### Promotion and live-write generation

Private preparation never promotes itself. A separately authorized integration
owner may request promotion only after the overlay is frozen, independently
validated, unexpired, and re-observed against A settlement and the current
target.

The integration owner then:

1. reruns worktree settlement and preflight for the exact promotion scope;
2. acquires exactly the next live-write generation through the accepted
   generation-baton compare-and-swap boundary;
3. while holding that generation and before any live mutation, revalidates the
   target commit/tree/dirty digest, path/blob read and write sets, overlay
   digest, contracts, predecessors, lease, capacity, and forbidden-effect
   snapshots;
4. applies only the exact validated candidate under the live generation;
5. freezes the resulting commit/tree/scope/generation and validation receipts
   through generation-baton v1, releases the writer, and requests a new exact
   independent review.

Drift after generation acquisition stops before mutation or contains the
generation after an uncertain effect. The earlier overlay review cannot accept
the live candidate, because the final commit/tree and generation are a new
immutable subject.

#### Immutable review

The overlay validator is distinct from the preparer and integration owner,
read-only, and ineligible if it authored or repaired the candidate. Its closed
eligibility record binds reviewer, preparer assignment, base, overlay freeze,
criteria, policy, capability, independence, correlation, authorized mode, and
evidence digests.

The overlay review binds the exact base commit/tree/path/blob sets, overlay
locator/digest, candidate tree or manifest digest, semantic and contract sets,
expiry, materialization policy, forbidden-effect receipts, and validation
receipts. Any rebase, correction, expiry, locator replacement, target/contract
drift, or changed criteria invalidates it. After live materialization, the
accepted generation-baton immutable-review rules apply to the new commit/tree;
no review is copied forward.

#### Semantic conflict escalation

Textual success never resolves a semantic conflict. A conflict packet names
only stable work/candidate refs, exact path/domain/contract identities,
digests, reason codes, owner route, and the preserved candidates. The semantic
owner selects serialize, revise, supersede, rescope, or reject. The overlay
preparer and validator cannot choose integration order, alter the objective, or
silently narrow the read set.

#### GC and settlement

GC is a separate adapter effect after terminal disposition. Before deletion it
requires a terminal overlay state, no pending review/promotion/recovery/legal
retention, settled path lease and predecessors, known locator ownership, and a
current retention policy. The GC receipt binds the opaque overlay ref, overlay
digest, terminal reason, policy revision, attempt identity, and observed result
without exposing content or local paths.

Settlement verifies private scratch/index/object/generated-output disposition,
locator invalidation, waiter removal, lease release, active process/resource
state, retained immutable receipts, and unchanged live checkout/index/HEAD/
refs/shared caches. Missing or uncertain deletion is `gc_unknown` and remains
reconcilable; it is not reported as settled. A crash-safe adapter must recover
or quarantine private storage by opaque ownership evidence rather than scan and
delete broad directories.

#### Compatibility

Generation-baton v1, request coordination v1, preflight v4, settlement v3, and
accepted existing evidence remain readable and unchanged. The new overlay v1
packet composes their exact digests but does not backfill fields into them.

- A generation-baton v1 record without an overlay packet remains valid for its
  existing serialized physical-writer report-only use; it proves no private
  preparation.
- When `shared_candidate_writers` or private-overlay promotion is selected,
  missing base/blob/read/write/locator/digest/materialization/expiry/GC evidence
  is `overlay_unproven` and cannot be promoted.
- Existing `legacy_unfenced` classification remains unchanged.
- No v1 record is silently migrated, and no existing digest is recomputed as a
  new schema version.

#### Runtime-adapter limitations

Current repository code provides no accepted adapter that creates private
scratch/index/object storage, atomically leases overlay paths, intercepts every
filesystem/Git/cache mutation, persists overlays across crashes, delivers all
wake events, proves A settlement, acquires and revalidates a live generation,
or performs crash-safe GC. The observed runtime capability name
`files.mutation-ownership.v1` does not establish those guarantees.

The alternate terminal adapter used for this planning Dispatch proved task
delivery and completion capability only. Disabling optional apps or an
unneeded documentation MCP avoided a launcher failure; it did not prove
overlay, lease, mutation-interception, or promotion behavior. Adapter parity,
negative tests, restart behavior, timeouts, idempotency, privacy, observation,
rollback, and migration remain future entry evidence.

#### Failure, correction, and stop policy

The normalized failure fingerprint binds failed invariant, operation,
assignment/base/overlay revision, exact path and semantic-domain set, governing
contract set, validation criteria, and command/evaluator revision.

One correction is allowed only when independent feedback changes that
fingerprint and the criteria remain fixed. It creates a new assignment
revision, overlay locator/digest, freeze, validator eligibility record, and
review subject. The original candidate remains immutable. The correction reruns
the smallest invalidated focused check and then the full acceptance ladder.

Stop and route to replan or the named owner on:

- the same rejection fingerprint repeating;
- a second rejection after the bounded correction;
- unknown writer, dirty owner, locator owner, forbidden effect, object, cache,
  predecessor, lease, target, contract, validator independence, or GC state;
- any live checkout/index/ref/shared-cache mutation by the preparer;
- objective, criteria, public contract, semantic-domain, or fixed path-scope
  change;
- missing A-settlement evidence or non-deterministic rebase classification;
- pressure to enable disjoint live writers or runtime enforcement in this
  slice;
- a requirement to edit the accepted generation-baton v1 implementation,
  parent worktree, root workspaces, registries, or runtime/source modules.

CAS contention, capacity wait, A activity, or an unchanged external blocker
uses one event waiter and does not consume the correction budget. A changed
base or governing decision creates a new plan/acceptance baseline, not an
automatic retry.

#### Validation matrix

| Case                                                            | Expected report-only result                                   |
| --------------------------------------------------------------- | ------------------------------------------------------------- |
| exact base commit/tree/path/blob and closed sets                | `preparation_candidate`                                       |
| new path proven absent at base                                  | admitted as exact addition binding                            |
| stale or missing blob/object/base tree                          | `stale` before materialization                                |
| read or write set widened after start                           | deny binding                                                  |
| aliased path, glob, absolute path, or duplicate set entry       | closed validation failure                                     |
| locator contains content/path/runtime identity                  | privacy denial                                                |
| overlay SHA-256 or canonical set digest mismatch                | deny binding                                                  |
| live checkout, index, HEAD, ref, shared object/cache changes    | `contain_unknown_effect`                                      |
| undeclared generated output                                     | deny and require effect settlement                            |
| private scratch materialization only                            | preparation may continue                                      |
| private index with private writable object directory            | preparation may continue                                      |
| private index writes shared object database                     | deny/contain                                                  |
| overlay expires or objective is withdrawn                       | `expired` or `stale`; no promotion                            |
| duplicate/out-of-order/unrelated lease or predecessor event     | waiter unchanged                                              |
| matching path-lease/predecessor event                           | rerun settlement/admission only                               |
| A worker completes without settlement/release evidence          | remain waiting                                                |
| A settles and target/read/write/contracts are unchanged         | deterministic `fast_forward` candidate                        |
| desired post-images already exist                               | deterministic `no_op`; no generation acquired                 |
| target ancestry/object/criteria evidence unavailable            | deterministic `stale`                                         |
| unique textual rebase and no semantic conflict                  | new `three_way_rebase` overlay revision and full revalidation |
| clean textual merge with semantic/contract collision            | deterministic `conflict` escalation                           |
| promotion without a newly acquired generation                   | deny promotion                                                |
| drift after generation acquisition, before mutation             | stop/contain generation                                       |
| overlay review copied across rebase or live promotion           | review stale                                                  |
| validator authored or repaired candidate                        | validator ineligible                                          |
| GC with pending review/promotion/recovery                       | deny GC                                                       |
| crash leaves private storage outcome unknown                    | `gc_unknown`; reconcile                                       |
| generation-baton v1 serialized writer without overlay use       | compatible existing report-only path                          |
| private-overlay use with only v1 evidence                       | `overlay_unproven`                                            |
| packet claims authority, acceptance, integration, or activation | closed validation failure                                     |
| first changed-fingerprint correction                            | one new immutable revision allowed                            |
| repeated fingerprint or second rejection                        | stop and replan                                               |

#### Validation commands

The future implementation owner runs:

```sh
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_check_private_overlay_preparation.py
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_check_generation_fenced_write_baton.py
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_shared_worktree_preflight.py
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_worktree_settlement.py
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agent-loop/operation/shared-worktree-coordination --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/agent-operation/worktree-request-coordination --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/report/worktree-request-coordination --strict
python3 artifacts/loop-architecture/scripts/review_plan_readiness.py docs/plan/agent-operation/worktree-request-coordination/private-overlay-preparation-plan.md --format json
node governance/documentation/artifact-knowledge-fitness.mjs
node governance/environment/env-secret-boundary-fitness.mjs
node config/formatting/run-prettier.mjs --check artifacts/agent-loop/operation/shared-worktree-coordination artifacts/knowledge/operations/worktree-multi-session-request-coordination.md artifacts/loop-architecture/hooks/shared-worktree-preflight.md artifacts/loop-architecture/hooks/worktree-settlement.md artifacts/loop-architecture/package/shared-worktree-coordination-contract.md docs/plan/agent-operation/worktree-request-coordination/private-overlay-preparation-plan.md docs/report/worktree-request-coordination/problem.md docs/report/worktree-request-coordination/solution.md
git diff --check
npm run fitness
```

Use read-only repository-compatible dependencies and task-private temporary
caches. Record failed or skipped commands and why. Tests prove only the closed
contract and deterministic local evaluator; they cannot prove adapter
atomicity, complete mutation interception, filesystem attribution, event
delivery, independent acceptance, integration, or activation.

#### Completion criteria

The implementation phase completes only when:

- every fixed path is within the accepted write set and the accepted baton v1
  files remain byte-identical;
- the additive closed schema/evaluator/examples/tests implement every matrix
  case with `authorityEffect: none` and no activation path;
- author-side validation passes on one exact candidate commit/tree;
- a distinct read-only validator accepts that exact commit/tree and every
  rejection reason is closed;
- all implementation and validation resources, private materializations,
  generated effects, waiters, claims, and worktrees settle or have an explicit
  retained-owner receipt;
- the integration owner records the candidate as report-only and does not
  integrate it under this plan.

The successor is a separately selected runtime-adapter shadow plan or an
explicit retain-report-only decision. Worker completion alone does not select
the successor.

## Explicit Non-Authority And Non-Activation

This plan and its future checker are decision support. They do not create an
overlay, lease a path, acquire a write generation, intercept a tool, approve a
rebase, accept a review, integrate source, mutate the parent, change a Run,
publish a registry, or activate a runtime hook. Any stronger effect requires a
new exact plan, owner authority, capability and failure evidence, shadow
evaluation, rollback, independent review, settlement, and activation receipt.
