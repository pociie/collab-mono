# Phase 70: Evaluation, Promotion, And Retirement

- Phase ID: `phase-70-evaluation-promotion-and-retirement`
- Plan status: `planned`
- Plan ref: `../00-roadmap.md`
- Phase revision: `3`
- Predecessor phase: `phase-60-runtime-parity-and-operating-handoff`
- Successor phase: `none`
- Authority effect: `none`
- Owner: `@judangs:bootstrap-domain-steward`
- Canonical state ref: `.collab/memory/loop-architecture-artifact-governance-refactor/phase-70-evaluation-promotion-and-retirement.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `1`
- Phase rejection limit: `1`

## Purpose

Produce one bounded, artifact-only final evaluation candidate and one separate
recommendation report for the Loop Architecture artifact-governance refactor.
The evaluation is deterministic, offline, and report-only. It evaluates the
accepted artifact qualification boundary, including all 14 architecture
domains, 112 material-rule candidates, and 13 context-map edge candidates,
without querying or changing a product runtime or provider.

This phase preserves correctness and evidence before speed. A valid evaluation
or recommendation grants no runtime readiness, approval, acceptance,
settlement, promotion, retirement, delivery, or destructive effect. Actual
promotion, activation, retirement, phase transition, and roadmap completion
remain separately owned decisions.

## Entry Gate

Plan revision 3 authoring is admitted only for the one-file plan scope by the
`@judangs:bootstrap-domain-steward` approval, the supplied
`allow_current_writer` worktree-settlement decision, and the already resolved
`long_time_orchestration` route with `complex_task` secondary. That routing
selects one serialized plan writer, one later serialized
implementation/evaluation writer, and one later independent validator; it has
no authority effect. This plan-only candidate starts from commit
`5a4a3f9824d25fa771d332832498232352dcbf8c`, tree
`7a95c44441b0113937d816275a9a356a2df059b2`, and Phase 70 revision-2 raw
document digest
`sha256:2f81737edf54fe8e721b73467281d1e7e571aa975a94452db1699b8138881324`.
Any different parent, tree, instruction revision, owner decision, settlement
decision, or plan-write scope invalidates this authoring attempt.

Later Phase 70 execution requires a digest-bound transition showing Phase 60
accepted or explicitly superseded, exact accepted Phase 00 through Phase 60
evidence refs, a frozen artifact candidate, a current runtime-hold record, one
implementation writer, one author-separated validator, a clean task-root
integration base, and an `execute_now` instruction-admission decision for the
artifact-only scope. Runtime/provider/live evidence is known unavailable for
this contract and is not an entry prerequisite for offline evaluation; it must
remain typed unavailable and block every affected promotion or retirement
recommendation. No Git, Orca, file, terminal, Task, worker, or commit state may
be used to infer any missing entry fact.

## Inputs And Evidence

Freeze every input by portable ref, raw digest, semantic/internal digest when
defined, source commit/tree, and applicability before the later writer starts:

- Phase 00 baseline inventory, material-rule extraction, coverage matrices,
  deprecated-root inventory, and optimization measurements;
- Phase 05 domain/context-map qualification, including the artifact-only
  boundary, the 14-domain catalog, the 112-rule population, the 13-edge
  population, and every accepted owner or deferment disposition;
- Phase 10 rule/responsibility, admission, conformance, consumer, owner, and
  non-enforcement records;
- Phase 20 operation-order graph, lifecycle mappings, source invalidation
  closure, and full/change-scoped equivalence evidence;
- Phase 30 progressive-disclosure routes, owner-terminal closure, exclusions,
  and default-context measurements;
- Phase 40 Knowledge Projection, Execution Context, prompt-contract,
  omission/conflict/privacy, and typed-unavailable records, without prompt
  bodies, transcripts, private reasoning, credentials, or runtime handles;
- Phase 50 migration, compatibility, consumer, relocation, no-dual-write, and
  deprecated-root records;
- Phase 55 checker-execution model, tool-adapter qualification, operation
  binding, exact-runtime evidence, and unsupported/fallback dispositions;
- Phase 60 revision-6 runtime-parity candidate, independent validation,
  immutable handoff, typed live-evidence limitations, and the preserved
  runtime hold;
- `architecture-domain-research-contract` catalog, semantic IR, evaluation
  corpus, checkers, and fixtures. The current tracked raw semantic-IR candidate
  digest is
  `sha256:97305d8244bb8148a8722bbd8567cb280f03ef7aa7e0b8a4ee4587e45f82bbbf`,
  its declared internal digest is
  `sha256:33dc4e18e10545bf74dae5ed40bf664e1d1b7368de21120cebc66719317756b1`,
  and the current catalog raw digest is
  `sha256:8e94964c070bac13da8062e316a85bf8023b9aee3134849716a012137067f36e`;
- `engineering-optimization-contract` baseline, criterion, checker-execution,
  and deprecated-root contracts as read-only composed evidence;
- `operational-observability-contract` Phase 60 example at raw digest
  `sha256:3d07d97aca0a75ab6e673e5ef856a80aceafadcc10fbfdf64cf6858f679d8c53`;
- AI execution routing policy catalog at raw digest
  `sha256:b2781604df7153365f6fdb0dfefe40cb41190f8a6243155b88b4e17237e5be57`;
- exact later-attempt instruction, base commit/tree, clean status, path
  allowlist, Node/Python versions, fixture seed, package-lock digest, and
  writer/validator settlement receipts.

Earlier phase plan prose is evidence of its contract, not evidence that the
phase ran or was accepted. The later writer must consume the corresponding
immutable candidate, validation, transition, and settlement records or emit a
typed `input_unavailable`/`input_conflicting` result. It must not invent live
facts or reconstruct acceptance from repository state.

## Owned Scope

- an additive Phase 70 final-evaluation record in the existing
  `architecture-domain-research-contract` package;
- exact per-domain, per-rule, and per-edge qualification/evaluation rows;
- deterministic Tier-0 and covering-array fixtures and their coverage proof;
- bounded correctness, semantic-equivalence, complexity, resource, and
  cold/warm optimization evidence;
- one immutable evaluation report and one logically separate recommendation
  report;
- typed limitations and blockers for all missing runtime/provider/live facts;
- local candidate identity, independent validation, and resource-settlement
  evidence.

`architecture-domain-research-contract` is the correct semantic owner because
it already owns the 14-domain catalog, 112-rule semantic IR, 13-edge context
map, evaluation-corpus contract, deterministic checker, and report-only
promotion boundary. Phase 70 extends that contract additively; it must not
create a second `phase-70-*` package or duplicate those populations.
`engineering-optimization-contract`, `operational-observability-contract`,
Phase 55 tool-adapter records, and Phase 60 runtime-parity records remain
read-only composed inputs owned by their existing packages. A discovered
schema gap in one of those owners stops and replans the affected slice rather
than authorizing cross-owner edits.

### Exact Tracked Implementation Allowlist

The later implementation writer may change or create only the following seven
tracked files, and its candidate manifest must equal the changed subset of this
finite list:

1. `artifacts/loop-architecture/package/architecture-domain-research-contract/README.md`
2. `artifacts/loop-architecture/package/architecture-domain-research-contract/schemas/artifact-governance-final-evaluation.schema.json`
3. `artifacts/loop-architecture/package/architecture-domain-research-contract/vocabularies/artifact-governance-final-evaluation-factor-catalog.json`
4. `artifacts/loop-architecture/package/architecture-domain-research-contract/fixtures/artifact-governance-final-evaluation-fixtures.json`
5. `artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-governance-final-evaluation.phase-70.example.json`
6. `artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_artifact_governance_final_evaluation.cjs`
7. `artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/test_check_artifact_governance_final_evaluation.cjs`

The writer must not modify the existing catalog, semantic IR, Phase 00-60
records, other schemas/checkers/examples, root manifests, dependency files,
lockfiles, runtime source, provider adapters, docs, plans, governance, or
`.collab/**`. The seven-file design is additive: README routes to one new
closed schema, one finite factor catalog, one fixture corpus, one checked
example, one dependency-free package checker, and one test file. No new npm
dependency or package is admitted.

### Exact Generated Output Paths

After the tracked candidate is committed, the coordinator—not the source
writer—may materialize only these immutable local outputs for attempt 1:

1. `.collab/artifacts/loop-architecture-artifact-governance-refactor/phase-70/attempt-1/candidate-manifest.json`
2. `.collab/artifacts/loop-architecture-artifact-governance-refactor/phase-70/attempt-1/evaluation-report.json`
3. `.collab/artifacts/loop-architecture-artifact-governance-refactor/phase-70/attempt-1/recommendation-report.json`
4. `.collab/artifacts/loop-architecture-artifact-governance-refactor/phase-70/attempt-1/independent-validation-report.json`
5. `.collab/artifacts/loop-architecture-artifact-governance-refactor/phase-70/attempt-1/settlement-report.json`

The example is a deterministic contract fixture, not a mutable run report.
Detailed generated results belong only in the five paths above. The phase
document retains concise normative rules and portable refs; generated tables,
metrics, findings, transcripts, or mutable state must not be written under
`docs/architecture/**` or `docs/plan/**`.

## Non-Scope

No live prompt ingress, Agent Runtime, Chat Gateway, provider, network,
deployment, production, runtime ledger, effective-route, hold-release,
promotion, retirement, deletion, push, pull request, or external delivery is
in scope. No threshold is inferred from historical numbers, no report accepts
its own candidate, and no low-use/stale-looking path is retirement evidence.

The implementation writer cannot change canonical phase state, accept Phase
70, mark the roadmap complete, select or clear a phase, integrate to another
branch, delete either deprecated root, retire a consumer, or recreate a legacy
surface. External delivery is fixed to `false` for every Phase 70 output.

## Allowed Task Kinds

- the current one-time `phase_plan_writer` Task over exactly this document;
- after plan acceptance and settlement, one serialized
  `artifact_evaluation_writer` Task over the exact seven-file allowlist;
- after the writer commits and settles, one
  `independent_no_write_validator` Task, performed by an identity that did not
  author the plan or implementation, against the exact immutable candidate;
- after validation and settlement, one coordinator-owned
  `transition_recommendation_only` step that may write the five local generated
  outputs but cannot mutate canonical phase state.

No parallel writer, correction Task, runtime observer, provider probe,
promotion Task, retirement Task, delivery Task, or destructive-cleanup Task is
allowed. A changed external-blocker digest may permit only a separately
authorized `blocker_reassessment`; it is not part of this artifact-only
attempt.

## Execution Contract

1. Freeze the exact plan revision, input refs/digests, source base, runtime
   hold, package-lock digest, factor catalog, stable seed, path allowlist, and
   instruction revision in the attempt fingerprint.
2. Prove the semantic-IR population is exactly 14 domains, 112 material rules,
   and 13 context-map edges; reject duplicates, omissions, additions, stale
   digests, aggregate-only coverage, and replacement IDs.
3. Produce exactly one evaluation row per domain ID, rule ID, and edge ID.
   Every row binds its exact source/disposition digest and either an accepted
   owner ref or one explicit deferment ref with reason, non-enforcement
   boundary, reassessment owner, wake condition, and invalidation condition.
4. Preserve the approved `artifacts_only` qualification boundary. An owner-
   pending or deferred row may be structurally evaluated but is not eligible
   for affected promotion; directory, artifact role, generated view, checker,
   provider, or runtime layer cannot substitute as semantic owner.
5. Run Tier-0 exhaustive positive and negative fixtures for authorization,
   least privilege, privacy/secret retention, semantic identity and closure,
   evidence integrity, destructive retirement/deletion, rollback/recreation,
   and recoverability. Any Tier-0 failure rejects the candidate.
6. For remaining interactions, generate a deterministic pairwise covering
   array. Raise only the specifically risk-tagged factor subsets to bounded
   3-way coverage. Use seed `phase70-r3-covering-array-v1`, lexicographically
   sorted factor/level IDs, deterministic tie-breaking, and checked fixture
   digests; never materialize or require the full Cartesian product.
7. Add targeted cases for known Phase 00-60 findings: duplicate and hidden
   rules, missing owner/translation/consumer, context omission and injection,
   stale projections, tool/capability/readback failure, lifecycle divergence,
   `causationId`-only attribution, unavailable joins, deprecated-root
   recreation, directory-complete but semantically partial migration,
   compatibility mistaken for activation, and generated-view authority.
8. Prove progressive-disclosure closure separately for files, rules, domains,
   edges, contracts, owners, limitations, and runtime consumers. Each route
   must terminate at an exact canonical owner or typed unavailable/deferred
   result without loading exhaustive history or runtime-private data by
   default.
9. Compare baseline and candidate cold and warm measurements only when the
   exact objective, inputs, candidate, command, tool/runtime revision,
   platform, condition, repetitions, and units are comparable. Otherwise emit
   `measurement_unavailable` with the missing joins and suppress every delta,
   speedup, efficiency, and promotion claim for that measurement.
10. Compute findings, coverage, and metrics deterministically; keep evaluation
    and recommendation artifacts distinct; commit the tracked candidate; then
    freeze commit, tree, full-index patch digest, stable patch ID, file
    manifest, example digest, and checker report digest.
11. Run the author-separated validator read-only against that exact candidate.
    The validator may accept the candidate as report-only evidence or reject
    it; it may not repair, promote, retire, integrate, deliver, or transition.
12. Generate local outputs only after writer and validator settlement. Keep
    `runtime_hold_preserved: true`, `externalDelivery: false`, and
    `authorityEffect: none` in every output.

## Evaluation Coverage And Optimization Contract

The finite factor catalog may contain at most 12 factors and 16 levels per
factor. Covering strength is exactly 2 by default and at most 3 for enumerated
risk-tagged subsets. Tier-0 fixtures, targeted regression fixtures, and
generated covering rows together may contain at most 512 cases. The schema may
have at most 32 top-level properties, 256 declared properties across its
reachable `$defs`, nesting depth 16, and a 2 MiB checked example. These are
mechanism safety budgets, not quality or promotion thresholds; any required
meaning that does not fit stops for replan rather than being omitted.

The checker must use bounded keyed joins over the exact 14 + 112 + 13 identity
population and the at-most-512 case set. It must parse each immutable JSON input
once per raw digest, compile/index each schema or identity population once,
reuse canonical digests, preserve deterministic ID/finding order, and avoid
unbounded joins, directory scans, recursion, retries, subprocess creation, or
in-memory Cartesian expansion. Evaluation work must be bounded by
`O(D + R + E + C + J)` keyed validation plus the declared bounded covering-
array search; report the observed counts, wall/CPU/RSS, parse/index/hash counts,
maximum resident rows, and algorithm version. Stream report rows or otherwise
prove the 2 MiB/512-case memory boundary when material.

Full and change-scoped evaluation must be semantically equivalent for the
affected closure: same normalized findings, dispositions, coverage gaps,
ordering, and nonzero exit semantics. A cache key includes schema, catalog,
semantic IR, factor catalog, fixture, objective, phase, source, and checker
digests. Current authority, provider capability, effect, worktree ownership,
validation, and settlement observations are never cached. Invalidation drift,
missing complexity evidence, budget overflow, nondeterminism, or semantic
inequivalence rejects the candidate.

Cold and warm results remain separate. Warm measurement uses one declared
unmeasured preparation pass; cold does not claim operating-system cache flush.
Compare accepted-outcome quality, false positives/negatives, file/property/
payload/context size, route hops, wall/CPU/RSS, process/parse/index/hash count,
invalidation accuracy, evaluation-case coverage, shifted cost, operator burden,
maintenance, rollback, and recreation effort only when both conditions are
available and comparable. Correctness, authority, privacy, semantic closure,
evidence integrity, and recoverability are non-compensatory and precede every
speed or size observation.

## Recommendation And Effect Boundary

The evaluation report records facts, coverage, findings, unavailable evidence,
and checker status. The separate recommendation report may classify each
bounded control or surface only as `retain_report_only`, `revise`, `reject`,
`promotion_candidate`, `retirement_candidate`, or `blocked_unavailable`.
Recommendation classification is neither acceptance nor an effect.

`promotion_candidate` additionally requires no Tier-0 failure, exact owner,
scope, evidence, expiry/review cadence, observability, rollback, independent
validation, and a separately named promotion decision owner. Runtime/provider
evidence unavailable under this phase forces every runtime-affecting item to
`blocked_unavailable` or `retain_report_only`; it cannot be replaced by an
offline fixture.

`retirement_candidate` additionally requires an exact consumer inventory with
zero unresolved or unknown consumers, semantic-owner approval ref, target
reachability/readback, compatible replacement or explicit non-retention,
rollback and recreation ref, preservation window, and terminal settlement of
every affected worker, resource, branch, worktree, delivery, and runtime axis.
This phase performs no deletion or retirement. Missing any conjunct yields
`blocked_unavailable` or `revise`, never destructive cleanup.

## Observation

Observation is limited to checked-in artifacts, immutable Phase 00-60 records,
local Git object reads for exact candidate identity, deterministic checker
output, and sanitized local validation/settlement refs. Runtime/provider/live
promotion evidence, runtime readiness, effective enforcement, provider
readback, delivery, production reachability, and runtime-owner acceptance are
typed unavailable or blocked.

Every observation distinguishes fact, inference, recommendation, decision,
and effect. Unknown is not zero; activity is not value; a fixture is not a live
consumer; a passing checker is not runtime enforcement; and a commit, Task,
terminal, worker completion, Orca projection, Git reachability, file presence,
or local report is not approval, acceptance, settlement, promotion,
retirement, integration, or delivery evidence.

## Attempt Identity And Mutation Sentinels

The attempt fingerprint is the canonical SHA-256 of the objective/phase
revision, accepted plan digest, base commit/tree, every input ref/digest,
runtime-hold ref/digest, instruction digest, writer identity, seven-path
allowlist digest, factor catalog/fixture/seed digest, package-lock digest, tool
versions, and external-blocker digest. Only one non-empty fingerprint may
activate in revision 3.

The candidate manifest records:

- full candidate commit, tree, and parent commit;
- raw SHA-256 for every changed file and the checked example;
- raw SHA-256 of `git diff --full-index --binary <parent> <candidate> --` over
  the exact allowlist;
- the output of `git diff <parent> <candidate> -- <allowlist> | git patch-id --stable`;
- exact changed, added, deleted, renamed, untracked, ignored generated, and
  staged path sets;
- package-lock raw digest before and after validation;
- stable fixture seed, coverage strength, case-set digest, normalized finding
  digest, and full/change equivalence result.

Before writer activation, before commit, after commit, after validation, and
before local output generation, assert that the changed tracked path set is a
subset of the seven exact paths, that there are no other untracked files, that
the lockfile raw digest remains
`sha256:e4258e240246640c1030143d86f49a2e0666bd5979ef87f0c050834ab39dbdd6`,
and that all excluded input digests remain unchanged. Any mutation outside the
allowlist, any lockfile drift, any generated source outside the five declared
local outputs, or any read-only-validator mutation rejects the candidate and
stops; do not restore, regenerate, or clean it within this phase.

## Completion Contract

The tracked implementation candidate is `acceptedAsEvidence: true` only when
all of the following conjuncts hold against one exact candidate:

- the schema, factor catalog, fixtures, example, checker, and tests are closed,
  deterministic, digest-bound, and within every mechanism budget;
- the population is exactly 14 domains, 112 rules, and 13 edges, with exactly
  one row per identity and no aggregate substitution;
- every population row preserves the approved artifact-only boundary and an
  exact accepted-owner or complete deferment disposition;
- Tier-0 coverage is exhaustive for the defined positive/negative boundary
  fixtures and every Tier-0 oracle passes;
- remaining interactions meet deterministic pairwise coverage and every
  enumerated risk subset meets bounded 3-way coverage, with uncovered or
  excluded interactions explicit;
- full/change-scoped results are semantically equivalent and stable across two
  no-write passes;
- progressive-disclosure owner-terminal closure passes independently for each
  required coverage dimension;
- comparable cold/warm measurements are present or individually typed
  unavailable without a numeric or efficiency claim;
- complexity, budget, parse-once/index-once, digest reuse, deterministic
  ordering, bounded-memory, shifted-cost, maintenance, rollback, and
  recreation evidence is explicit;
- every runtime/provider/live fact remains exact or typed unavailable, the
  runtime hold is preserved, and external delivery is false;
- the candidate identity, independent no-write validation, and exact
  phase-resource settlement are complete.

`acceptedAsEvidence: true` accepts only the offline report-only evaluation
artifact. It does not accept a recommendation, Phase 70, the roadmap, a
runtime, a promotion, a retirement, an integration, a delivery, or a lifecycle
transition.

## Stop Conditions

Stop before another write or Task on input/source/owner/phase/hold drift,
population mismatch, owner/deferment loss, semantic or progressive-route gap,
Tier-0 failure, nondeterminism, full/change inequivalence, privacy exposure,
unbounded scan/join/retry/recursion/process behavior, mechanism-budget overflow,
incomparable measurement presented as a delta, missing shifted cost, inferred
quality/promotion threshold, excluded-path mutation, lockfile drift, validator
mutation, unsettled resource, or any request for live runtime/provider access,
promotion, retirement, deletion, integration, push, pull request, or delivery.

One rejection exhausts Phase 70 revision 3. The same or materially changed
failure does not authorize correction inside this revision; preserve the
candidate and route to replan/HITL.

## HITL Conditions

Return to `@judangs:bootstrap-domain-steward` or the separately named material
owner for any rejection, owner/deferment conflict, missing retirement consumer,
requested runtime/provider observation, proposed hold release, promotion or
retirement effect, destructive deletion, changed acceptance threshold,
external delivery, source-scope expansion, package-owner conflict, blocker
reassessment, or canonical phase/roadmap transition.

HITL approval must bind the exact candidate and decision scope. It cannot make
malformed evidence valid, create runtime/provider facts, or answer for a
different owner. Promotion, retirement, runtime-hold release, and final roadmap
completion each require their own authority even if one human holds several
roles.

## Worker Settlement

The plan writer commits only this document and settles before any implementation
writer starts. The implementation writer commits the exact seven-path
candidate and settles before the independent validator starts. The validator
is read-only and author-separated; it reports against the exact commit/tree,
full-index patch digest, stable patch ID, manifest, and checker output, then
settles before local reports or any transition recommendation are produced.

Every Phase 70 Task and Dispatch must bind the exact phase ID, revision, and
fingerprint. Every owned terminal/worktree/resource must be terminally released
or explicitly retained by exact owner, reason, wake condition, and settlement
receipt. Run-wide Task totals, raw retained-worker counts, terminal absence,
`worker_done`, Git state, or Orca state are not settlement. Unknown release,
unbound live worker, mutable validator output, dirty integration path, or
projection disagreement keeps the phase from transition.

Local integration is serialized and fast-forward-only onto the exact accepted
task-root integration base after independent validation and settlement. Re-read
the base commit/tree immediately before `git merge --ff-only`; any drift stops
integration. No push, pull request, remote ref update, merge to an external
branch, or external delivery is authorized.

## Validation

Plan revision 3 validation is exact and non-writing:

```sh
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/check_phase_plan_documents.py docs/plan/agent-operation/loop-architecture-artifact-governance-refactor --pretty
python3 - <<'PY'
import json, subprocess
phase = "70-evaluation-promotion-and-retirement.md"
command = ["python3", "artifacts/loop-architecture/package/harness-phase-contract/scripts/check_phase_plan_documents.py", "docs/plan/agent-operation/loop-architecture-artifact-governance-refactor"]
result = subprocess.run(command, check=False, capture_output=True, text=True)
report = json.loads(result.stdout)
phase_findings = [finding for finding in report["findings"] if phase in finding["reason"]]
print({"totalFindings": len(report["findings"]), "phase70Findings": len(phase_findings)})
assert len(phase_findings) == 0
PY
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/70-evaluation-promotion-and-retirement.md
PATH=/Users/judangs/.nvm/versions/node/v22.22.0/bin:$PATH npx prettier --check --no-config --no-editorconfig docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/70-evaluation-promotion-and-retirement.md
git diff --check
test "$(git diff --name-only)" = "docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/70-evaluation-promotion-and-retirement.md"
test -z "$(git diff --name-only --cached)"
test -z "$(git ls-files --others --exclude-standard)"
test "$(shasum -a 256 package-lock.json | awk '{print $1}')" = e4258e240246640c1030143d86f49a2e0666bd5979ef87f0c050834ab39dbdd6
git diff --exit-code -- package-lock.json
```

The first phase-plan command is expected to exit nonzero while historical
non-Phase-70 findings remain; report its total honestly. The second command is
the Phase-70 acceptance assertion and must report zero Phase 70 findings.

The later implementation writer and independent validator run exactly this
additional ladder under repository Node `22.22.0`:

```sh
PATH=/Users/judangs/.nvm/versions/node/v22.22.0/bin:$PATH node --test artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/test_check_artifact_governance_final_evaluation.cjs
PATH=/Users/judangs/.nvm/versions/node/v22.22.0/bin:$PATH node artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_artifact_governance_final_evaluation.cjs --input artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-governance-final-evaluation.phase-70.example.json --pretty
PATH=/Users/judangs/.nvm/versions/node/v22.22.0/bin:$PATH node artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_semantic_ir.cjs --pretty artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json
PATH=/Users/judangs/.nvm/versions/node/v22.22.0/bin:$PATH node --test artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/test_check_architecture_domain_*.cjs
PATH=/Users/judangs/.nvm/versions/node/v22.22.0/bin:$PATH node artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_research_fitness.cjs --pretty
PATH=/Users/judangs/.nvm/versions/node/v22.22.0/bin:$PATH node artifacts/loop-architecture/package/engineering-optimization-contract/scripts/check_artifact_governance_baseline.cjs --input artifacts/loop-architecture/package/engineering-optimization-contract/examples/artifact-governance-baseline.example.json --pretty
PATH=/Users/judangs/.nvm/versions/node/v22.22.0/bin:$PATH node artifacts/loop-architecture/package/engineering-optimization-contract/scripts/check_deprecated_artifact_roots.cjs --pretty
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/check_runtime_parity_observation.py --input artifacts/loop-architecture/package/operational-observability-contract/examples/runtime-parity-observation.phase-60.example.json --format markdown --strict
PATH=/Users/judangs/.nvm/versions/node/v22.22.0/bin:$PATH npx prettier --check --no-config --no-editorconfig artifacts/loop-architecture/package/architecture-domain-research-contract/README.md artifacts/loop-architecture/package/architecture-domain-research-contract/schemas/artifact-governance-final-evaluation.schema.json artifacts/loop-architecture/package/architecture-domain-research-contract/vocabularies/artifact-governance-final-evaluation-factor-catalog.json artifacts/loop-architecture/package/architecture-domain-research-contract/fixtures/artifact-governance-final-evaluation-fixtures.json artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-governance-final-evaluation.phase-70.example.json artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_artifact_governance_final_evaluation.cjs artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/test_check_artifact_governance_final_evaluation.cjs
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/loop-architecture/package/architecture-domain-research-contract/README.md
git diff --check
PATH=/Users/judangs/.nvm/versions/node/v22.22.0/bin:$PATH npm run fitness -- --no-cache
test "$(shasum -a 256 package-lock.json | awk '{print $1}')" = e4258e240246640c1030143d86f49a2e0666bd5979ef87f0c050834ab39dbdd6
git diff --exit-code -- package-lock.json
```

The later writer must run two identical no-write checker/test passes after the
candidate is frozen, compare their normalized reports byte-for-byte, and record
all skipped or unavailable measurements. The validator repeats the entire
ladder from the immutable candidate and asserts the exact path/lockfile
sentinels; it does not reuse the writer's success as validation evidence.

## Retry And Replan

Revision 3 admits one plan-writer attempt, then one implementation/evaluation
writer attempt and one independent validation attempt. Default retry and
rejection limits are both one, and no correction is admitted after rejection.
The metadata `Same-fingerprint retry limit: 1` is a checker-compatible positive
bound, not permission to repeat a rejected fingerprint.

Any rejection, materially changed fingerprint, unchanged external blocker,
input drift, scope growth, or missing required evidence routes to a new phase
revision and explicit owner/HITL decision. Do not create an equivalent Task.
A changed external-blocker digest permits one separately selected read-only
reassessment, not implementation retry, promotion, or retirement.

## Blocked External Policy

Runtime/provider/live promotion evidence is unavailable by contract. Record
the exact unavailable kind, owning external surface, last observed evidence
digest when one exists, limitation, wake condition, reassessment owner, and
blocker digest. Keep the runtime hold in force and every affected disposition
`blocked_unavailable` or `retain_report_only`.

An unchanged blocker digest permits no new Task and cannot be normalized into
readiness. A changed digest permits only owner-authorized reassessment. Offline
artifact evaluation may complete independently, but no live pilot, provider
call, runtime Task, hold release, promotion, retirement, delivery, or roadmap-
completion claim follows from it.

## Transition And Successor

There is no successor phase. The recommendation report may propose a terminal
artifact-only disposition, but neither it nor `acceptedAsEvidence: true`
changes canonical state. A separate authorized transition owner must validate
a `phase-transition-record/v2` against the exact canonical snapshot and record
HITL disposition, predecessor status, candidate/validation identities,
runtime-hold and external-blocker facts, integration requirement, and complete
resource settlement.

If live evidence or another required conjunct remains unavailable, the only
valid affected phase decision is `block_external` or `stay`; do not clear the
selected phase or mark the roadmap completed. Only an authorized final
completion transition may set every phase to `completed` or `superseded`, set
the roadmap to `completed`, and leave no selected phase. It must not infer
acceptance, integration, promotion, retirement, delivery, or settlement from
this plan, the reports, Git, Orca, or files.

## Rollback

Revert only the exact seven-path additive evaluation candidate through the
separately authorized source-control owner. Preserve immutable evaluation,
recommendation, validation, rejection, unavailable, and settlement evidence.
Do not delete or rewrite historical evidence, retired-root relocation history,
runtime state, provider state, phase state, or the runtime hold.

An actual later promotion or retirement decision must name its own rollback or
recreation procedure, owner, tested target, observation window, and invalidation
conditions. This Phase 70 candidate neither executes nor proves that procedure.

## Evidence

Retain portable refs/digests for the Phase 00-60 input set, artifact-only
qualification approval, 14/112/13 population and owner/deferment coverage,
Tier-0 and covering-array cases, stable seed/fixture digest, uncovered
interactions, progressive-route closure, normalized findings, cold/warm or
typed-unavailable metrics, complexity/budget/semantic-equivalence evidence,
candidate commit/tree/parent/full-index-patch/stable-patch identities, exact
path/lockfile sentinels, independent validation, runtime hold, external
blockers, recommendation/effect separation, and per-resource settlement.

Keep high-cardinality run/Task/Dispatch/worktree/commit refs in trace/evidence
records, not bounded metric labels. Retain no prompt body, transcript, private
reasoning, credential, raw provider response, personal data, absolute local
path, or mutable runtime handle in tracked artifacts.

## Outputs

- one seven-path-or-smaller tracked Phase 70 evaluation candidate in the
  existing `architecture-domain-research-contract` package;
- one immutable local candidate manifest and one immutable evaluation report;
- one separate immutable recommendation report with effect authority `none`;
- one exact-candidate independent no-write validation report;
- one per-resource settlement report;
- typed unavailable/blocker rows for every absent runtime/provider/live fact;
- `runtime_hold_preserved: true`, `externalDelivery: false`, no push, no pull
  request, no actual promotion, no actual retirement, and no destructive
  deletion.
