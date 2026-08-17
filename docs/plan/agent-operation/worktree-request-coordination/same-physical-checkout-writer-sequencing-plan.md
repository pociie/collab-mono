# Same-Physical-Checkout Writer Sequencing Plan

Document role: `single_phase_execution_plan`.

Planning baseline: commit
`6b5b47a60c009e05a0e1091d2f62647350b9ba51`, tree
`c296b97893dccbbd2e2eebcd3ed22e1c1d08dfef`.

Selection state: `correction-revision-2-selected`. The first immutable
implementation candidate, commit
`7f8ad8538d22ce18fed599c5cc6885a29150daf6` / tree
`5523022a3aa7292748e687c071679f0605897170`, was independently rejected and
remains preserved. The isolated child writer may prepare one changed-
fingerprint correction with a new assignment revision, generation, commit/tree,
candidate freeze, validator-eligibility binding, and review subject. Rebase,
integration, parent Run consumption, and any parent mutation remain fenced
until the active parent coordinator settles and the parent target is re-observed.

## Outcome And Boundary

Implement one additive, report-only generation-fenced write-baton slice in the
existing shared-worktree coordination owner package. The slice must serialize
all source mutation in one physical checkout, freeze an immutable candidate
before independent review, and wake blocked assignments only from named
canonical events.

This plan does not create a second coordination package or ledger. It does not
authorize writer activation, claim acquisition, Git-ref mutation, session
control, integration, push, pull-request delivery, or runtime enforcement.
Prompt bodies, transcripts, private reasoning, credentials, owner tokens,
runtime handles, terminal identifiers, and absolute local paths are excluded
from every tracked artifact.

## Evidence And Incident Baseline

The durable incident ledger is
[P-WRC-015](../../../report/worktree-request-coordination/problem.md).
The Git reconstruction uses immutable commits and trees only:

| Evidence                                                                                     | Observation                                                                                                                                                                                | Limitation                                                   |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| `53a135c1e3cc2bc17dd69ab2c84f289a4046bc31` / tree `d6a3a6410cc4dd6309a8169944d634e677b6d2e1` | common local-worktree-operation predecessor                                                                                                                                                | does not identify a writer terminal                          |
| `a0d3d021` -> `449dd12e` -> `53a25d55` -> `56cb129a`                                         | one correction history produced atomic-claim candidate tree `c97abbfcf715edbf6374fc5f5ffc2145cd520dad`                                                                                     | commit sequence is not lifecycle settlement                  |
| `d2bb4967` from the same predecessor                                                         | a second history produced the same final tree `c97abbfcf715edbf6374fc5f5ffc2145cd520dad`                                                                                                   | identical trees do not prove which process wrote a byte      |
| tracked collision review at `d2bb4967`                                                       | two writers shared one checkout, a generic ignored preflight packet was overwritten, parent and child both selected an index path, and preflight did not close the admission-to-write race | sanitized narrative omits runtime-private identity by design |

The evidence establishes duplicated candidate histories and insufficient
physical-writer attribution. It does not reconstruct private terminal history,
so terminal causality remains unknown instead of being invented.

## Six-Mode And Agent Workflow Resolution

The routing policy is
`artifacts/loop-architecture/package/ai-execution-routing-policy-catalog.json`
at SHA-256
`b2781604df7153365f6fdb0dfefe40cb41190f8a6243155b88b4e17237e5be57`.
The selected mode is `orchestration` with primary pattern `pipeline` and nested
pattern `generator_validator`.

| Routing fact                   | Resolution                                                                                                                 |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| work purpose                   | `plan`, then a separately activated `implement` and `validate` slice                                                       |
| effect intent                  | current document candidate: bounded local documentation mutation; planned control: report-only evidence, no runtime effect |
| output shape                   | exact planning candidate followed by a future validated control candidate                                                  |
| temporal shape                 | one executable phase with ordered handoffs, not a multi-phase roadmap                                                      |
| contribution shape             | dependent generator, independent validator, and parent integration owner outputs require aggregation                       |
| validation separability        | independent; the validator cannot author or repair the candidate under review                                              |
| capability/lifecycle readiness | current isolated-child implementation dispatch verified; independent review and integration require later re-probes        |
| source conflict                | parent advanced only in a disjoint plan domain; preparation is contained while rebase/integration remain fenced            |

`single_task` is rejected because the accepted outcome needs materially distinct
generation, validation, and parent integration decisions. `loop` is rejected
because there is no multi-phase or repeated-revision contract. `fan_out_fan_in`,
`expert_pool`, `supervisor`, and `hierarchical_delegation` add no required
independence or dynamic ownership to this static dependency chain.

The pipeline is:

```text
selected planning commit and non-overlapping parent-drift evidence
  -> one bounded generator writes the owner-package candidate
  -> immutable commit/tree/scope freeze
  -> independent validator reviews that exact frozen candidate
  -> parent settlement and target/contract-drift revalidation
  -> rebase/rework and independent revalidation when required
  -> separately authorized scoped integration
```

The generator-validator revision limit is one correction for a changed failure
fingerprint, and revision 2 consumes it. Any remaining or unchanged rejection
closes this plan and routes to replan; it does not create an equivalent writer.
Pattern selection, worker completion, a commit, or a passing checker has
`authorityEffect: none` and is not acceptance.

## Semantic Predecessors And Entry Gate

Candidate preparation in the isolated child is open only while all of these
facts are fresh:

- the selected child baseline is planning commit
  `2041baabd50d233d0433b5d00571f2b60ffab456` / tree
  `1626e2fb50f6098db0e528e6b3582f8f47169dca`;
- correction revision 2 starts from the preserved rejected commit
  `7f8ad8538d22ce18fed599c5cc6885a29150daf6` / tree
  `5523022a3aa7292748e687c071679f0605897170` and changes only the selected owner
  paths in response to the independent review fingerprint;
- the direct parent advance from `6b5b47a6` to `3aecd0d1` changes only three
  loop-operation-modeling-framework qualification plan files and has no path,
  governing-contract, or semantic-domain overlap with this slice;
- the parent remains owned by its active coordinator, so this assignment does
  not mutate the parent, consume its Run, integrate, rebase, or infer settlement;
- the competing atomic-claim histories are predecessor evidence only. This
  slice reuses the atomic-CAS and exact-path concepts with provenance, supersedes
  registry-as-sufficient-proof, and imports none of the unaccepted files;
- the existing shared-worktree coordination package remains the semantic owner;
- shared-worktree preflight admits one isolated or task-root writer with exact
  paths and no review/integration backpressure;
- the runtime can observe the required generation, predecessor, capacity,
  ownership, and settlement events, or the implementation stays offline and
  report-only.

Parent settlement, accepted target HEAD/tree/dirty digest, and target contract
revalidation are integration/rebase predecessors, not candidate-preparation
predecessors. Before review that is intended to survive integration, and again
before rebase or integration, the parent owner must settle all resources and
publish those exact facts. Any missing or conflicting preparation fact returns
`require_context` or `require_owner_resolution`. A child worktree does not cure
unknown ownership.

## Readiness Contract

- Active slice: one additive report-only baton contract and deterministic
  evaluator in the existing owner package.
- Non-scope: runtime activation, a second package or ledger, parent mutation,
  package indexes, public delivery, and provider effects.
- Context budget: this plan, the accepted parent diff, shared-worktree contract,
  preflight/settlement hooks, routing decision, and prompt-contract boundary;
  do not fan out the full repository history.
- Validation ladder: focused schema/checker fixtures, existing package tests,
  strict package/link/knowledge checks, formatting and repository fitness, then
  exact-candidate independent review.
- Evidence strategy: immutable commit/tree/scope and validation digests are the
  canonical evidence; prose and runtime projections reference them.
- Tool readiness: worktree placement, completion delivery, Git candidate
  identity, validation commands, and event observation are re-probed before
  this implementation dispatch and again before any correction or review.
- Stop condition: any unknown child owner, overlapping predecessor, parent drift
  into an owned path/domain/contract, unchanged rejection, missing wake
  capability, or activation pressure closes preparation. Non-overlapping parent
  activity keeps only review/rebase/integration fenced.
- Rollback: preserve the rejected immutable candidate and remove only additive
  unaccepted report-only files through a separately owned correction; never
  rewrite accepted history.
- Completion criteria: exact candidate freeze, full matrix pass, independent
  acceptance, and per-resource settlement with no integration effect.

## The Single Executable Phase

### Phase — Additive Report-Only Baton Contract And Deterministic Evaluation

#### Owned scope

Only the existing shared-worktree owner package and its direct documentation
may change:

- `artifacts/loop-architecture/package/shared-worktree-coordination-contract.md`;
- `artifacts/agent-loop/operation/shared-worktree-coordination/loop.yaml`;
- `artifacts/agent-loop/operation/shared-worktree-coordination/shared-worktree-coordination-governance-structure.md`;
- `artifacts/agent-loop/operation/shared-worktree-coordination/schemas/generation-fenced-write-baton.schema.json`;
- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/{check_generation_fenced_write_baton,test_check_generation_fenced_write_baton}.py`;
- the valid and stale-generation examples under
  `artifacts/agent-loop/operation/shared-worktree-coordination/examples/`;
- `artifacts/loop-architecture/hooks/{shared-worktree-preflight,worktree-settlement}.md`;
- the existing worktree coordination knowledge, report, and this plan only
  when implementation evidence changes their conclusions.

No root package index, package workspace, runtime module, provider adapter,
existing active phase state, or parent checkout is in scope. The current
non-overlapping parent drift does not block isolated candidate preparation. If
the parent changes an owned file, semantic domain, governing contract, or
accepted target assumption, freeze this candidate and refresh the plan before
further writing.

#### Baton model

One physical checkout has at most one current write baton:

```text
(physicalCheckoutIdentity, generation, assignmentRevision, scopeDigest,
 baselineCommit, baselineTree, preflightDigest, predecessorSetDigest)
```

- `generation` increases monotonically on acquire, transfer, release,
  supersession, containment, or owner-resolution recovery.
- A write-capable operation must present the exact current generation and scope
  digest. A stale, missing, future, or conflicting generation is denied before
  mutation.
- A compare-and-swap conflict may retry only a bounded local read/compare step.
  After the bounded attempt it registers a wake condition instead of polling.
- Raw ownership proofs and tokens remain runtime-private; tracked records may
  contain only opaque refs and digests.
- Unknown active writers, unknown dirty ownership, an unreadable legacy claim,
  or an unaccounted generation fail closed. Isolation is not a substitute for
  resolving them.
- Scope, candidate, and drift paths are canonical repository-relative POSIX
  paths. Absolute or aliased paths fail closed instead of being normalized into
  equality or disjointness.

#### Candidate freeze and review

The writer freezes one immutable candidate before releasing or transferring the
baton. The freeze binds candidate commit and tree, parent commit, changed-path
manifest and digest, semantic domains, governing-contract digests, baton
generation, validation receipts, and predecessor set. Once frozen, the writer
cannot amend it under the same generation. Correction creates a new assignment
revision, generation, candidate, and review subject.

The independent review packet binds the exact freeze digest, commit, tree,
criteria revision, closed validator eligibility evidence, and validation
receipts. Review is denied while any physical writer remains active. Eligibility
binds reviewer, candidate-author assignment, freeze, criteria, policy,
capability, independence, correlation, and read-only mode evidence digests; the
review's booleans are not sufficient proof. The validator cannot repair, stage,
commit, acquire the writer baton, or select integration. Candidate, criteria,
contract, predecessor, or target drift makes the review stale.

#### Admission, backpressure, and wake conditions

Admission composes worktree settlement, shared-worktree preflight, current
generation, exact physical checkout identity, dirty ownership, semantic
predecessor settlement, candidate/review state, governing digests, and review
and integration capacity. A frozen candidate waiting for review and a same-
checkout accepted candidate waiting for integration each block acquisition
even below numeric capacity or when a terminal slot is free.

Blocked work records one deduplicated waiter per assignment revision with a
named condition and evidence cursor. Allowed wake conditions are:

- `baton_generation_advanced`;
- `semantic_predecessor_settled`;
- `owner_resolution_recorded`;
- `review_capacity_available`;
- `integration_capacity_available`;
- `parent_coordinator_settled`;
- `target_or_contract_revalidated`.

A wake is only a reason to rerun settlement and admission. It does not acquire
the baton or authorize a write. Duplicate, stale, out-of-order, or unrelated
events do not wake the waiter. Timeouts create immutable checkpoints; they do
not trigger polling or an equivalent dispatch.

An unsettled semantic predecessor keeps acquire/write fenced but may register
one deduplicated `semantic_predecessor_settled` waiter. Parent drift is present
when any target scalar differs or any drift path/domain/contract evidence set is
non-empty. Overlap is recomputed from canonical evidence; a conflicting scalar
overlap declaration fails closed.

#### Compatibility

Existing `worktree-request-coordination/v1`, preflight v4, settlement v3, and
any separately accepted claim-registry v1 evidence remain readable. They are
not silently upgraded. A v1 claim that lacks generation, immutable freeze,
exact review, or wake-condition evidence is classified `legacy_unfenced` and is
eligible only for read-only inspection or explicit owner reconciliation. New
write admission requires the new complete record. Migration is additive and
report-only; changing a ref or schema in place requires a separate selected
activation plan.

The `d2bb4967` claim-registry candidate is not accepted evidence. Only its
atomic-CAS observation and exact-path/fan-in concepts are reused; its registry
ref, policy, schemas, and mutation implementation are not imported.

#### Validation matrix

| Case                                                              | Expected result                                      |
| ----------------------------------------------------------------- | ---------------------------------------------------- |
| one clean physical writer, current generation                     | report-only `write_candidate`                        |
| simultaneous same-checkout acquisitions                           | one generation wins; loser waits                     |
| stale or future generation on write                               | deny before mutation                                 |
| generic preflight packet overwritten                              | digest mismatch; deny                                |
| unknown active writer or dirty owner                              | require owner resolution                             |
| settled semantic predecessor                                      | admission may be recomputed                          |
| unsettled or changed predecessor                                  | remain fenced                                        |
| candidate frozen at exact commit/tree                             | review eligible only after every writer releases     |
| mutation or amend after freeze                                    | deny; require new revision/generation                |
| validator authored or repaired candidate                          | independent review invalid                           |
| validator eligibility missing, stale, or unbound                  | exact review denied                                  |
| review commit/tree/scope/criteria mismatch                        | review stale or reject                               |
| review or integration capacity exhausted                          | backpressure; no new writer                          |
| frozen review or accepted integration backlog below capacity      | backpressure; no new acquisition                     |
| unsettled predecessor waiter                                      | one deduplicated waiter; write remains fenced        |
| aliased path or embedded absolute evidence locator                | closed validation failure                            |
| duplicate/out-of-order wake event                                 | no activation; waiter unchanged                      |
| parent remains active with disjoint plan-only drift               | isolated candidate preparation may continue          |
| parent settles with unchanged owner-package target                | drift gate may proceed to durable review/integration |
| parent target, dirty manifest, or governing contract overlaps     | preserve candidate and rework/revalidate             |
| non-empty parent drift evidence without scalar target movement    | classify drift and recompute overlap                 |
| legacy v1 record                                                  | readable as `legacy_unfenced`; never new write proof |
| tracked prompt, transcript, secret, token, handle, or terminal id | validation failure                                   |
| report says it granted authority or integrated source             | validation failure                                   |

#### Validation commands

Run the additive focused schema/checker tests, existing shared-worktree
preflight and settlement tests, strict package and link checks, knowledge
fitness, formatting, repository fitness, and `git diff --check`. The new
focused command is
`python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_check_generation_fenced_write_baton.py`.
No current command may be cited as proof of runtime fencing or integration
authority.

#### Completion, retry, and stop

Correction revision 2 completes when the additive report-only candidate is
committed and frozen and the full author-side validation matrix passes. The
phase completes only after an independent validator accepts that exact
commit/tree and every owned worker and worktree resource settles. The one
allowed correction is now consumed. Stop and replan on unknown ownership, any
remaining or unchanged rejection, overlapping parent or owner-package drift,
incomplete v1 migration, missing event evidence, runtime activation pressure,
or any requirement to modify the parent checkout.

## Current Implementation Candidate Integration Fence

This correction and its implementation/report/knowledge changes may be committed
in the isolated child while the parent remains active, but they must not be
integrated, rebased, pushed, or used to consume the parent Run during this task.
The parent integration owner must later:

1. settle the active parent coordinator and every owned resource;
2. reread the parent full commit/tree and raw dirty-manifest digest;
3. rerun worktree settlement and shared-worktree preflight;
4. compare this exact child commit/tree and paths with parent drift;
5. obtain read-only review bound to this exact candidate;
6. either perform separately authorized scoped integration or preserve and
   rework the candidate from the accepted parent.

Any parent drift touching the shared-worktree owner package, this report topic,
the existing reusable knowledge page, routing policy, or prompt contract
invalidates the corresponding plan evidence. A clean merge is not sufficient;
the candidate must be rebound and revalidated.
