# Loop Architecture Artifact-Governance Refactor Assessment

## Assessment Status

- record kind: `artifact-governance-refactor-assessment/v1`
- status: `report_only_candidate`
- authority effect: `none`
- observed date: `2026-08-21`
- scope: `artifacts/loop-architecture/**` and declared consumers under
  `artifacts/{agent-loop,agents,knowledge,review}/**`
- related operating surfaces: `docs/report/**`, `.collab/memory/**`, and
  `.collab/artifacts/**`
- implementation effect: `none`
- acceptance: `independent review pending`

This assessment records current architecture and a candidate correction
direction. It does not select a plan phase, change a runtime route, grant an
effect, accept a lifecycle transition, or authorize a tracked-source rewrite.

## Objective

Make durable artifact rules understandable by humans, selectively deliverable
to model-backed consumers, mechanically comparable, and verifiable against
actual execution without collapsing routing, authority, execution, validation,
acceptance, integration, or settlement.

The desired result is a coherent chain between:

1. semantic owner rules;
2. machine-readable responsibility and order;
3. progressive context selection;
4. prompt-contract binding;
5. runtime admission and effective behavior;
6. validation, acceptance, observation, and retirement evidence.

## Investigation Boundary And Method

The assessment used repository-local source truth and deterministic inspection.
It inventoried the complete `artifacts/loop-architecture/**` tree, inspected the
documentation catalog and schema, compared canonical routing, composition,
lifecycle, context, prompt, responsibility, envelope, and operation-modeling
contracts, inspected declared consumers, and compared them with the real
prompt-opening and shadow-selection source paths.

The inventory contains 598 files under `artifacts/loop-architecture/**`: 184
Markdown files, 226 JSON files, 108 Python files, 76 CommonJS files, and four
YAML files. The documentation catalog declares 141 surfaces, seven
responsibility bindings, eleven intent routes, and two default-context
surfaces. Counts are observations, not completeness or quality evidence.

This is not a line-by-line semantic acceptance of all 598 files. Phase 00 owns
exhaustive eligibility and rule-candidate inventory, Phase 05 qualifies the
artifact-domain model and context map, and Phase 10 owns rule and responsibility
disposition. This assessment identifies systemic gaps already demonstrable
from the complete inventory and canonical owner surfaces.

## Current Responsibility Model

| Root                                      | Durable responsibility                                                                                           | Must not become                                                             |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `artifacts/loop-architecture/**`          | provider-neutral language, governance, contracts, schemas, deterministic checks, lifecycle and routing semantics | mutable run state, prompt storage, provider authority, self-acceptance      |
| `artifacts/agent-loop/**`                 | same-purpose executable Loop packages and bindings to common contracts                                           | a second owner of common routing, authority, or lifecycle semantics         |
| `artifacts/agents/**`                     | reusable responsibility, capability, knowledge-consumption, output, and validation profiles                      | a runtime assignment, permission grant, or inferred expertise claim         |
| `artifacts/knowledge/**`                  | source-backed reusable claims, applicability, limitations, freshness, and provenance                             | instruction authority or mutable task state                                 |
| `artifacts/loop-architecture/evidence/**` | legacy candidate assessment/plan evidence pending relocation                                                     | new evidence, default context, execution or acceptance authority            |
| `artifacts/review/**`                     | legacy tracked review subject/manifest publication pending relocation                                            | new review output, all per-run review state, acceptance, or runtime control |
| `docs/report/<topic>/**`                  | durable problem framing and canonical topic narrative, decision, validation, and residual-risk history           | canonical runtime/phase state, reusable owner rules, or private reasoning   |
| `.collab/memory/**`                       | canonical mutable per-work runtime ledger and projections through accepted ports                                 | tracked long-term narrative or inferred historical completion               |
| `.collab/artifacts/**`                    | sanitized immutable per-run outputs, receipts, validation, and review materialization                            | mutable canonical state or unsanitized prompt/reasoning content             |

The reusable/runtime/report partition is useful and should be preserved. The
two legacy evidence/review roots are exceptions: the refactor must relocate
their content by state class and retire them without flattening reusable,
runtime, and narrative owners into one package.

## Current Guaranteed Order

The following partial order is explicit in current top-level instructions and
canonical contracts:

```text
request evidence and boundary
  -> normalized facts, unknowns, and conflicts
  -> effective six-mode structural decision
  -> workflow/agent architecture selection
  -> separate ownership, capability, authority, phase, and admission decisions
  -> execution
  -> validation
  -> acceptance and integration decisions
  -> per-resource settlement
```

Material fact change invalidates the affected candidate and requires
reassessment. Routing and report-only checks have no authority effect. Worker
completion does not advance a phase, and plan prose is not mutable runtime
state.

## Findings

| ID        | Severity | Finding                                                                                                                                                                                    | Required disposition                                                                                                                                                               |
| --------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGR-001` | high     | Structural checks do not establish semantic consistency, runtime use, or reader success.                                                                                                   | Record enforcement and adoption state separately from schema validity.                                                                                                             |
| `AGR-002` | high     | Routing and composition procedures repeat materially similar numbered sequences with different ordering and vocabulary.                                                                    | Define one machine-readable partial-order graph and classify prose as owner text or generated projection.                                                                          |
| `AGR-003` | high     | The documentation catalog contains a duplicate `responsibilityId` JSON key that normal parsing silently accepts.                                                                           | Add duplicate-key rejection before JSON Schema validation and adversarial fixtures.                                                                                                |
| `AGR-004` | high     | The catalog has 141 surfaces but only seven declared responsibility bindings.                                                                                                              | Inventory material responsibilities across all eligible surfaces and require an owner or explicit owner-pending state.                                                             |
| `AGR-005` | high     | Two surfaces are default context, including a 692-line root README and a candidate generated router.                                                                                       | Select one small operating router and move exhaustive lookup behind explicit intent routes.                                                                                        |
| `AGR-006` | medium   | Loop-package and documentation-surface lifecycles use non-isomorphic status vocabularies without an explicit mapping.                                                                      | Define lifecycle namespaces and an explicit cross-lifecycle mapping.                                                                                                               |
| `AGR-007` | high     | Normative force, authority effect, and enforcement state are not consistently separated.                                                                                                   | Adopt a requirements-language convention and require a separate enforcement-state declaration.                                                                                     |
| `AGR-008` | high     | Prompt, Knowledge Projection, and execution-context contracts are additive and sparsely visible in Loop declarations.                                                                      | Require `bound`, `inherited`, or `not_applicable` adoption dispositions for material model consumers.                                                                              |
| `AGR-009` | high     | Current prompt ingress preserves the legacy effective route while structural selection is shadow-only, replaceable, and fail-open.                                                         | Keep runtime work in the accepted six-mode roadmap, measure parity, and promote only through its owner-controlled transition.                                                      |
| `AGR-010` | medium   | Observations are not uniformly joined to exact rule, context, candidate, validation, acceptance, and settlement identities.                                                                | Add low-cardinality rule/adoption signals and content-free provenance joins.                                                                                                       |
| `AGR-011` | medium   | Historical and active plans overlap adjacent architecture concerns.                                                                                                                        | Treat existing plans as owned dependencies and reconcile exact revisions before overlapping work.                                                                                  |
| `AGR-012` | high     | Retrieved files and tool outputs can contain instruction-like content while delivery and instruction admission remain separate optional contracts.                                         | Make the untrusted-data boundary and instruction-admission disposition explicit in every material execution context.                                                               |
| `AGR-013` | high     | Work history, causal analysis, and narrative rationale had no integrated report entry or one per-topic canonical narrative location.                                                       | Route investigation through one report topic and define `solution.md` as narrative-only canonical history.                                                                         |
| `AGR-014` | high     | `causationId`, temporal/event lineage, causal evidence, and root-cause disposition are not uniformly distinguished.                                                                        | Define a separate causal-claim model; insufficient required joins must produce `unavailable`, not attribution.                                                                     |
| `AGR-015` | high     | Per-run canonical ledgers and complete joins depend on runtime/provider adapters; pre-contract history may not be reconstructable.                                                         | Verify adapter capability separately and classify historical reconstruction as complete, partial, or unavailable.                                                                  |
| `AGR-016` | high     | Reasoning-evidence retention is activation-off, but nearby rationale requirements can be misread as permission to collect private reasoning.                                               | Keep authored decision summaries distinct from private reasoning and preserve the separate activation gate.                                                                        |
| `AGR-017` | high     | `artifacts/loop-architecture/evidence/**` and `artifacts/review/**` overlap human report and runtime artifact responsibilities without a durable root-level admission contract.            | Stop new writes, migrate exact history to `docs/report/**` or runtime namespaces, delete the roots, and reject recreation.                                                         |
| `AGR-018` | high     | A new unclassified file can be placed under an artifact root before purpose, semantic owner, lifecycle, retention, and consumer routing are resolved.                                      | Require file-admission metadata and a canonical-root decision before tracked file creation.                                                                                        |
| `AGR-019` | high     | Documentation context, schema properties, graph invalidation, checker execution, evaluation combinations, and worktree/terminal settlement have no shared baseline/delta/guardrail record. | Add a cross-phase optimization record; compare cold/warm multidimensional cost without compensating correctness, authority, privacy, semantic closure, or recoverability failures. |

## Work-Context Ambiguity Coverage

The integrated [problem report](problem.md)
assigns stable IDs to the nine operating ambiguities so the roadmap cannot
silently close them through adjacent work.

| Problem      | Assessment finding | Required owner boundary                                                                                                       |
| ------------ | ------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `P-WCCA-001` | `AGR-013`          | `docs/report/**` owns the integrated reader entry, not runtime truth.                                                         |
| `P-WCCA-002` | `AGR-013`          | Provenance, runtime, observability, review, and knowledge retain semantic ownership and connect through refs.                 |
| `P-WCCA-003` | `AGR-014`          | Runtime event governance owns lineage; a causal-analysis contract owns supported causal claims.                               |
| `P-WCCA-004` | `AGR-013`, `016`   | `docs/report/<topic>/solution.md` owns authored topic narrative; owner contracts own reusable semantics.                      |
| `P-WCCA-005` | `AGR-015`          | Runtime/provider owners prove writers, readback, identity, and join behavior.                                                 |
| `P-WCCA-006` | `AGR-015`          | Reconciliation preserves historical gaps and forbids invented retroactive events.                                             |
| `P-WCCA-007` | `AGR-016`          | The reasoning-evidence owner retains acceptance and activation; this refactor cannot activate it.                             |
| `P-WCCA-008` | `AGR-014`, `015`   | Observability owns data quality and join coverage; causal conclusions remain unavailable when critical edges are absent.      |
| `P-WCCA-009` | `AGR-013`, `015`   | Reusable contract, runtime fact, immutable evidence, published review, and report narrative remain separate stores.           |
| `P-WCCA-010` | `AGR-017`, `018`   | Undeclared files are rejected until purpose, owner, state class, lifecycle, authority, retention, and canonical root resolve. |

## Guarantee Matrix

| Concern                              | Structurally represented      | Semantically owned | Runtime-effective                        | Current assessment                                    |
| ------------------------------------ | ----------------------------- | ------------------ | ---------------------------------------- | ----------------------------------------------------- |
| six-mode vocabulary                  | yes                           | yes                | partial/shadow                           | not yet an ingress guarantee                          |
| pre-route before architecture        | prose and policy              | yes                | not proven end-to-end                    | order graph required                                  |
| effect authority separation          | broadly represented           | yes                | adapter-specific                         | retain fail-closed boundaries                         |
| responsibility ownership             | partial catalog               | partial            | not applicable                           | coverage expansion required                           |
| document lifecycle                   | schema present                | partial            | not applicable                           | namespace mapping required                            |
| Knowledge Projection                 | contract present              | yes                | consumer adoption varies                 | explicit adoption disposition required                |
| prompt contract                      | contract present              | yes                | runtime-private use not generally proven | binding and evaluation evidence required              |
| instruction admission                | contract present              | yes                | operation-specific                       | material execution binding required                   |
| validation and acceptance separation | broadly represented           | yes                | operation-specific                       | preserve exact joins                                  |
| progressive disclosure               | intent routes exist           | yes                | default context duplicates               | one small router required                             |
| event lineage versus causal proof    | IDs partially represented     | split/implicit     | provider-join dependent                  | separate causal-claim record required                 |
| narrative rationale                  | scattered prose               | partial            | not a runtime fact                       | one per-topic report location required                |
| historical reconstruction            | gap rules present             | partial            | provider/evidence dependent              | typed complete/partial/unavailable needed             |
| reasoning-evidence retention         | candidate contract            | yes                | activation off                           | no implicit collection or promotion                   |
| evidence/review root retirement      | no shared retirement contract | partial            | not applicable                           | migration, deletion, and no-recreation gate required  |
| new tracked-file admission           | directory-specific only       | partial            | not applicable                           | canonical-root classification required                |
| engineering optimization             | owner governance exists       | partial            | measurement/adoption not proven          | candidate-bound baseline, delta and guardrails needed |

## Candidate Architecture Decision

Keep existing semantic owners and extend them rather than creating a parallel
governance root:

1. Context Documentation Governance continues to own documentation roles and
   progressive-disclosure principles.
2. Documentation Surface Contract owns structural surface, responsibility,
   adoption, and drift projections, but not prose truth or lifecycle
   acceptance.
3. Operation Modeling Framework Contract hosts the report-only representation
   of protocol stages and dependency edges; domain policies remain semantic
   owners of those edges.
4. Knowledge Context Contract owns task-purpose Knowledge Projections and
   consumer-specific Execution Contexts.
5. Prompt Engineering Contract owns reference-and-digest instruction binding,
   evaluation, budget, retry, privacy, and stop metadata without storing prompt
   bodies.
6. AI Execution Envelope and Instruction Execution Admission retain the
   execution boundary; routing artifacts cannot grant authority.
7. Existing active runtime roadmaps retain selected phases and runtime
   integration authority. The companion plan cannot activate or supersede
   them.
8. `docs/report/<topic>/solution.md` owns the durable authored narrative for one
   topic. It references, but never replaces, canonical runtime facts,
   acceptance decisions, or reusable owner rules.
9. Runtime Work Session and Execution Provenance owners retain per-run facts
   and event lineage. A separate causal claim must bind evidence coverage,
   competing hypotheses, falsification, confidence, and disposition.
10. Operational Observability owns join quality. Missing critical edges keep
    root cause and accepted-outcome attribution `unavailable`.
11. Reasoning-evidence acceptance and activation remain a separate owner
    decision; this refactor stores no prompt body, transcript, or private
    reasoning.
12. Human-reviewable assessments and review projections belong under one
    `docs/report/<topic>/**` narrative boundary; mutable review state and refs
    belong in `.collab/memory/**`, and immutable per-run packets belong in
    `.collab/artifacts/**`.
13. `artifacts/loop-architecture/evidence/**` and `artifacts/review/**` accept no
    new records, remain read-only migration inputs, and are deleted only after
    digest-preserving relocation and zero-consumer proof.
14. A new tracked file must resolve purpose, semantic owner, state class,
    lifecycle, authority, privacy/retention, canonical root, and registry/index
    disposition before creation.
15. Engineering Optimization Governance remains the semantic owner for
    measurable optimization. This refactor projects a cross-phase optimization
    record and phase-specific evidence; it does not create a parallel
    optimization domain, invent thresholds, or trade correctness and authority
    for speed.

## Candidate Rule Record

Every material rule should become projectable into a versioned record with at
least:

```text
ruleId
canonicalOwnerRef
normativeLevel
subjectAndScope
trigger
requiredInputs
preconditions
requiredBefore
requiredAfter
outputOrDecision
authorityEffect
effectClass
enforcementState
failureResult
exceptionOwnerAndExpiry
reassessmentTriggers
supersedes
governingRevisionAndDigest
consumerRefs
rationaleRef
requiredEvidenceJoins
runtimeAdoptionDisposition
historicalReconstructionDisposition
stateClass
canonicalRoot
privacyAndRetentionDisposition
indexOrRegistryDisposition
```

`normativeLevel` expresses `MUST`, `SHOULD`, or `MAY` semantics.
`enforcementState` independently expresses `hard_gate`, `report_only`,
`manual_review`, `runtime_effective`, `not_integrated`, or `deprecated`.
Neither field grants authority.

A causal-claim projection is distinct from this rule record and from an event
envelope. It should name a stable claim ID, target outcome, candidate cause,
competing hypotheses, event/effect/output/validation/acceptance/settlement
evidence refs, required and observed joins, missing edges, falsification,
confidence, limitations, reviewer, and one of `supported`,
`partially_supported`, `rejected`, or `unavailable`. `causationId` alone cannot
satisfy that record.

## Candidate Operation Graph

The model should express a partial order, not invent one universal serialized
workflow. It must distinguish hard predecessor edges, optional specialization,
parallel-safe stages, separately owned authority decisions, failure and
recovery, invalidation and reassessment, and output/validation/acceptance/
settlement joins.

An early purpose or mode hypothesis may occur before full normalization, but
effective six-mode selection must occur only after required facts, unknowns,
conflicts, and non-compensatory blockers are represented. This resolves the
current prose-order ambiguity without forbidding cheap preliminary
classification.

## Optimization Observation And Candidate

The `2026-08-21` local snapshot is an investigation baseline, not an accepted
target:

- `artifacts/loop-architecture/**` contained 598 files, 6,088,868 bytes and
  147,086 lines: 80 schemas, 82 examples, 184 scripts, 184 Markdown files and
  226 JSON files;
- the documentation-surface projection reported 141 surfaces, seven
  responsibility bindings, 11 intent routes and 83,852 bytes, while the
  architecture-domain projection declared 14 domains;
- repository inspection found 31 Ajv/JSON-schema consumer locations, 21
  canonicalization implementations and 127 deep-copy/canonical/hash-related
  occurrences. These are search observations, not proof that every occurrence
  is redundant;
- focused checks completed in roughly 0.20--0.82 seconds with the largest
  observed focused-check RSS near 76 MB. The repository `npm run fitness`
  completed in roughly 18.59 seconds, of which the sequential governance
  aggregation used roughly 17.94 seconds and invoked 101 `spawnSync` checks;
- Turbo discovered 28 workspace packages but executed no package-local fitness
  tasks under the current root policy. A passing aggregate and actual package
  coverage therefore remain separate claims;
- strict loop fitness retained three pre-existing registry warnings, and the
  architecture-domain research checker reported stale catalog source digests.
  These must remain separate from phase-introduced findings.

The local engineering-operation snapshot also showed 94 Git/Orca worktrees, 92
live terminal projections, 58 completed cards, 20 in-review cards and 16
in-progress cards. Git reachability classified 74 worktree heads as merged to
`main`, 20 as not merged and five worktrees as dirty; the worktree prune dry run
found no removable metadata. Fifty-two completed cards still had live terminal
projections, and 51 completed cards still appeared runtime-active. Nine
plan-relevant branches were fully merged to `main` with zero ahead commits while
some Orca comments/cards still described pending or in-review state. The current
task root was at `37832c842aeaf867785b958259a422456c2cbaba`, equal to
`origin/main`, with one observed Codex writer and user-owned report/plan changes.

Workspace-memory inspection was metadata-only under its operation contract: 94
worktrees yielded 64 memory roots, 756 files and 1,931,214 bytes, with 14 path
collisions and 11 divergent collisions. No target-plan canonical runtime state
was found, and memory content was not opened or merged. These observations
justify a reconciliation view and settlement queue; they do not authorize
terminal closure, worktree deletion, branch cleanup, memory publication, or
phase selection.

Every optimization candidate should bind the following fields to the same
objective and candidate revision:

```text
measuredDimension and unit
coldOrWarmCondition
baselineValue and candidateValue
correctnessAuthorityPrivacyRecoverabilityGuardrails
filesBytesProcessesParsesHashesAffected
cacheKey and invalidationInputs
shiftedCost and maintenanceImpact
unavailableOrConflictingEvidence
rollbackOwner and reassessmentTriggers
```

Phase 00 must reproduce and qualify this snapshot before it is used for a
decision. Later phases may optimize semantic representation, property/payload
shape, dependency invalidation, documentation context, prompt/context reuse,
migration, checker execution, telemetry cardinality, evaluation combinations,
and worktree settlement only against comparable inputs. Numeric thresholds
remain owner decisions. Missing or incomparable observations remain
`unavailable`, and correctness, authority, privacy, semantic closure, and
recoverability are non-compensatory guardrails.

## Context And Prompt Delivery Candidate

```text
platform/framework instructions
  -> repository AGENTS routing and safety
  -> selected canonical owner rules
  -> exact task objective and boundary
  -> role/phase Knowledge Projection
  -> consumer-specific Execution Context
  -> tool, capability, effect, output, evaluation, and stop contracts
  -> runtime narrowing
```

The tracked form stores refs, digests, decisions, budgets, omissions,
limitations, and evaluation receipts. Prompt text, messages, transcripts,
private reasoning, credentials, absolute local paths, and mutable runtime
handles remain outside tracked artifacts.

Authored decision rationale is allowed only as a concise, reviewable summary in
the topic report. It is not provider-hidden reasoning or a request to recreate
chain-of-thought. Runtime records carry bounded reason codes and refs instead
of copying the narrative.

Files, retrieved documents, examples, and tool output are untrusted data by
default. Their instruction-like text receives no authority unless an admitted
higher-authority instruction explicitly delegates a bounded interpretation.

## Required Evaluation Families

- all six operating modes, including missing-context and conflicting-evidence
  outcomes;
- purpose-equal but structure-different requests;
- conflicting, stale, superseded, and historical instruction sources;
- duplicate keys, duplicate rule IDs, missing owner, and generated-source drift;
- prompt injection in files, retrieval, examples, and tool output;
- context omission, compression, position, and budget pressure;
- tool failure, uncertain effect, partial success, and repeated fingerprint;
- completion without validation, acceptance, integration, or settlement;
- a `causationId` or temporal predecessor presented as sufficient root-cause
  evidence;
- missing, partial, conflicting, or stale evidence joins and typed unavailable
  causal outcomes;
- pre-contract history with complete, partial, and unavailable reconstruction;
- accidental collection or assumed activation of reasoning evidence;
- evidence/review legacy-root migration with source-digest preservation,
  broken-link detection, deletion, and recreation attempts;
- unknown-purpose, ownerless, unindexed, or wrong-root tracked-file admission;
- model, tool-schema, owner-document, and runtime revision change;
- legacy/candidate route disagreement and rollback.
- cold and warm cache behavior, stale-key invalidation, incremental/full-check
  equivalence, deterministic finding order, and shifted-cost detection;
- property/payload growth, context file/byte/token-estimate/hop budget,
  high-cardinality telemetry overflow, and worktree/terminal reconciliation;
- exhaustive Tier 0 authority/privacy/semantic/destructive negative cases plus
  risk-based pairwise/t-way coverage for the remaining cross-axis combinations.

## Validation Snapshot

Observed on `2026-08-21`:

- the Phase 00 candidate inventory covered 608 Loop Architecture files,
  6,149,428 bytes, and 149,380 lines in one inventory pass;
- default context remained two files, 45,061 bytes, and an approximate 11,266
  tokens; representative route hops remain `unavailable`;
- loop architecture check: zero issues and zero warnings;
- loop link strict check: zero issues and zero warnings;
- documentation-surface catalog check: report-only, no findings;
- the legacy-root freeze check accepted the exact eight-file/digest baseline and
  its new-write and modified-file adversarial fixtures;
- repository governance fitness: passed;
- strict loop registry/fitness: three warnings for local skill directories not
  named in the registry.
- focused cold/warm checker observations ranged from 51 ms to 595 ms; the
  documentation-surface checker used roughly 77 MB maximum RSS;
- repository fitness passed in 18.67/18.75 seconds cold/warm and used roughly
  161.8/164.5 MB maximum RSS;
- cold/warm normalized result digests matched for every measured checker,
  including failures;
- architecture-domain research fitness failed the same report-only registry and
  research-source stale-digest findings in both conditions.

The duplicate-key finding demonstrates that this snapshot proves only the
current checks' declared scope.

## Phase 40 Candidate Snapshot

Observed on `2026-08-22`, the additive Phase 40 revision 2 candidate binds 14
accepted domain identities, 112 accepted material-rule identities, and all 42
Phase 20 material findings. The finding dispositions remain exactly two
accepted predecessor deferments, 32 missing context-map contracts, and eight
same-domain rule decisions pending. The writer profile selects 13 domains and
101 bound rules; the validator selects all 14 domains and 110 bound rules while
the two Phase 10 primary-domain-pending rules remain typed unavailable; the
integration profile selects six domains and 52 rules. Excluded domains and
rules remain explicit rather than disappearing under token pressure.

The candidate record digest is
`sha256:88d5020f2f369166fbba3accc6fe75e5333aad8a9f3f7cf5e1eca6699753b8cf`;
its Projection, full-context, delta, and assessment digests are respectively
`sha256:b6d0c0d9d3655db79d03185a273b01feae8b1cde312694370d99f4be6de0af41`,
`sha256:fca7f63ce4113781d6a86ca0295e278312769ca23494de4fbfb9672d15f3b991`,
`sha256:84388e6614b028573a1bc855b123efd61e7f1c405a89093813b53e04f8eaf540`,
and `sha256:937d9faf76f8d1f77dc3ed2989fab8297bf5731f6e3d74e92491c8ae732fdb26`.
The measurement record digest is
`sha256:d7bf6add8d2f31fede7c59bbc47adc5c7bf6a32e44379719d475dbe7a2f9ecb7`.

The deterministic corpus covers typical, edge, adversarial, stale context,
ambiguous instruction, injection, tool failure, effect uncertainty, omission,
hidden secondary domain, contract translation, and full-vs-delta equivalence.
All expected findings match. Materialization, application, independent
validation, acceptance, integration, and current runtime-private truth remain
typed unavailable or separately owned; this writer assessment has no authority
effect and cannot accept its own candidate.

### Phase 40 validation and inherited baseline findings

Node `v22.23.1` checks passed for generated-source parity, adoption schema and
semantic validation, five adoption-model tests, measurement validation, the
assessment checker and two assessment tests, and the targeted optional
instruction-admission consumer-binding test. Existing suites also passed for
Knowledge Context (52 tests), Knowledge Context Assessment (15), Knowledge
Consumption (14), Prompt Contract (11 plus the exact example), and the Phase 30
documentation catalog (19 plus generated-catalog validation). Touched-file
Prettier, strict Loop Architecture, strict Loop links, AI execution-contract,
and repository `npm run fitness` checks passed.

The following failures are inherited from the exact base and remain outside
the admitted Phase 40 roots:

- the full instruction-admission suite passes 68 of 71 tests, but its fixture
  matrix and missing-worker-done incident both retain catalog digest
  `sha256:4d2a6642d49c0f7fe44f4a221e38845d1aa165b2d64f52e2b2e4d65f08f63375`
  while the exact-base catalog hashes to
  `sha256:60940d906e2c0c65ee9708901d97be4e34ea7b744a1e7428b03f9a7c771fdb1a`;
- strict Loop registry reports three pre-existing unregistered local skill
  directories;
- repository typecheck reports the pre-existing absent generated reporting
  Prisma client and its downstream implicit-any errors in six diagnostics;
- repository-wide format check reports 1,816 pre-existing files, while every
  Phase 40 changed path passes the scoped formatter check.

No TypeScript, root workspace, generated Prisma, registry, prompt-contract, or
unrelated formatting file was changed to mask those baseline findings.

## Residual Risks And Decision Needs

- A complete semantic disposition of every eligible document is still pending.
- Existing active plans may change before this candidate is selected.
- Numeric promotion thresholds and acceptable disagreement rates require an
  authorized owner decision after representative evidence exists.
- Current file counts, timings, RSS, process counts, and Orca/Git lifecycle
  counts are one local snapshot, not a performance budget or cleanup mandate.
- Generated prose can validate structural parity but not reader understanding.
- Model behavior remains snapshot-, context-, tool-, and workload-dependent.
- Runtime adoption may require product-code ownership outside this artifact
  refactor.
- Exact historical reconstruction may remain impossible where source events or
  identity joins were never recorded.
- A canonical per-run ledger is not guaranteed until each runtime/provider
  adapter proves writer, readback, identity, and failure behavior.
- Root-cause claims remain unavailable when required join coverage is
  insufficient, even when a plausible narrative exists.
- Reasoning Evidence Retention remains `policy_refs_only_activation_off` until
  its own owner-controlled acceptance and activation.
- The two legacy evidence/review roots remain present until a selected phase
  proves relocation, consumer migration, historical preservation, and safe
  deletion. A report-only exact-set/digest freeze checker now detects drift,
  but it is not a promoted hard gate and grants no deletion authority.

## Companion Plan

Execution ordering and phase contracts are recorded in
[Loop Architecture Artifact-Governance Refactor Roadmap](../../plan/agent-operation/loop-architecture-artifact-governance-refactor/00-roadmap.md).

The durable topic narrative and requirement trace are recorded in
[Work Context And Causal Analysis](solution.md).

## Non-Authority Boundary

This assessment cannot activate that roadmap, select a phase, change an active
plan, accept its own findings, promote a report-only check, rewrite runtime
routing, or authorize any source, provider, Git, or external effect.
