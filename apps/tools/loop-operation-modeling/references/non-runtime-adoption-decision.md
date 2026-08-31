# Non-Runtime Framework Adoption Decision

- Status: `accepted`
- Decision profile: `loop-operation-modeling-adoption/v1`
- Phase: `phase-50-non-runtime-adoption-decision`
- Phase revision: `3`
- Package: `@collab/tool-loop-operation-modeling`
- Current phase decision role: `framework-adoption-decision-owner`
- Authority effect: `none`
- `runtimeIntegrationAuthorized`: `false`

## Outcome

Adopt only the bounded responsibilities that passed Phases 10-40. The private
tool remains an offline, explicit-input, report-only qualification module. No
framework becomes the owner of phase state, transition admissibility,
authority, approval, settlement, evidence freshness, acceptance, Git effects,
or canonical runtime state.

| Candidate                         | Disposition | Adopted or retained responsibility                                                                | Excluded responsibility                                                                                   |
| --------------------------------- | ----------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Langium `4.3.1`                   | `narrow`    | private explicit-file parsing, typed AST, linking, import scope, diagnostics, affected-doc report | LSP, watcher, workspace discovery, canonical DSL migration, phase/document acceptance, runtime            |
| Langium CLI `4.3.0`               | `narrow`    | deterministic adapter-owned grammar generation                                                    | public generator API, runtime generation, canonical source ownership                                      |
| XState `5.32.5`                   | `narrow`    | pure legal-topology and candidate-transition adapter                                              | actors, actions, invoke, timers, persistence, retry, effects, authority, approval, settlement             |
| JSON Schema Draft 2020-12 records | `adopt`     | portable closed interchange shape and independently runnable contract fixtures                    | cross-document semantics, phase truth, general runtime schema engine                                      |
| Vitest `4.1.8`                    | `adopt`     | TypeScript package runner, assertions, type checks, reporting                                     | domain oracle, fixture meaning, phase acceptance                                                          |
| direct fast-check `4.9.0`         | `narrow`    | test-only generation, shrinking, seed/path replay                                                 | production classification, domain oracle, unsanitized counterexample publication                          |
| `@fast-check/vitest`              | `reject`    | none                                                                                              | duplicate runner connector and additional lifecycle surface                                               |
| Unicode boundary policies         | `adopt`     | provider-neutral immutable connection, punctuation, locator, and token test oracles               | normalization, general sanitizer, path framework, runtime redaction                                       |
| Cedar                             | `defer`     | none in this plan                                                                                 | authorization service until a separately accepted principal/action/resource use case exists               |
| OPA/Rego                          | `defer`     | none in this plan                                                                                 | external policy runtime until ownership, deployment, fail-closed, and read-back contracts are selected    |
| Temporal                          | `reject`    | none                                                                                              | durable workflow runtime; it exceeds the non-runtime qualification and duplicates future effect ownership |

`narrow` means the checked-in private adapter is accepted for this bounded
engineering-tool use only. It is not a repository-wide framework preference or
permission for another package to import the adapter.

## Responsibility And Module Boundary

| Responsibility                     | Durable accountable team and steward record                                                                                        | Accepted implementation boundary                                         | Evidence boundary                                      | Review cadence                                                                   |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| operation document graph           | [`@pociie/platform-extensions`; steward `@judangs`](../../../../docs/human-resources/teams/platform-extensions.md)                 | Langium outbound adapter plus explicit-file CLI                          | synthetic `.loopop` fixtures; report-only diagnostics  | every Langium major, grammar/input-limit change, or qualification-plan refresh   |
| legal phase topology               | [`@pociie/domain-agent-runtime`; steward `@judangs`](../../../../docs/human-resources/teams/domain-agent-runtime.md)               | pure XState outbound adapter                                             | 11-state/18-edge executable-reference parity           | every XState major, phase-protocol/catalog change, or qualification-plan refresh |
| transition admissibility           | [`@pociie/domain-agent-runtime`; steward `@judangs`](../../../../docs/human-resources/teams/domain-agent-runtime.md)               | application use case composes authority, approval, settlement, freshness | provider sees only frozen booleans and candidate facts | every policy/schema change or adoption review                                    |
| interchange record shape           | [`@pociie/domain-evidence`; steward `@judangs`](../../../../docs/human-resources/teams/domain-evidence.md)                         | JSON Schema plus closed built-in checker                                 | schema/catalog/example parity and adversarial tests    | every schema/catalog revision or artifact-contract release                       |
| Unicode connection and punctuation | [`@pociie/domain-agent-runtime`; steward `@judangs`](../../../../docs/human-resources/teams/domain-agent-runtime.md)               | pure TypeScript policies                                                 | Unicode 16/17 fixed source-backed deltas               | every supported Node/Unicode profile change or minimized counterexample          |
| generated test exploration         | [`@pociie/platform-engineering`; steward `@judangs`](../../../../docs/human-resources/teams/platform-engineering.md)               | direct fast-check adapter under Vitest                                   | fixed seeds, replay paths, sanitized fixtures          | every fast-check/Vitest major, replay drift, or dependency update                |
| public/runtime composition         | no durable owner selected; the current phase role cannot promote it and a separate work assignment plus accepted plan are required | none                                                                     | prohibited                                             | every runtime-integration request must select a separate owner and plan          |

These team and steward links are durable maintenance routing, not mutable phase
assignment or acceptance authority. The current phase role stays in the plan
and state records; it does not rewrite the
[team responsibility registry](../../../../docs/human-resources/team-responsibility-registry.md).
Tool-adapter maintenance routes to Platform Extensions, phase and Unicode
semantics to Domain Agent Runtime, interchange evidence shape to Domain
Evidence, and runner/generator upkeep to Platform Engineering. A work item that
changes another team's public language must compose that team's owner record.

The package continues to follow `domain/application/adapters/composition`.
Production domain and application sources import no Langium, XState,
fast-check, Vitest, filesystem, or transport types. Test files may import
Vitest and test-only adapters while preserving the production dependency
direction. Framework-generated output stays below the Langium outbound adapter.
The package remains `private: true`, its root `exports` map remains closed, and
only the explicit CLI bin is executable.

## Canonicality And Authority Fence

- tracked Markdown, JSON, schemas, catalogs, and selected plans remain the
  owner-managed source documents;
- Langium documents, indexes, ASTs, links, and diagnostics are disposable
  projections and cannot mark an operational document accepted;
- XState snapshots are disposable topology calculations and cannot grant or
  strengthen authority, approval, settlement, freshness, or acceptance;
- mutable phase and worker state remains outside `docs/plan/**` under its
  owning digest-bound state authority;
- generated examples, seeds, paths, and held-checker results are evidence, not
  domain or phase decisions;
- no LSP, watcher, actor, policy server, workflow runtime, persistence, Git
  effect, external read-back, or product entry is composed.

## DDD And Test Maintenance Decision

Retain the current object-oriented boundary because classes own invariants or
policies rather than merely wrapping records:

- graph, span, decision, topology, candidate, and Unicode profile owners reject
  invalid construction and freeze their retained state; APIs that expose
  mutable record shapes return fresh, mutation-isolated defensive copies,
  while policy/profile APIs with an explicit frozen-snapshot contract return
  frozen snapshots;
- domain policies own expected meaning; frameworks and generators only
  translate, traverse, or exercise it;
- application tests use deterministic port fakes and reject provider
  substitution, mutation, accessors, and authority amplification;
- adapter tests prove provider-port conformance and generated-output drift;
- fixed examples name ubiquitous-language cases before property/model tests;
- fast-check failures retain seed and path, while only minimized sanitized
  examples enter tracked fixtures;
- held-checker comparison stays separate from the stronger domain privacy
  oracle; seed `40003`, path `2479:0` permanently guards that separation.

Vitest remains the single TypeScript module runner. The artifact contract keeps
`node:test` so it remains independently runnable without adopting the tool
package. `@fast-check/vitest` is rejected because direct integration already
provides deterministic replay and clearer ownership with less coupling.

## Exact Qualification Evidence

| Phase | Candidate commit and tree                                                               | Fingerprint                                                               | Accepted decision ref                                                                                                                                                                                                                                           | Completion transition ref                                                                                                    |
| ----: | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
|    10 | `6b5b47a60c009e05a0e1091d2f62647350b9ba51` / `c296b97893dccbbd2e2eebcd3ed22e1c1d08dfef` | `sha256:9c02f69225f012f7b9cecd56020a22dd3d50d801ca5948504f506287fcf097a7` | `.collab/memory/loop-operation-modeling-framework-qualification/phase-10/decisions/revision-5-independent-review-accept.json`                                                                                                                                   | `.collab/memory/loop-operation-modeling-framework-qualification/phase-10/transitions/revision-5-accepted-to-completed.json`  |
|    20 | `b032fae6221d990915b3c1d3b2137212b2c6ba73` / `5691bbac5fd296b5c5b16e5d16e16bbbcd8b8c00` | `sha256:499b54742d6c8e45f2ab2ef14a2ed500a30c64ea2c49d3b65a36235c27d78461` | `.collab/memory/loop-operation-modeling-framework-qualification/phase-20/decisions/revision-1-candidate-2-independent-review-accept.json`                                                                                                                       | `.collab/memory/loop-operation-modeling-framework-qualification/phase-20/transitions/revision-1-accepted-to-completed.json`  |
|    30 | `6298960379cd56ee71432151b69f1b521034910c` / `1d7d223579bfb8233d7fe12c92a4d3a6d77d8f10` | `sha256:084573c6d65693f5cc52f30ab3829eaec30a6c45f5e29862a1764dfa84f28aba` | `.collab/memory/loop-operation-modeling-framework-qualification/phase-30/decisions/revision-2-correction-1-independent-review-accept.json`                                                                                                                      | `.collab/memory/loop-operation-modeling-framework-qualification/phase-30/transitions/revision-2-accepted-to-completed.json`  |
|    40 | `31f1babc2ea214f185ccd20f5abdcb37d65620a8` / `11268f7edb538f867ea025828c770129fbf46c1c` | `sha256:e08b3f54389851a029c1dab9faf87f93b765234140e46d390acdf7423910f5b7` | `.collab/memory/loop-operation-modeling-framework-qualification/phase-40/decisions/revision-10-privacy-review-accept.json` and `.collab/memory/loop-operation-modeling-framework-qualification/phase-40/decisions/revision-10-compatibility-review-accept.json` | `.collab/memory/loop-operation-modeling-framework-qualification/phase-40/transitions/revision-10-accepted-to-completed.json` |

Phase 40 accepted 4,699 Unicode 17 connection additions, 856 punctuation
decisions, 832 hard-tail values, 26,688 privacy cases, 7,845 compatibility
cases, and replay `2479:0` on Node 22.22.0/Unicode 16 and Node
22.23.1/Unicode 17. Independent privacy and compatibility/maintenance reviewers
accepted the exact candidate.

## Phase 50 Acceptance Binding

This decision was independently accepted at candidate
`34fd5f28f4ed96ec5d1d13632b68cc2a19f22079`, tree
`b58135f21b1c6c598c5079e7ab6fc5d4e111bf99`, and two-path fingerprint
`sha256:8e638aff205aa30997b8363365617dad1ce4da2d4bd963aa5d3af376c76f145e`.
Architecture/authority, privacy/compatibility, and DDD/maintenance decisions
are bound under `.collab/memory/loop-operation-modeling-framework-qualification/phase-50/decisions/`;
the completed transition is
`.collab/memory/loop-operation-modeling-framework-qualification/phase-50/transitions/revision-3-accepted-to-completed.json`.
Those records accept the bounded non-runtime dispositions only and preserve
`runtimeIntegrationAuthorized: false`.

## Rollback And Refresh

| Slice            | Independent rollback                                                                                                                                                                                                                                     | Durable accountable team                                                                         | Refresh trigger                                                                                    |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Langium          | remove private CLI/composition/adapter/generated subtree and dependency; retain graph domain contract                                                                                                                                                    | [`@pociie/platform-extensions`](../../../../docs/human-resources/teams/platform-extensions.md)   | Langium major, canonical DSL proposal, LSP/workspace request, input-limit change                   |
| XState           | remove XState adapter and dependency; retain domain topology, policies, and executable reference                                                                                                                                                         | [`@pociie/domain-agent-runtime`](../../../../docs/human-resources/teams/domain-agent-runtime.md) | XState major, phase protocol state/edge change, actor/effect request                               |
| JSON Schema      | version/revert the affected schema and checker together; retain historical evidence                                                                                                                                                                      | [`@pociie/domain-evidence`](../../../../docs/human-resources/teams/domain-evidence.md)           | schema draft/strategy or catalog vocabulary change                                                 |
| Vitest           | follow repository-wide runner migration; domain fixtures/oracles remain framework-neutral                                                                                                                                                                | [`@pociie/platform-engineering`](../../../../docs/human-resources/teams/platform-engineering.md) | repository runner strategy or major version change                                                 |
| fast-check       | remove adapter and dev dependency; fixed domain regressions continue under Vitest                                                                                                                                                                        | [`@pociie/platform-engineering`](../../../../docs/human-resources/teams/platform-engineering.md) | fast-check major, replay incompatibility, unacceptable runtime/flake/maintenance cost              |
| Unicode policies | retain the accepted domain profiles and fixed privacy regressions; remove only the optional test adapter; any replacement profile requires separate review and acceptance on both Node `22.22.0` and `22.23.1` before it can replace an accepted profile | [`@pociie/domain-agent-runtime`](../../../../docs/human-resources/teams/domain-agent-runtime.md) | supported runtime Unicode change, Unicode profile/normalization decision, minimized counterexample |

Rollback of one adapter does not remove the provider-neutral contract or imply
rollback of another responsibility. Dependency updates require package tests,
generated drift checks, exact replay, owner review, and a new exact candidate.

## Residual Limits

- the Langium grammar proves a bounded synthetic operation-document graph, not
  that all existing operation Markdown/JSON should migrate to a DSL;
- the static phase catalog is small enough to maintain without XState, so the
  adapter remains justified only while parity/path feedback exceeds its cost;
- Unicode source projections are versioned to Unicode 17 and require refresh
  before a newer supported Unicode database is accepted;
- official Unicode data is referenced, not vendored as a generated canonical
  source snapshot;
- root Turbo currently defines no package-level fitness task for this tool;
  package tests plus central architecture/documentation fitness remain the
  acceptance ladder;
- no runtime behavior, operational effectiveness, external deployment, or
  repository-wide framework suitability is claimed.

## Validation And Handoff

Resolve each supported Node binary without changing the repository engine or
manifest, then run the package ladder separately on Node 22.22.0 and 22.23.1.
Do not use an unverified default `node`; for example, an existing `nvm`
installation can bind every command to the declared version. The
repository setup or `npm ci` must have completed first so ignored generated
prerequisites such as the Reporting Prisma client exist; otherwise root
typecheck is blocked rather than waived.

```sh
for supported_node in 22.22.0 22.23.1; do
  nvm exec --silent "$supported_node" node --version
  nvm exec --silent "$supported_node" npm --prefix apps/tools/loop-operation-modeling run test
  nvm exec --silent "$supported_node" npm --prefix apps/tools/loop-operation-modeling run typecheck
  nvm exec --silent "$supported_node" npm --prefix apps/tools/loop-operation-modeling run build
  nvm exec --silent "$supported_node" npm --prefix apps/tools/loop-operation-modeling run check:generated
  FAST_CHECK_LOCATOR_TAIL_PATH=2479:0 nvm exec --silent "$supported_node" npm --prefix apps/tools/loop-operation-modeling run test:publication-token
  nvm exec --silent "$supported_node" npm run typecheck
  nvm exec --silent "$supported_node" npm run fitness
done
```

Run the contract and document checks from the repository root:

```sh
handoff_node=22.22.0
nvm exec --silent "$handoff_node" node artifacts/agent-loop/meta/loop-operation-model-inspection/scripts/test_check_operation_modeling_framework_contract.cjs
nvm exec --silent "$handoff_node" node artifacts/agent-loop/meta/loop-operation-model-inspection/scripts/check_operation_modeling_framework_contract.cjs --input artifacts/agent-loop/meta/loop-operation-model-inspection/examples/operation-modeling-framework.example.json --pretty
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/check_phase_plan_documents.py --pretty docs/plan/agent-operation/loop-operation-modeling-framework-qualification
python3 artifacts/agent-loop/document/documentation-surface/scripts/check_loop_links.py --strict docs/plan/agent-operation/loop-operation-modeling-framework-qualification
python3 artifacts/agent-loop/document/documentation-surface/scripts/check_loop_links.py --strict apps/tools/loop-operation-modeling
python3 artifacts/agent-loop/document/documentation-surface/scripts/check_loop_links.py --strict docs/reference/operations/loop-operation-modeling-framework-qualification.md
nvm exec --silent "$handoff_node" node governance/documentation/reference-knowledge-fitness.mjs
nvm exec --silent "$handoff_node" npx prettier --check apps/tools/loop-operation-modeling/README.md apps/tools/loop-operation-modeling/references/non-runtime-adoption-decision.md docs/reference/operations/loop-operation-modeling-framework-qualification.md
sensitive_pattern='/'Users'/|BEGIN (RSA|OPENSSH|PRIVATE)|api[_-]?''key|to''ken[=:]|sec''ret[=:]|authoriza''tion:'
! rg -n "$sensitive_pattern" apps/tools/loop-operation-modeling/README.md apps/tools/loop-operation-modeling/references/non-runtime-adoption-decision.md docs/reference/operations/loop-operation-modeling-framework-qualification.md
test -n "$EXACT_BASE_COMMIT" && test -n "$EXACT_CANDIDATE_COMMIT"
test "$(git diff --name-only "$EXACT_BASE_COMMIT..$EXACT_CANDIDATE_COMMIT" | wc -l | tr -d ' ')" = 2
git diff --check "$EXACT_BASE_COMMIT..$EXACT_CANDIDATE_COMMIT"
```

An exact-candidate reviewer begins and ends with a clean status, recomputes the
base/candidate fingerprint, verifies the exact two changed candidate paths,
and separately scans the three maintained documents named in the format and
sensitive-value commands (the unchanged README is scan context, not a changed
path). The reviewer runs only no-write checks in the integration checkout.
Generator, build, root typecheck, or other write-capable validation runs in the
candidate owner checkout or a disposable validation clone; the reviewer
compares the final status and generated tree to the starting state. No
validation result advances the phase or authorizes runtime integration.

After candidate freeze, the reviewer also runs:

```sh
handoff_node=22.22.0
git status --short
nvm exec --silent "$handoff_node" node artifacts/agent-loop/assessment/agent-review/scripts/compute_review_candidate_fingerprint.cjs --base "$EXACT_BASE_COMMIT" --candidate "$EXACT_CANDIDATE_COMMIT" --pretty
git diff --name-status "$EXACT_BASE_COMMIT..$EXACT_CANDIDATE_COMMIT"
git diff --check "$EXACT_BASE_COMMIT..$EXACT_CANDIDATE_COMMIT"
git status --short
```

Any future runtime integration requires a different selected plan, explicit
authority and effect owners, dry-run/read-back/rollback contracts, new threat
and privacy review, and a separate acceptance transition. This decision cannot
be reused as that authorization.
