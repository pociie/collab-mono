# Non-Runtime Framework Adoption Decision

- Status: `candidate`
- Decision profile: `loop-operation-modeling-adoption/v1`
- Phase: `phase-50-non-runtime-adoption-decision`
- Package: `@collab/tool-loop-operation-modeling`
- Decision owner: `framework-adoption-decision-owner`
- Authority effect: `none`
- `runtimeIntegrationAuthorized`: `false`

## Outcome

Adopt only the bounded responsibilities that passed Phases 20-40. The private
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

| Responsibility                     | Semantic owner                                      | Accepted implementation boundary                                         | Evidence boundary                                      |
| ---------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------ |
| operation document graph           | provider-neutral domain values and application port | Langium outbound adapter plus explicit-file CLI                          | synthetic `.loopop` fixtures; report-only diagnostics  |
| legal phase topology               | `PhaseTopology` domain catalog                      | pure XState outbound adapter                                             | 11-state/18-edge executable-reference parity           |
| transition admissibility           | domain policies                                     | application use case composes authority, approval, settlement, freshness | provider sees only frozen booleans and candidate facts |
| interchange record shape           | artifact contract owner                             | JSON Schema plus closed built-in checker                                 | schema/catalog/example parity and adversarial tests    |
| Unicode connection and punctuation | immutable domain profiles                           | pure TypeScript policies                                                 | Unicode 16/17 fixed source-backed deltas               |
| generated test exploration         | domain test-oracle owner                            | fast-check adapter under Vitest                                          | fixed seeds, replay paths, sanitized fixtures          |
| public/runtime composition         | no owner selected                                   | none                                                                     | prohibited                                             |

The package continues to follow `domain/application/adapters/composition`.
Domain and application modules import no Langium, XState, fast-check, Vitest,
filesystem, or transport types. Framework-generated output stays below the
Langium outbound adapter. The package remains `private: true`, its root
`exports` map remains closed, and only the explicit CLI bin is executable.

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

- immutable graph, span, decision, topology, candidate, and Unicode profile
  values reject invalid construction and return frozen snapshots;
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

| Phase | Accepted evidence                                                                                                                                            |
| ----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
|    20 | Langium candidate `b032fae6221d990915b3c1d3b2137212b2c6ba73`; bounded inputs, partial duplicate diagnostics, closed package surface                          |
|    30 | XState/domain-policy candidate `6298960379cd56ee71432151b69f1b521034910c`; trusted reconstruction, 11/18 parity, no actor/effect path                        |
|    40 | Unicode/property candidate `31f1babc2ea214f185ccd20f5abdcb37d65620a8`; fingerprint `sha256:e08b3f54389851a029c1dab9faf87f93b765234140e46d390acdf7423910f5b7` |

Phase 40 accepted 4,699 Unicode 17 connection additions, 856 punctuation
decisions, 832 hard-tail values, 26,688 privacy cases, 7,845 compatibility
cases, and replay `2479:0` on Node 22.22.0/Unicode 16 and Node
22.23.1/Unicode 17. Independent privacy and compatibility/maintenance reviewers
accepted the exact candidate.

## Rollback And Refresh

| Slice            | Independent rollback                                                                                  | Refresh trigger                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Langium          | remove private CLI/composition/adapter/generated subtree and dependency; retain graph domain contract | Langium major, canonical DSL proposal, LSP/workspace request, input-limit change                   |
| XState           | remove XState adapter and dependency; retain domain topology, policies, and executable reference      | XState major, phase protocol state/edge change, actor/effect request                               |
| JSON Schema      | version/revert the affected schema and checker together; retain historical evidence                   | schema draft/strategy or catalog vocabulary change                                                 |
| Vitest           | follow repository-wide runner migration; domain fixtures/oracles remain framework-neutral             | repository runner strategy or major version change                                                 |
| fast-check       | remove adapter and dev dependency; fixed domain regressions continue under Vitest                     | fast-check major, replay incompatibility, unacceptable runtime/flake/maintenance cost              |
| Unicode policies | revert the selected profile revision and retain rejection evidence                                    | supported runtime Unicode change, Unicode profile/normalization decision, minimized counterexample |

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

```sh
npm --prefix apps/tools/loop-operation-modeling run test
npm --prefix apps/tools/loop-operation-modeling run typecheck
npm --prefix apps/tools/loop-operation-modeling run build
npm --prefix apps/tools/loop-operation-modeling run check:generated
npm run typecheck
npm run fitness
```

Any future runtime integration requires a different selected plan, explicit
authority and effect owners, dry-run/read-back/rollback contracts, new threat
and privacy review, and a separate acceptance transition. This decision cannot
be reused as that authorization.
