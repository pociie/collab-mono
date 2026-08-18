# Private-Overlay Git Object-Type Revalidation Plan

Document role: `single_phase_execution_plan`.

Planning baseline: commit
`c92906ae475719bb5dcb7a66b9ffa3108b82194d`, tree
`04e6606b6ba9db06df78fca4f1b7dd92193ceb49`.

Selection state: `planning-candidate-not-activated`.

Control strength: `report_only`. Authority effect: `none`.

## Outcome, Supersession, And Non-Scope

Close P-WRC-017 by revalidating the repository-resident Git object semantics
used by the private-overlay evaluator. Structural object-ID shape and Git
repository object type are separate checks: a full lowercase 40- or 64-hex
identifier is only structurally admissible, while every declared shared
commit, tree, or blob must exist in the selected repository and have the exact
declared type before any positive preparation, re-observation, review, or
promotion report can be emitted.

This is a new user-authorized replan based on `c92906a`; it is not correction
2 of the stopped private-overlay implementation phase. The former
[Private-Overlay Preparation Plan](private-overlay-preparation-plan.md) remains
immutable historical evidence. Its contract intent, P-WRC-016, implementation
commits, rejection evidence, and non-authority boundaries are preserved, but
it is not an active execution contract and cannot receive another equivalent
correction.

The two prior rejection fingerprints remain immutable predecessor evidence:

- `6e2e64506ff04a8e8f24c05f54abbea466cd1bfc61c9f1ec9dc8d9a44acd1643`
  identified acceptance of a 41-hex `desiredBlob` by the first candidate
  `cf5710619bb8b4c92ebee943e5f3634f6a1fa3bd`; the exact-length correction in
  `c92906a` closed that finding.
- `51a5a2d0a18ca14567f7c9e4fede9e3a5f14810c6c3785b6947fcaf9965d759b`
  identified Git object-type confusion in the corrected candidate and stopped
  the old phase. It selects this new plan rather than authorizing another old-
  phase retry.

The bounded reproduction is a repository tree object
`aa93a11706d460d8c95d65440ab270f372b0b620` supplied as
`subject.baseCommit`. The current evaluator accepts it because
`git rev-parse <oid>^{tree}` peels a tree to itself. Successful peeling proves
that an object can yield a tree; it does not prove that the exact declared
object is a commit.

This plan does not modify a schema, fixture, example, loop manifest, contract,
hook, accepted generation-baton v1 file, runtime/source module, root config, or
parent worktree. It does not activate an overlay adapter, acquire a baton or
path lease, enable disjoint live writers, integrate a candidate, change a ref,
push, or deliver a pull request.

## Frozen Planning Evidence

The task-root checkout was clean at the planning baseline. Its NUL-manifest
digest was
`e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.
The repository currently reports object format `sha1`; the implementation and
tests must remain compatible with repositories using either Git SHA-1 or Git
SHA-256.

| Path                                                                                                              | Git blob at `c92906a...`                   | Content SHA-256                                                    | Disposition                        |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------ | ---------------------------------- |
| `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/check_private_overlay_preparation.py`        | `eff0be19d20a63d805aafc44ebcc3dbe870ef4d0` | `3a9eebfe363460f4f7213c3ff10f67491714279c24acd7026817505e481eefc7` | future evaluator write owner       |
| `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_check_private_overlay_preparation.py`   | `a6664c610c3fde0b4e5763cbc602e7b614c00426` | `41535c9d8354b9c1c26ff41dc3b4ccdd64860f020807a08eedba8e1f758f77d1` | future focused-test write owner    |
| `artifacts/agent-loop/operation/shared-worktree-coordination/schemas/private-overlay-preparation.schema.json`     | `469c45a451ad9d7c96c6b3fb4893ffda252cc530` | `5650f62949215839397b157ba6212dc35954751c26e9a42ba380f95f46325e7f` | read-only structural boundary      |
| `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/check_generation_fenced_write_baton.py`      | `583e929ffc500af77c9e98b72505205cc60471a2` | `c32e595e34cde3769eacad0487625b4ed6a6f5f55c690498801d84552ba1f0c4` | accepted v1, read-only             |
| `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_check_generation_fenced_write_baton.py` | `6f14f0f375d7e6b47783ad97d263393c127ee183` | `e167f162726e0bc9b380fc542a9f72c70c03bc3da527c848150c2a5cde3a0b15` | accepted v1 tests, read-only       |
| `docs/plan/agent-operation/worktree-request-coordination/private-overlay-preparation-plan.md`                     | `821d26b73c127b86f66b37a50c44e793c36d5de2` | `99c85596daddcf4b6efb26ba4c70166e0721dec7cdb9ef38dd4a4ba1f850ce43` | immutable historical plan evidence |
| `artifacts/loop-architecture/package/ai-execution-routing-policy-catalog.json`                                    | `1749cc9f0c3f76a9f011ce652711ce31b82a10a8` | `b2781604df7153365f6fdb0dfefe40cb41190f8a6243155b88b4e17237e5be57` | routing policy, read-only          |

Any change to the baseline commit/tree, either future write-path blob, schema
shape, relevant operation semantics, or governing contract before dispatch
invalidates this planning snapshot and requires a new readiness decision. A
filename plus a stale digest is not sufficient evidence.

## Six-Mode And Agent Workflow Resolution

The selected AI execution mode is `orchestration`. The primary architecture is
an ordered `pipeline`; the nested architecture is `generator_validator`.

| Routing fact            | Resolution                                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| work purpose            | `plan` now; one bounded future `implement` plus exact-candidate `validate` slice                                                |
| requested effect        | current four-file planning commit; future report-only evaluator/test correction only                                            |
| output shape            | one immutable implementation candidate followed by a separate validation decision                                               |
| temporal shape          | one executable phase, with at most one changed-fingerprint correction                                                           |
| contribution shape      | static writer output feeds an independent read-only validator; no parallel source-writing lanes                                 |
| uncertainty             | bounded defect is reproduced; Git object format and private desired-object provenance must remain explicit                      |
| risk/reversibility      | evaluator false positives can misclassify evidence, but the planned source change is local, report-only, and reversible         |
| validation separability | exact criteria are fixed before generation; validator cannot author, repair, stage, commit, promote, or integrate the candidate |
| capability readiness    | local Git object inspection and Python tests are available; overlay runtime adapter capability remains unproven                 |
| lifecycle readiness     | this planning Dispatch is current; future writer/validator placement, completion, and settlement must be freshly proven         |

`communication` and `investigation` are insufficient because durable source
and tests are required. `single_task` is rejected because the generator and
independent validator are materially distinct contributions. `loop` is
rejected because there is one executable phase rather than a repeated or
multi-phase objective. `session_control` is not selected because no existing
session is being paused, resumed, or controlled. `fan_out_fan_in`,
`expert_pool`, `supervisor`, and `hierarchical_delegation` are rejected because
the lanes, criteria, and dependency order are static and there is no safe
parallel source-writing benefit.

The selected ordered pipeline is:

```text
fresh base, settlement, preflight, exact two-path write binding
  -> one writer implements exact Git object-type checks and focused tests
  -> author validation and immutable candidate commit/tree freeze
  -> independent read-only validator checks that exact candidate
  -> accept, or allow at most one changed-fingerprint correction
  -> exact revalidation and resource settlement
  -> retain report-only candidate; separate owner decides any successor
```

The writer is static and singular. The validator starts only after the writer
has released its claim and the candidate is frozen. The pattern remains
selected, activated, completed, accepted, and converged as separate states;
neither this plan nor a later `worker_done` proves acceptance or convergence.

## Entry Gate And Exact Scope

The one implementation phase may start only when:

1. An authorized owner selects this exact plan revision and recaptures a clean
   or exactly owned task-root commit/tree/dirty digest.
2. Worktree settlement and shared-worktree preflight admit exactly one writer
   for the two future write paths below. Any unknown writer, dirty owner,
   overlapping claim, target drift, or schema/contract drift stops dispatch.
3. The evaluator, focused test, and schema blobs match the frozen evidence, or
   a new plan revision explicitly accounts for the drift.
4. The object-type criteria, finding precedence, SHA-1/SHA-256 test matrix,
   validator independence, candidate-freeze procedure, correction budget, and
   completion-delivery capability are bound before the writer starts.
5. Generated outputs are limited to ignored, task-private test/cache material
   with an explicit settlement route. No source generator is authorized.
6. The parent worktree's independently dirty state remains a separate fact.
   It does not alter this task root's clean digest, but it prohibits parent
   rebase, integration, or delivery until a fresh parent settlement and exact
   target/contract re-observation are accepted.

Active slice: one report-only evaluator correction plus focused adversarial
tests, changing exactly the two implementation paths named below.

Context budget: the selected and historical plans; the evaluator, focused
tests, schema and examples; accepted generation-baton v1; preflight and
settlement; the shared-worktree contract; the two report ledgers; reusable
coordination knowledge; and routing evidence. Do not load unrelated repository
history, raw session material, or broader runtime/source modules.

Canonical evidence strategy: use the exact Git base/candidate commit, tree and
path blobs; canonical SHA-256 content and write-set digests; fixed validation
criteria; immutable rejection fingerprints; validation receipts; and per-
resource settlement. Runtime or prose projections reference this evidence and
cannot replace it.

Tool readiness: before implementation dispatch, smoke-test the selected Git
binary's direct object-type, exact tree-lookup, SHA-1 and SHA-256 repository
support; the Python focused-test runner; repository-compatible fitness
dependencies; and exact completion delivery. A command name or prior run is
not readiness evidence.

Retry policy: after the one permitted changed-fingerprint correction, rerun
the smallest invalidated focused cases first and then the entire validation
ladder against the new immutable candidate. Do not rerun or redispatch an
unchanged rejected fingerprint.

Completion criteria: the exact two-path candidate passes the full ladder, a
distinct read-only validator accepts that frozen commit/tree against fixed
criteria, and every implementation/validation resource settles without parent
integration or runtime activation.

### Exact implementation write set

- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/check_private_overlay_preparation.py`
- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_check_private_overlay_preparation.py`

The schema already expresses the structural rule as exactly 40 or 64 lowercase
hex characters. Repository-resident type and existence are evaluator concerns,
so the schema, examples, loop metadata, contracts, hooks, reports, knowledge,
and accepted generation-baton v1 files are read-only during implementation.
If implementation evidence proves that the schema or another owner artifact
must change, stop and replan; do not widen this phase's write set in place.

### Mandatory implementation read set

- `AGENTS.md`
- this plan and the historical private-overlay plan;
- the evaluator, focused tests, schema, and valid/stale examples;
- the accepted generation-baton v1 schema/checker/tests;
- shared-worktree preflight and worktree-settlement checker/tests;
- the shared-worktree coordination contract and operation package;
- the problem/solution ledgers and reusable coordination knowledge;
- the AI execution routing catalog and pre-route workflow resolution.

No prompt body, transcript, private reasoning, secret, terminal handle,
absolute local locator, or runtime-private overlay mapping may enter a tracked
file, fixture, failure message, or committed test artifact.

## The Single Executable Phase

### Phase — Fail Closed On Repository Git Object-Type Confusion

#### Structural identity versus repository semantics

`require_object_id` and the schema continue to answer only the structural
question: is the value exactly 40 or 64 lowercase hexadecimal characters?
They must not infer the repository hash algorithm, object existence, object
type, reachability, path membership, or private-overlay provenance.

For a repository-resident identifier, the evaluator then asks Git for the
exact object's direct type. It must use an unambiguous exact-ID inspection such
as `git cat-file -t <oid>` and classify a non-existent object separately from
an existing object of the wrong type. It must not use a peeling expression as
type proof. Only after direct type validation may commit-to-tree resolution,
ancestry, diff, or exact tree lookup run.

The exact semantic requirements are:

| Declared evidence                                     | Required repository semantics                                                                                        |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `subject.baseCommit`                                  | object exists and direct type is `commit`                                                                            |
| `subject.baseTree`                                    | object exists and direct type is `tree`; the validated base commit resolves to this exact tree                       |
| present base path `baseBlob`                          | object exists and direct type is `blob`; exact lookup in the validated base tree returns that blob and declared mode |
| governing-contract `blob`                             | same exact base-tree blob lookup, then content SHA-256 validation                                                    |
| `reobservation.targetCommit`                          | object exists and direct type is `commit`                                                                            |
| `reobservation.targetTree`                            | object exists and direct type is `tree`; the validated target commit resolves to this exact tree                     |
| present target path-state `blob`                      | object exists and direct type is `blob`; exact target-tree lookup returns that blob and mode                         |
| target governing-contract state `blob`                | same exact target-tree blob lookup, then content SHA-256 validation                                                  |
| a base or target path explicitly declared as `absent` | exact lookup in the validated tree returns no entry                                                                  |

Exact tree lookup must inspect the validated tree object, return the exact
canonical repository-relative path, preserve the raw object type, and reject
a subtree or submodule (`commit`) entry where a blob is required. It must not
silently peel a commit passed as a tree, fall back to `HEAD`, use an
abbreviation, accept a prefix match, or resolve a different path.

#### Private desired post-images

`pathBindings[*].desiredBlob` is not repository-resident evidence. It may be a
content-addressed post-image that exists only in assignment-private scratch or
a private writable Git object directory, while writes to the shared object
database remain prohibited. The evaluator must therefore not require a
`desiredBlob` to exist in the shared repository or call shared-repository
`cat-file` to infer its type.

OID shape alone cannot prove that a private post-image is a Git blob, that its
bytes exist, or which adapter produced it. Those facts remain runtime-private
adapter evidence: the adapter must bind its object-format/hash algorithm,
blob-object derivation, immutable bytes/digest, materialization boundary, and
provenance to a content-free evidence reference. The tracked v1 evaluator can
validate structural shape and supplied boundary/digest evidence only; it keeps
`authorityEffect: none` and `acceptedAsEvidence: false`. If promotion requires
new tracked provenance fields, that is a new schema-version plan, not scope for
this revalidation.

#### Deterministic finding classes and precedence

The implementation binds stable missing-versus-wrong-type families rather than
collapsing both into stale/mismatch prose:

- `*_object_missing`: the full structurally valid ID is not present in the
  selected repository;
- `*_object_wrong_type`: the object exists, but its direct Git type is not the
  declared `commit`, `tree`, or `blob`;
- `*_tree_mismatch`: validated commit and validated declared tree differ;
- `*_tree_entry_missing`, `*_tree_entry_wrong_type`, and
  `*_tree_entry_mismatch`: exact path lookup is absent, has the wrong entry
  type, or disagrees with the declared object/mode.

The prefix identifies `base_commit`, `base_tree`, `base_path`,
`base_contract`, `target_commit`, `target_tree`, `target_path`, or
`target_contract`. Findings name only the bounded evidence role and safe
identifier context; they do not expose local paths or runtime-private values.

Within each object role, precedence is missing object, wrong direct type,
commit/tree mismatch where applicable, exact tree-entry absence, wrong entry
type, then object/mode mismatch. Canonically sorted paths and contracts are
checked in order, and the first deterministic failure closes the report.

The existing outer fail-closed order remains intact: closed structure and
privacy; compatibility/correction/binding/digest; base object semantics;
forbidden effects, materialization, and lifecycle; then operation-specific
facts. For `reobserve` and `promote`, writer settlement and owner-known gates
remain first, followed by target object semantics before target
classification. Consequently:

- `preparation_candidate` and `review_matches_overlay` require valid base
  commit/tree/path/contract semantics;
- `no_op`, `fast_forward`, `three_way_rebase`, or another positive
  re-observation requires valid base and target semantics;
- `promotion_candidate` inherits the complete re-observation validation and
  cannot bypass it with a supplied review or generation claim.

Missing and wrong-type object findings are fail-closed evidence. They do not
fall through to a positive result, become a private desired-object check, or
consume the phase correction budget by themselves.

#### SHA-1 and SHA-256 compatibility

The evaluator must delegate object parsing and type inspection to Git and must
not hard-code SHA-1 byte layout. Tests create isolated repositories in both
`sha1` and `sha256` object formats, derive repository and private desired IDs
through that repository's Git implementation, and prove the same semantic
matrix. A 40- or 64-hex value can pass structural validation in either format;
if it is not present in the selected repository, the semantic result is
`*_object_missing`, not a length or wrong-type finding.

Private desired-object tests compute an ID without writing the object to the
shared database, confirm that shared lookup cannot find it, and still preserve
the unchanged valid `preparation_candidate` behavior. Existing valid packets
and report-only/non-authority outputs must remain unchanged.

#### Adversarial test contract

Focused tests must cover at least:

- the reproduced tree-as-`subject.baseCommit` defect;
- commit-as-base-tree, blob-as-base-commit, and blob-as-base-tree;
- missing exact-length 40- and 64-hex base commit/tree IDs;
- wrong-type or missing repository-resident base path and governing-contract
  blob declarations, including tree/submodule entry rejection;
- target tree-as-commit, commit-as-tree, blob-as-commit, blob-as-tree, direct
  target commit/tree swaps, and missing exact-length target IDs;
- wrong-type or missing target path-state and target governing-contract blobs;
- commit-to-tree mismatch after both direct types validate;
- fail-closed precedence for prepare, reobserve, review, and promote so no
  positive report survives a relevant repository object failure;
- unchanged valid SHA-1 and SHA-256 repository cases; and
- a structurally valid private `desiredBlob` absent from the shared object
  database that remains accepted for report-only preparation.

Tests must assert both decision and finding code. They must not weaken existing
structural-length, privacy, materialization, lifecycle, correction, review,
promotion, compatibility, or non-authority cases.

#### Correction, rejection, and stop policy

The normalized new-phase rejection fingerprint binds the phase/plan revision,
exact candidate commit/tree, failed invariant and operation, object role,
observed existence/type, expected type, evaluator/test revisions, fixed
criteria, and exact write-set digest.

At most one correction is allowed for this new phase, and only when independent
feedback produces a fingerprint different from the rejected new-phase
candidate while criteria and scope remain fixed. The correction is a new
commit/tree and immutable review subject; it never amends or replaces the
rejected candidate. The two historical fingerprints above do not consume the
new phase's correction budget, but they remain closed predecessor evidence.

Stop and return to replan or the named owner when:

- the same new-phase rejection fingerprint repeats;
- the independent validator rejects the initial candidate and then rejects
  the one permitted correction, regardless of fingerprint;
- criteria, schema, operation surface, public contract, owner, or exact
  implementation write set must change;
- Git cannot provide deterministic direct type or exact tree-entry evidence;
- a required SHA-1 or SHA-256 repository case cannot be evaluated;
- validator independence, candidate identity, worktree ownership, completion
  delivery, or resource settlement is missing or conflicting;
- the parent target or governing contracts drift toward integration; or
- any request attempts runtime activation, shared-object writes, path-lease or
  baton effects, disjoint live writers, parent mutation, integration, push, or
  external delivery.

An unchanged external blocker permits observation and settlement only; it does
not create an equivalent Task or consume correction budget. A materially
changed blocker permits reassessment, not automatic retry.

#### Validation commands

The implementation writer runs the smallest focused ladder first, then the
unchanged owner-package and repository gates:

```sh
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_check_private_overlay_preparation.py
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_check_generation_fenced_write_baton.py
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_shared_worktree_preflight.py
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_worktree_settlement.py
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agent-loop/operation/shared-worktree-coordination --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/agent-operation/worktree-request-coordination --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/report/worktree-request-coordination --strict
python3 artifacts/loop-architecture/scripts/review_plan_readiness.py docs/plan/agent-operation/worktree-request-coordination/private-overlay-git-object-type-revalidation-plan.md --format json
node governance/documentation/artifact-knowledge-fitness.mjs
node governance/environment/env-secret-boundary-fitness.mjs
git diff --check
npm run fitness
```

Run the central fitness command only with repository-compatible dependencies.
If a wrapper or Turbo cannot resolve that dependency tree, record the exact
command, exit status, and missing tool/module; do not report the gate as
passing or substitute an unrelated check. Tests and fitness prove deterministic
evaluation only, not private adapter provenance, shared-object immutability,
runtime interception, atomic promotion, integration, or activation.

#### Exact candidate freeze and independent validation

After author validation, the single writer commits exactly the two
implementation paths in one atomic candidate. The freeze record binds:

- the accepted base commit/tree and dirty-manifest digest;
- candidate commit and candidate tree;
- exact two-path diff and each before/after blob;
- evaluator/test content digests and validation commands/results;
- active repository object format plus SHA-1/SHA-256 fixture results;
- unchanged schema blob, historical-plan blob, accepted generation-baton v1
  blobs, criteria digest, and both historical rejection fingerprints; and
- writer claim release, generated-output settlement, and delivery receipt.

The independent validator is read-only and starts from that exact frozen
commit/tree. It may inspect source and run checks but cannot edit, repair,
format with write mode, stage, commit, amend, rebase, integrate, push, activate,
or accept on behalf of the owner. It verifies the exact write set, the
adversarial matrix, finding precedence, unchanged schema/baton files,
SHA-1/SHA-256 behavior, privacy, non-authority outputs, and task-root resource
settlement. Any source mutation makes the validator ineligible and requires a
new writer-owned candidate.

#### Completion, successor, and rollback

The phase completes only when one exact candidate commit/tree:

- changes exactly the evaluator and focused-test paths;
- implements every repository object-type and exact tree-lookup invariant;
- passes the full validation ladder with any environment limitation recorded;
- is accepted by a distinct read-only validator against fixed criteria;
- preserves schema, examples, loop metadata, contracts, hooks, accepted baton
  v1 files, runtime/source modules, root config, reports, knowledge, plans, and
  parent surfaces byte-for-byte; and
- leaves every writer/validator claim, process, generated effect, cache,
  worktree resource, and completion delivery settled or under an explicit
  retained-owner receipt.

Completion retains a report-only candidate. A successor for integration,
runtime adapter validation, schema evolution, activation, or path-lease work
requires a separately selected plan and authority decision after fresh parent
settlement. Worker completion, a passing checker, a commit, or validator
acceptance does not select that successor.

Rollback preserves every immutable candidate and rejection record, then uses a
separately owned additive correction or revert that restores only the two
implementation paths to their `c92906a` blobs. Do not reset, amend, rebase,
delete evidence, mutate the parent, or rewrite the historical plan as rollback.

## Explicit Non-Authority Boundary

This plan, the planned evaluator changes, tests, object-type findings, and
independent review are decision support only. They do not prove private
desired-object provenance, write an object, materialize an overlay, acquire a
baton or path lease, authorize a writer, accept or integrate a candidate,
change a Git ref, settle the dirty parent, push, deliver externally, or
activate a runtime control. Every stronger effect remains closed until its own
owner, capability, effect, validation, settlement, and acceptance decisions
are fresh and explicit.
