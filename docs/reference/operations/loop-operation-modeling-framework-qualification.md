# Loop Operation Modeling Framework Qualification

## Knowledge Identity

- Knowledge ID: `knowledge:operation:loop-operation-modeling-framework-qualification`
- Knowledge type: `system`
- Status: `current`
- Scope: `Collab tracked loop-operation documents, report-only phase topology, domain-policy responsibility, and Unicode regression modeling`
- Durable stewardship: `@pociie/domain-agent-runtime`, `@pociie/platform-extensions`, `@pociie/domain-evidence`, and `@pociie/platform-engineering`, with `@judangs` as the current registry steward; phase roles remain separate work assignments
- Tags: `Langium, XState, document-graph, phase, authority, approval, settlement, Unicode, framework, report-only`
- Last reviewed: `2026-08-18`
- Review cadence: `on framework major version, phase protocol, module boundary, canonical document role, or runtime-integration proposal change`
- Content revision: `accepted Phase 10-50 evidence at Phase 50 candidate 34fd5f28f4ed96ec5d1d13632b68cc2a19f22079 plus primary external sources observed through 2026-08-18`
- Projection profile ref: `projection:loop-operation-modeling-framework-qualification/current-v1`

## Summary

Collab can use Langium to represent typed operation documents and their
cross-document references, and can use XState to represent legal phase topology
and pure transition candidates. Neither framework may own phase authority,
approval, settlement facts, acceptance, canonical runtime state, Git effects,
or external effects. Those meanings remain provider-neutral domain policies and
owner decisions composed through application ports.

The accepted predecessor qualification was incremental: JSON Schema stayed the
interchange boundary, Langium was bounded without LSP against synthetic
documents, XState was bounded without actors/effects against the phase
protocol, and direct fast-check exercised Unicode/composed-token boundaries.
Vitest remains the TypeScript module runner, test oracles remain in the domain
model, and immutable builders and port fakes are preferred over
framework-coupled mocks. Runtime integration remains prohibited.

## Scope And Applicability

This page applies to a report-only tool or adapter that reads sanitized tracked
contracts and synthetic fixtures. It supports framework selection, module
placement, responsibility review, test design, and later adoption decisions.

It does not make the current Markdown or JSON inventory a Langium DSL, activate
a language server, run an XState actor, query a policy server, change a phase,
grant authority, accept a candidate, settle a worker, mutate Git, or authorize
runtime integration.

## Composition Purpose

- Objective: preserve loop-architecture semantic ownership while reusing
  language-workbench, statechart, schema, and generative-test infrastructure.
- Intended consumers and use: loop architects, phase-policy owners, tool
  maintainers, privacy/compatibility reviewers, and plan authors deciding a
  bounded framework slice.
- Target refs and revisions: engineering and module operating models, harness
  phase contract, runtime document-management planning evidence, six-mode
  offline privacy contract, and the repository baseline named above.
- Risk class and failure concerns: high; framework authority amplification,
  duplicate canonical sources, state-lifecycle conflation, runtime activation,
  privacy regression, generated-code ownership ambiguity, or unbounded
  migration.
- Context budget: seven local owner-source families, six primary external
  source families, one candidate comparison, and explicit unknown/conflict
  reserve; no prompt or transcript content.
- Work kind and phase: architecture research and non-runtime qualification;
  source implementation requires the selected phase contract.
- Required consumer capabilities: repository read, architecture/contract
  inspection, deterministic CLI tests, package validation, and independent
  privacy/authority review.

## Projection Binding

- Record kind: `knowledge-projection/v1` profile; a material consumer creates an
  exact machine record.
- Projection identity and revision policy:
  `projection:loop-operation-modeling-framework-qualification/current-v1`, revised
  after the Phase 50 owner decision or any owner-source/framework-version
  change.
- Authority policy and governing scope: engineering Tier 0 and harness phase
  authority constraints are non-overridable; this page has
  `authorityEffect: none`.
- Source snapshots: local owner documents at the repository baseline and
  external primary sources observed on 2026-08-17.
- Phase view: responsibility facts, project mapping, candidate dispositions,
  implementation sequence, unknowns, and non-authority boundary.
- Integrity evidence: produced by the consuming Projection packet; this page
  does not embed mutable runtime digests.

## Knowledge Claims

| Claim ID                                | Origin             | Epistemic kind   | Project roles                    | Source authority                       | Normativity | Lifecycle/freshness                     | Overrideability | Statement                                                                                                                                                                                    | Confidence | Source/input refs                                                                                             |
| --------------------------------------- | ------------------ | ---------------- | -------------------------------- | -------------------------------------- | ----------- | --------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------- |
| `claim:omf:langium-document-graph`      | external and local | inference        | operation-document graph adapter | primary external and owner documents   | advisory    | current at observed version             | owner-only      | Langium is qualified to parse, index, scope, link, diagnose, and report affected semantic documents, but not to own operational state or authority.                                          | high       | `source:langium:lifecycle`, `source:langium:scoping`, `source:local:runtime-document-boundary`                |
| `claim:omf:document-lifecycle-separate` | external and local | inference        | architecture validator           | owner documents                        | normative   | current                                 | prohibited      | Langium `Validated` means language diagnostics completed; it does not mean a phase, review, candidate, or integration is accepted.                                                           | high       | `source:langium:lifecycle`, `source:local:phase-protocol`                                                     |
| `claim:omf:xstate-topology-only`        | external and local | inference        | phase-topology adapter           | primary external and owner documents   | advisory    | current at XState v5                    | owner-only      | XState is qualified for legal phase topology, pure transition calculation, and graph-based tests without actors, invocation, timers, persistence, or effects.                                | high       | `source:xstate:transitions`, `source:xstate:guards`, `source:xstate:testing`, `source:local:phase-protocol`   |
| `claim:omf:domain-policy-ownership`     | local              | decision-context | domain and application owners    | engineering and loop owner documents   | normative   | current                                 | prohibited      | Phase admissibility, authority, approval, settlement, and freshness remain framework-independent domain policies; adapters only project or consume their decisions.                          | high       | `source:local:module-model`, `source:local:eom`, `source:local:harness-phase`                                 |
| `claim:omf:json-schema-retained`        | local              | decision-context | interchange-contract owner       | existing package contracts             | advisory    | review on schema strategy change        | owner-only      | JSON Schema remains the interchange shape boundary; Langium and XState must not become the only format validator.                                                                            | high       | `source:local:harness-schemas`, `source:local:six-mode-schema`                                                |
| `claim:omf:unicode-not-automatic`       | external and local | inference        | privacy and compatibility owners | primary external and current checker   | normative   | current                                 | prohibited      | Langium's Chevrotain/JavaScript-regex lexer does not choose the project's Unicode connection or punctuation profile; those policies need explicit versioned domain oracles and tests.        | high       | `source:langium:grammar`, `source:unicode:derived-general-category-17`, `source:unicode:unicode-data-17`      |
| `claim:omf:policy-engines-deferred`     | external and local | decision-context | authority-policy owner           | primary external and engineering owner | advisory    | revisit on accepted policy-runtime need | owner-only      | Cedar, OPA, and Temporal are not selected for this qualification because their authorization/policy/runtime responsibilities exceed or duplicate the bounded non-runtime need.               | medium     | `source:cedar:authorization`, `source:opa:overview`, `source:temporal:overview`, `source:local:runtime-fence` |
| `claim:omf:qualification-not-adoption`  | local              | decision-context | adoption owner                   | completed plan                         | normative   | Phase 50 revision 3 accepted            | prohibited      | Bounded private non-runtime responsibilities may be selected independently, but no qualification or adoption decision implies repository-wide preference or runtime integration.             | high       | `source:local:qualification-plan`                                                                             |
| `claim:omf:ddd-test-oracle`             | external and local | inference        | domain and test owners           | DDD reference and owner documents      | normative   | current                                 | prohibited      | Domain objects and policies own invariants and expected semantics; runners, generators, statecharts, parsers, mocks, and fixtures may observe or exercise them but cannot define them.       | high       | `source:ddd:reference`, `source:local:module-model`, `source:local:domain-tests`                              |
| `claim:omf:vitest-retained`             | external and local | observation      | test infrastructure owner        | repository manifest and Vitest docs    | advisory    | review on runner major/version strategy | owner-only      | Vitest remains the TypeScript module runner; the qualification does not add a competing runner, and Vitest context/mocks remain test infrastructure rather than domain collaborators.        | high       | `source:vitest:context`, `source:vitest:mocking`, `source:local:test-inventory`                               |
| `claim:omf:fast-check-bounded`          | external and local | decision-context | property-test adapter owner      | accepted Phase 40 evidence             | advisory    | current at direct fast-check `4.9.0`    | owner-only      | Direct fast-check is narrowed to test-only generation, shrinking, and deterministic seed/path replay; the optional Vitest connector is rejected and domain policies retain oracle ownership. | high       | `source:fast-check:vitest`, `source:fast-check:model`, `source:local:six-mode-checker`                        |

## Responsibility Model

| Concern                              | Semantic owner                                  | Framework/tool role                                  | Must not infer                             |
| ------------------------------------ | ----------------------------------------------- | ---------------------------------------------------- | ------------------------------------------ |
| document syntax and typed references | loop-operation document contract                | Langium parser, index, scope, linker, diagnostics    | acceptance or authority                    |
| affected-document candidates         | operation-document graph port                   | Langium reference index                              | required rework or invalidation decision   |
| record shape                         | interchange contract                            | JSON Schema validator                                | semantic truth                             |
| legal phase edges                    | phase topology contract                         | XState pure machine/graph                            | current state or permission                |
| transition admissibility             | `PhaseTransitionPolicy`                         | XState guard consumes result                         | authority from a legal edge                |
| authority                            | `AuthorityPolicy` and capability owner          | framework-independent domain decision                | grant from mode, framework, or document    |
| approval                             | `ApprovalPolicy` and decision owner             | framework-independent domain decision                | approval from diagnostic success           |
| settlement                           | `SettlementPolicy` and runtime projection owner | framework-independent reconciliation                 | settlement from worker count or statechart |
| evidence freshness                   | `EvidenceFreshnessPolicy`                       | digest/evidence adapter supplies facts               | freshness from cached reference resolution |
| composition                          | application use case                            | orders policy and topology queries                   | new domain vocabulary                      |
| effect and read-back                 | future runtime/Git/ledger adapter               | excluded from this qualification                     | runtime authorization                      |
| invariant and test oracle            | domain value, aggregate, or policy owner        | runner/generator executes observations               | expected semantics from generated data     |
| fixtures and test doubles            | test contract and application ports             | immutable builder, fake, stub, spy, or boundary mock | authority from a canned fixture            |

## Domain-Driven Test Architecture

The current private qualification module follows the repository's
`domain/application/adapters/composition` dependency direction:

- domain tests use real immutable values and policies and assert observable
  outcomes, invalid construction, invariant preservation, and mutation
  isolation without mocks;
- application tests compose domain policies through ports and prefer
  deterministic state-based in-memory fakes;
- adapter tests run the same application-port contract against a provider
  fixture or bounded sandbox and keep framework types on the adapter side;
- composition tests prove wiring with effects stopped at explicit ports rather
  than repeating domain decision matrices;
- property/model tests use a domain-owned oracle, retain deterministic
  seed/path/replay evidence, and promote only minimal sanitized failures into
  fixed regressions.

Object orientation is applied where an object owns identity, invariants,
policy, or collaboration. Passive interchange records remain immutable types.
Test fixtures use fresh immutable Test Data Builders with domain-named variants;
inheritance is not used merely to share setup. Mocks are reserved for observable
external-effect interactions, while repository and registry collaborations use
port fakes when state is relevant.

The detailed reusable contract is
[Domain-Driven Test Architecture](../../../artifacts/agent-loop/meta/loop-operation-model-inspection/references/domain-driven-test-architecture.md).

## Candidate Dispositions

| Candidate            | Disposition | Selected responsibility                                                | Excluded responsibility                                                              | Revisit trigger                              |
| -------------------- | ----------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------- |
| Langium `4.3.1`      | narrow      | typed AST, cross-reference, scope, dependency index, diagnostics, CLI  | operational lifecycle, authority, approval, settlement, canonical state, LSP/runtime | major version or canonical DSL proposal      |
| XState `5.32.5`      | narrow      | state/edge model, pure transition, named guard inputs, path tests      | actor runtime, invoke, timers, effects, persistence, retry, approval                 | major version or phase protocol change       |
| JSON Schema          | adopt       | interchange structure and closed fields                                | cross-document linking and operational semantics                                     | schema strategy change                       |
| Vitest `4.1.8`       | adopt       | TypeScript suite execution, assertions, type checks, coverage, reports | domain oracle, fixture semantics, phase acceptance                                   | repository runner strategy change            |
| direct fast-check    | narrow      | Unicode/composed-token generators, shrinking, replay                   | production classification and oracle ownership                                       | major version or replay drift                |
| `@fast-check/vitest` | reject      | none                                                                   | duplicate connector/lifecycle surface                                                | runner integration materially changes        |
| Unicode policies     | adopt       | immutable connection, punctuation, locator, and token oracles          | normalization, general sanitizer, runtime redaction                                  | Unicode/runtime/profile change               |
| Cedar                | defer       | possible future principal/action/resource authorization                | multi-outcome phase/settlement/evidence model                                        | accepted bounded authorization use case      |
| OPA/Rego             | defer       | possible future externalized policy decision                           | current pure TypeScript domain-policy replacement                                    | accepted policy-runtime and ownership plan   |
| Temporal             | reject      | none                                                                   | durable runtime workflow execution                                                   | separately selected runtime-integration plan |

## Sources And Provenance

Local owner sources:

- [Engineering Operating Model](../../architecture/engineering-operating-model.md)
  owns decision order, evidence, safety, coupling, and promotion boundaries.
- [Module Operating Model](../../architecture/module-operating-model.md) owns
  domain/application/adapter/composition dependency direction.
- [Harness Phase Contract](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/contract.md)
  and [Phase Operation Protocol](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/references/phase-operation-protocol.md)
  own phase contracts, state, retry, transition, and settlement semantics.
- [Runtime Document Management Contract](../../plan/agent-runtime/ai-execution-mode-evidence-routing-loop/contracts/runtime-document-management.md)
  is planning evidence for document/ledger/projection separation, not active
  runtime authority.
- [Six-Mode Offline Evaluation Contract](../../../artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/contract.md)
  owns the current sanitized offline privacy boundary.
- [Workflow, Loop, And Agent Responsibility Architecture](workflow-loop-agent-responsibility-architecture.md)
  owns workflow/loop/profile/runtime-assignment separation.
- `source:local:test-inventory`: the [root package manifest](../../../package.json)
  and package manifests establish Vitest as the current TypeScript test runner;
  the private `@collab/tool-loop-operation-modeling` package narrows Langium to
  its document-graph adapter, XState to pure topology, and direct fast-check to
  test-only exploration. `@fast-check/vitest` remains unselected and absent; a
  transitive dependency is not an adopted test surface.
- `source:local:domain-tests`: representative
  [session handoff aggregate tests](../../../apps/components/core-domain/agent-runtime/domain/session-handoff/session-handoff.test.ts)
  and
  [runtime disclosure policy tests](../../../apps/components/core-domain/agent-runtime/domain/runtime-context-discovery/runtime-disclosure-admission.test.ts)
  exercise domain-named objects, immutable snapshots, policies, and negative
  invariants without requiring framework-owned semantics.

External primary sources observed through 2026-08-18:

- `source:langium:lifecycle`: [Langium Document Lifecycle](https://langium.org/docs/reference/document-lifecycle/)
  documents AST, index, scope, linking, cross-reference dependency, validation,
  and changed-document rebuilding.
- `source:langium:scoping`: [Langium File-Based Scoping](https://langium.org/docs/recipes/scoping/file-based/)
  shows explicit import/export scoping as an extension rather than a default
  project authorization system.
- `source:langium:cli`: [Langium CLI](https://langium.org/docs/learn/minilogo/customizing_cli/)
  supports parse/validate access without requiring an editor workflow.
- `source:langium:grammar`: [Langium Grammar Language](https://langium.org/docs/reference/grammar-language/)
  states that parsing uses Chevrotain and JavaScript regular expressions.
- `source:xstate:transitions`: [XState Events And Transitions](https://stately.ai/docs/transitions)
  documents pure transition calculation.
- `source:xstate:guards`: [XState Guards](https://stately.ai/docs/guards)
  recommends pure synchronous guards.
- `source:xstate:testing`: [XState Testing](https://stately.ai/docs/testing)
  documents graph/model-based test utilities.
- `source:ddd:reference`: [Domain-Driven Design Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf)
  describes ubiquitous language, immutable value objects, aggregates,
  repositories, services, factories, side-effect-free functions, and explicit
  assertions/invariants.
- `source:vitest:context`: [Vitest Test Context](https://vitest.dev/guide/test-context.html)
  documents typed fixtures and per-test context.
- `source:vitest:mocking`: [Vitest Mocking Functions](https://vitest.dev/guide/mocking/functions)
  distinguishes spies and mocks as test-control mechanisms.
- `source:vitest:types`: [Vitest Type Testing](https://vitest.dev/guide/testing-types.html)
  documents compile-time public type assertions.
- `source:fast-check:vitest`: [fast-check With Vitest](https://fast-check.dev/docs/tutorials/setting-up-your-test-environment/property-based-testing-with-vitest/)
  documents direct use and the optional Vitest connector.
- `source:fast-check:model`: [fast-check Model-Based Testing](https://fast-check.dev/docs/advanced/model-based-testing/)
  documents command generation, shrinking, seed/path/replay material, and
  model/real-system comparison.
- `source:unicode:derived-general-category-17`:
  [Unicode 17 Derived General Category](https://www.unicode.org/Public/17.0.0/ucd/extracted/DerivedGeneralCategory.txt)
  is the primary category source for the pinned Unicode 17 `L/M/N/Pc` delta
  over the repository's supported Unicode 16 runtime baseline.
- `source:unicode:unicode-data-17`:
  [Unicode 17 UnicodeData](https://www.unicode.org/Public/17.0.0/ucd/UnicodeData.txt)
  classifies the single Unicode 17 punctuation addition `U+10ED0` as `Po`.
- `source:testing:doubles`: [Test Double](https://martinfowler.com/bliki/TestDouble.html),
  [Object Mother](https://martinfowler.com/bliki/ObjectMother.html), and
  [Contract Test](https://martinfowler.com/bliki/ContractTest.html) provide the
  fixture/double vocabulary and warn about shared canned-object coupling.
- `source:cedar:authorization`: [Cedar Authorization](https://docs.cedarpolicy.com/auth/authorization.html)
  defines principal/action/resource/context authorization requests and
  allow/deny decisions.
- `source:opa:overview`: [Open Policy Agent](https://www.openpolicyagent.org/docs)
  defines a general-purpose externalized policy engine over structured data.
- `source:temporal:overview`: [Temporal Documentation](https://docs.temporal.io/)
  defines durable workflow execution, which is outside this plan.

External feature documentation is evidence of tool capability, not a claim that
Collab has installed, adopted, secured, or activated the tool.

## Reusable Knowledge Inputs

No `artifacts/knowledge/**` item is selected as decision authority. General DDD,
hexagonal, workflow, and testing theory remains discoverable there if a later
consumer needs a narrower context. This page selects current local owner
contracts and tool primary sources only.

## Selection And Transformation

The selection compared each candidate and test pattern against the engineering decision order:
authority/privacy first, semantic compatibility and convergence second,
maintainability/testability third, and feedback/cost last. Tool marketing and
AI-specific add-ons were excluded. Framework concepts were translated into
project roles and then narrowed by explicit `mustNotOwn` boundaries. Existing
Vitest adoption and domain test idioms were preferred over runner replacement;
direct fast-check `4.9.0` is selected only for the private test-adapter slice.
`@fast-check/vitest` is explicitly rejected and absent. Neither direct nor
transitive package availability transfers oracle or runtime ownership.

This is a lossy project-purpose summary. It does not reproduce complete API
documentation, package metadata, source code, or all alternatives. Version and
integration details must be refreshed in the owning implementation phase.

## Verification Record

- Decision: `revision 5 accepted; revisions 2 through 4 rejected`
- Verified by: `revision 2 independent reviewer; revision 3 independent review observation plus candidate owner reproduction; revision 4 independent reviewer; revision 5 exact-candidate independent revalidation`
- Method: exact predecessor fingerprint binding, local
  source/test/dependency reconciliation, primary external-source comparison,
  catalog/schema substitution and privacy-free-text probes, independent Draft
  2020-12 reproduction, schema/catalog/example parity checks, DDD and test-layer
  responsibility matrices, reusable review-resolution identity/role/lifecycle
  adversarial tests, agent-review YAML ownership tests,
  phase-plan validation, and deterministic contract tests.
- Residual uncertainty: the bounded parity oracle is not a general JSON Schema
  implementation; canonical long-term authoring format, generated-code
  ownership cost, and corpus-scale performance remain unresolved. The private
  module placement and Phase 10-50 acceptance are resolved by their exact
  records.

## Phase 20 Implementation Observation

The selected private module is
`apps/tools/loop-operation-modeling` (`@collab/tool-loop-operation-modeling`).
The observed dependency slice is Langium `4.3.1`, Langium CLI `4.3.0`, and the
retained Vitest `4.1.8` runner. Its provider-neutral domain graph and
application port do not import Langium. The outbound adapter uses only Langium
core services with `EmptyFileSystem`; the inbound CLI reads an explicit bounded
file list. No LSP module, watcher, workspace scan, product-runtime entry, or
existing Markdown/JSON migration is present.

The deterministic qualification matrix covers valid linking, syntax failure,
missing reference, wrong reference type, duplicate operation identifier,
missing import, explicit import-scope violation, dependency cycle, transitive
affected-document projection, invalid changed-document identity, domain
invariants, mutation isolation, and an application port fake. Generated sources
are adapter-owned. The first Phase 20 observation used unsupported Node
`24.16.0` and retained that mismatch as historical evidence. Subsequent
accepted Phase 20-40 candidates were independently validated on supported Node
`22.22.0` and `22.23.1`; the historical observation is not current support
evidence.

The first Phase 20 candidate was independently rejected because duplicate
document diagnostics were made unreachable by strict graph construction, the
package root exposed an importable composition surface, and input bounds did
not cover UTF-8 bytes or changed-document counts. The bounded correction keeps
the strict graph invariant by returning one explicitly `partial` projection for
conflicting document identities, closes the root `exports` map, retains only
the CLI bin, and enforces 64 documents, 256 KiB per document, 4 MiB aggregate,
and changed-ID count no greater than admitted document count before provider
construction. These limits qualify a test tool; they do not define a runtime
document policy.

The bounded correction was independently accepted at exact candidate
`b032fae6221d990915b3c1d3b2137212b2c6ba73`, tree
`5691bbac5fd296b5c5b16e5d16e16bbbcd8b8c00`, and 31-path fingerprint
`sha256:499b54742d6c8e45f2ab2ef14a2ed500a30c64ea2c49d3b65a36235c27d78461`.
That decision qualifies the private Langium responsibility only. It does not
authorize canonical DSL adoption, public import surfaces, LSP, runtime use, or
any phase/authority/approval/settlement effect.

## Phase 30 Implementation Observation

The selected dependency is XState `5.32.5` in the same closed private package.
The provider-neutral domain catalog freezes 11 protocol states and 18 legal
edges against the accepted Python transition reference. The outbound XState
adapter is built from that catalog and imports only `createMachine`,
`initialTransition`, and `transition`. It does not create or start actors and
has no action, invoke, timer, persistence, retry, or external-effect path.

Four explicit domain policies independently consume immutable authority,
approval, settlement, and evidence-freshness facts. The application use case
computes their admission before the statechart transition. The outbound port
receives only a deeply frozen candidate plus topology/policy booleans; it never
receives admission failures, gate decisions, or evidence. The use case retains
separate pre-call primitives, accepts only own data properties from the
provider, captures each untrusted field once, validates that local snapshot,
and rebuilds newly frozen admission and topology snapshots from trusted values.
An XState
guard can consume the minimal projection but cannot create or strengthen its
decision. Fixed domain
matrices prove each policy can block an otherwise legal edge. Adapter tests
exercise all legal transitions, every disallowed state pair, guard denial, and
paths reaching every state; a source-digest checker binds the 11/18 fixture to
the Python reference and executes the actual TypeScript domain topology for an
exact state/edge comparison. The application rejects provider candidate
substitution, false transition claims, wrong result state, topology/policy
mismatch, emitted actions, and attempts to mutate the query candidate or
evaluation request in place. These are report-only topology results, not
operational phase transitions.

## Phase 40 Implementation Observation

The provider-neutral `UnicodeConnectionProfile` owns
`unicode-connection/v1`: Unicode 17 `Letter`, `Mark`, `Number`, and
`Connector_Punctuation` semantics with no normalization. JavaScript's runtime
property predicate covers the repository's Unicode 16 baseline; a deeply
immutable 27-range projection supplies all 4,699 relevant Unicode 17 additions
(4,644 letters, 42 marks, and 13 numbers). Publication-token and bounded-
locator policies compose that single profile rather than owning separate
regular expressions or runtime-version exceptions.

The revision 7 candidate passed privacy review but failed compatibility on the
lower supported Node minor: Node 22.22.0 generated 7,719 cases and treated the
42 new marks as hard boundaries, while Node 22.23.1 generated 7,845. Revision 8
uses a fixed Unicode 17 mark corpus for an exact 7,845-case locator matrix on
both runtimes and checks every code point in the full delta. The change does
not alter `.nvmrc`, engines, manifests, lockfiles, CI, the held checker, public
exports, or runtime integration. Direct fast-check remains a test adapter;
Vitest remains the runner and the domain profile remains the oracle.

Revision 8 stabilized connection categories but its independent privacy lane
found that composed-tail punctuation still depended on runtime `\p{P}`.
`U+10ED0` is `Po` in Unicode 17 and unassigned in the Unicode 16 baseline,
causing 12 privacy misses on Node 22.22.0. Revision 9 adds the provider-neutral
`unicode-punctuation/v1` profile and injects a bounded hard-tail punctuation
policy into direct and span-based locator decisions. The fixed corpus contains
exactly 856 punctuation code points, 832 hard-tail values, and—with colon and
percent probes—26,688 four-wrapper/eight-locator decisions on both supported
Node minors. Two sanitized minimized fixtures retain the failure without
changing the runtime, held checker, or public package boundary.

Revision 9's default generated suite passed, but independent maintenance review
extended the same property and found seed `40003`, path `2479:0`: the domain
correctly prohibited the `U+10ED0` local tail while the Unicode 16 held checker
did not. Revision 10 restores the declared oracle boundary by keeping only the
domain assertion in generated properties. Held-checker results remain in the
fixed 26,688 comparison and version-aware fixtures, and the minimized replay is
executed as an explicit regression. No production source or policy decision is
changed by this correction.

Phase 40 completed at exact revision 10 candidate
`31f1babc2ea214f185ccd20f5abdcb37d65620a8`, tree
`11268f7edb538f867ea025828c770129fbf46c1c`, fingerprint
`sha256:e08b3f54389851a029c1dab9faf87f93b765234140e46d390acdf7423910f5b7`.
Independent privacy and compatibility/maintenance reviewers accepted the same
four-path candidate after cross-minor replay and full matrix validation. This
is qualification evidence for the Phase 50 decision, not runtime adoption or
integration authority.

## Evaluation And Feedback

Phase 10 evaluates responsibility completeness and ownership amplification.
Phase 20 evaluates parsing/linking/impact and module isolation. Phase 30
evaluates topology/reference parity and domain-policy separation. Phase 40
evaluates privacy/compatibility properties. Phase 50 decides adoption per
responsibility. Failed evidence narrows or rejects the candidate; it does not
create authority or trigger an equivalent task.

## Phase 50 Revision 2 Candidate Decision

Revision 1 was rejected by architecture/authority and DDD/maintenance review
for incomplete Phase 10 provenance, stale current-state claims, incomplete
owner/cadence and exact evidence routing, unsafe Unicode rollback wording, an
imprecise production/test import claim, and an incomplete validation handoff.
Privacy/compatibility review found no new behavior or scope issue. Revision 2
corrects only those decision records and adopts responsibilities independently:

- narrow Langium to the private explicit-file document graph and adapter-owned
  generation;
- narrow XState to pure topology and candidate-transition calculation;
- adopt existing JSON Schema interchange contracts and Vitest runner roles;
- narrow direct fast-check to test-only generation/shrink/replay and reject the
  optional Vitest connector;
- adopt provider-neutral Unicode boundary policies;
- defer Cedar and OPA until a separately accepted external policy-runtime use
  case, and reject Temporal for this non-runtime plan.

The complete owner, version, rollback, refresh, evidence, and limitation matrix
is the package's
[Non-Runtime Framework Adoption Decision](../../../apps/tools/loop-operation-modeling/references/non-runtime-adoption-decision.md).
It explicitly records `runtimeIntegrationAuthorized: false`.

## Execution-context Boundary

A consumer may derive `execution-context/v1` only from an exact Projection
revision/digest and the selected phase contract. It may omit deferred candidate
detail but must retain non-overridable authority, privacy, runtime, and
canonical-source constraints. Ephemeral dependency probes, paths, seeds,
runtime observations, and mutable selectors stay under the runtime/private
boundary and must not be persisted here.

## Relationships

- Parent decision support: [Engineering Operating Model](../../architecture/engineering-operating-model.md)
- Responsibility model: [Workflow, Loop, And Agent Responsibility Architecture](workflow-loop-agent-responsibility-architecture.md)
- Phase owner: [Harness Phase Contract](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/contract.md)
- Privacy input: [Six-Mode Offline Evaluation Contract](../../../artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/contract.md)
- Selected execution plan: [Loop Operation Modeling Framework Qualification Roadmap](../../plan/agent-operation/loop-operation-modeling-framework-qualification/00-roadmap.md)
- Provider-neutral responsibility contract:
  [Operation Modeling Framework Contract](../../../artifacts/agent-loop/meta/loop-operation-model-inspection/contract.md)

## Retrieval Cues

Search for `Langium document management`, `typed operation document graph`,
`XState phase topology`, `phase authority approval settlement separation`,
`Unicode connected suffix`, `framework mustNotOwn`, `report-only workflow`, or
`operation modeling framework qualification`.

## Unknowns And Conflicts

- Existing tracked operation documents are Markdown and JSON; selecting a DSL
  as a canonical authoring format would require a separate migration decision.
- Langium generated output and LSP dependencies may exceed the value of the
  document graph for the current corpus.
- XState may duplicate a small static transition catalog unless model-path
  testing and visualization produce accepted maintenance value.
- The selected Unicode 17 connection and punctuation oracles require refresh
  when the supported runtime or Unicode profile changes; generators still
  cannot decide semantics from observed failures.
- Current runtime document registry work is planning history and cannot be
  treated as implemented capability.

## Invalidation And Refresh

Refresh on Langium or XState major version, phase protocol/schema revision,
module-boundary change, accepted canonical DSL proposal, Unicode oracle change,
runtime-integration request, or any independent review that rejects a claim.
The framework qualification owner updates this page; stale claims are excluded
from strict execution contexts until refreshed.

## Non-Authority Boundary

Reading, validating, or updating this page cannot install a dependency, add a
module, create a phase transition, approve a candidate, settle a worker, grant
authority, mutate Git/runtime state, activate LSP/XState/OPA/Temporal, or
authorize runtime integration.

## Change History

- 2026-08-17: initial draft qualification projection created from repository
  owner documents and primary framework sources; independent verification
  remains pending.
- 2026-08-17: independent review rejected revision 2 despite green declared
  checks; revision 3 pins catalog/schema semantics, closes limitation values,
  removes the checker's reliance on transitive Ajv, and corrects dependency
  inventory pending exact-candidate re-review.
- 2026-08-17: revision 3 review reproduced inverted domain-modeling
  cardinalities and exposed a parity-oracle gap; revision 4 restores the
  schema/catalog/example agreement, adds bounded parity regressions, and uses
  the reusable review investigation-and-resolution responsibility split.
- 2026-08-17: revision 4 review accepted the parity repair but rejected YAML
  selection-policy ownership drift and incomplete review-resolution cross-field
  enforcement; revision 5 applies the bounded v1 repair and adversarial tests.
- 2026-08-17: revision 5 passed exact-fingerprint independent revalidation and
  Phase 10 completed through its digest-bound transition; Phase 20 selected the
  private Langium qualification slice recorded above.
- 2026-08-17: Phase 20 candidate 1 independent review rejected duplicate
  document reporting, default package-root exposure, and incomplete input
  bounds; a single bounded correction applies the non-runtime fences described
  in the Phase 20 observation.
- 2026-08-17: Phase 20 bounded correction passed supported-Node independent
  review, completed without integration, and selected the pure XState/domain
  policy qualification as Phase 30; runtime integration remains prohibited.
- 2026-08-17: Phase 30 selected XState 5.32.5 for pure topology evaluation and
  retained authority, approval, settlement, and freshness as separate domain
  policies; exact-candidate independent review remains required.
- 2026-08-17: Phase 30 candidate 1 review rejected incomplete provider
  cross-field validation and a self-consistent rather than executable reference
  check; one bounded correction closes both gaps before revalidation.
- 2026-08-18: Phase 30 correction 1 review reproduced in-place mutation of the
  admission snapshot across the outbound port, permitting candidate substitution
  and authority, approval, settlement, or freshness denial amplification. The
  user approved revision 2, which narrows the port to a deeply immutable
  candidate/topology/policy projection and validates provider output only
  against retained pre-call primitives; runtime integration remains prohibited.
- 2026-08-18: Phase 30 revision 2 candidate 1 review found an accessor-backed
  validation/copy TOCTOU gap. The bounded correction replaced repeated reads
  with own-data single-read snapshots and trusted reconstruction; exact-candidate
  independent review accepted commit `62989603`, Phase 30 completed, and Phase
  40 became the sole selected phase. Runtime integration remains prohibited.
- 2026-08-18: Phase 40 revision 5 passed its declared behavioral matrices but
  independent review rejected duplicate Unicode boundary ownership and an
  enclosing-URI span that hid 14 later local tails. Revision 6 centralizes the
  boundary policy and adds a 96-case precedence-aware nested-span regression;
  exact-candidate privacy and compatibility revalidation remains required.
- 2026-08-18: Phase 40 revision 6 closed all known nested-span privacy misses,
  but both reviewers found that the generic POSIX slash branch bypassed the
  injected policy for marks and connector punctuation. Revision 7 delegates
  that final branch to the same code-point-aware owner and adds isolated safe-
  reference and spy coverage; runtime integration remains prohibited.
- 2026-08-18: Phase 40 revision 7 passed its privacy lane but failed on Node
  22.22.0 because runtime Unicode data changed across supported Node minors.
  Revision 8 pins the complete Unicode 17 `L/M/N/Pc` delta in one domain
  profile and requires exact cross-minor parity without changing the runtime
  contract; exact-candidate review remains required.
- 2026-08-18: Phase 40 revision 8 passed connection compatibility but its
  privacy lane found one Unicode 17 punctuation addition absent from the lower
  runtime table. Revision 9 moves punctuation to a versioned domain profile,
  fixes the 832/26,688 corpora, and retains the minimized failures for
  cross-minor independent revalidation; runtime integration remains
  prohibited.
- 2026-08-18: Phase 40 revision 9 closed the punctuation privacy defect, but a
  deeper fast-check replay exposed an invalid held-parity assertion inside the
  generated domain property. Revision 10 separates those oracles and pins
  replay `2479:0` without changing production behavior; exact-candidate review
  remains required.
- 2026-08-18: independent privacy and compatibility/maintenance review accepted
  the exact Phase 40 revision 10 candidate; Phase 40 completed and selected the
  Phase 50 non-runtime adoption decision. Runtime integration remains
  prohibited.
- 2026-08-18: Phase 50 produced the responsibility-by-responsibility non-runtime
  adoption candidate and rollback/refresh handoff; exact-candidate independent
  review remains required before roadmap completion.
- 2026-08-18: Phase 50 revision 1 received two independent rejections and one
  privacy/compatibility acceptance. Revision 2 binds exact Phase 10-40
  provenance, corrects stale and unsafe maintenance language, and requires a
  new exact-candidate review without source, dependency, or runtime changes.
- 2026-08-18: Phase 50 revision 2 passed every executable check but all three
  reviewers rejected remaining current-state, Unicode replacement,
  snapshot-contract, durable-stewardship, Node-binding, diff-range, and review-
  scope language. Revision 3 corrects only those decision/reference claims and
  requires a new exact-candidate review; runtime integration remains
  prohibited.
- 2026-08-18: independent architecture/authority, privacy/compatibility, and
  DDD/maintenance review accepted exact Phase 50 revision 3 candidate
  `34fd5f28`; Phase 50 and this non-runtime qualification roadmap completed
  without selecting a successor or authorizing runtime integration.
