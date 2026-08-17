# Loop Operation Modeling Framework Qualification Roadmap

- Plan ID: `loop-operation-modeling-framework-qualification`
- Plan status: `active`
- Owner: `loop-architecture-framework-qualification-owners`
- Governing package: `artifacts/loop-architecture/package/harness-phase-contract`
- Accepted input commit: `789a4f3c136fd43a5d2a97c74dca3258dcb87f02`
- Accepted input tree: `1101853828b902d0234977badb88f4d2c72749b3`
- Canonical state namespace: `.collab/memory/loop-operation-modeling-framework-qualification/`
- Authority effect: `none`
- Runtime integration: `prohibited`

## Objective

Qualify a replaceable, report-only framework boundary for representing
`artifacts/loop-architecture` operation documents, phase topology, and test
models without transferring phase, authority, approval, settlement, acceptance,
Git, or runtime-effect ownership to a framework.

The plan is separate from the selected six-mode non-runtime roadmap. It may
consume that roadmap and its privacy findings as evidence, but it does not edit,
advance, release, or reinterpret any of its phases.

## Phase Sequence

| Order | Phase                                | Contract                                                                                        | Plan status  |
| ----: | ------------------------------------ | ----------------------------------------------------------------------------------------------- | ------------ |
|    10 | responsibility and adoption fence    | [10-responsibility-and-adoption-fence.md](phases/10-responsibility-and-adoption-fence.md)       | completed    |
|    20 | Langium semantic document graph      | [20-langium-semantic-document-graph.md](phases/20-langium-semantic-document-graph.md)           | completed    |
|    30 | phase topology and policy separation | [30-phase-topology-and-policy-separation.md](phases/30-phase-topology-and-policy-separation.md) | completed    |
|    40 | Unicode and model-based regression   | [40-unicode-and-model-based-regression.md](phases/40-unicode-and-model-based-regression.md)     | selected r10 |
|    50 | non-runtime adoption decision        | [50-non-runtime-adoption-decision.md](phases/50-non-runtime-adoption-decision.md)               | planned      |

Only a digest-bound transition record may complete a phase and select the exact
successor revision. A passing checker, generated AST, statechart, or framework
diagnostic is evidence only.

## Architecture Decision

The provider-neutral semantic owners remain loop-architecture contracts and
pure domain policies. Framework responsibilities are bounded as follows:

- Langium may parse, index, scope, link, and diagnose semantic documents.
- XState may describe legal phase topology and compute pure transition
  candidates.
- JSON Schema may validate interchange-record shape.
- property-based tooling may generate and shrink test inputs.
- Vitest remains the TypeScript module runner and reporting mechanism.
- domain policies alone decide transition admissibility, authority, approval,
  settlement, evidence freshness, invariants, and test-oracle semantics.
- application use cases compose those decisions.
- effect adapters and canonical ledgers remain future runtime concerns and are
  prohibited in this plan.

Framework types must not cross into the domain or application public language.
Generated language outputs remain adapter-owned and replaceable.

Domain implementation uses ubiquitous language, immutable value objects,
explicit consistency boundaries, framework-independent policy objects,
application ports, and composition over inheritance. Tests are layered by
domain invariant, application use case, adapter contract, composition smoke,
and property/model behavior. Immutable Test Data Builders and state-based port
fakes are preferred; framework mocks remain at external-effect boundaries.

## Plan-Wide Scope Fence

Allowed work is limited to this plan, the maintained framework qualification
reference, a provider-neutral responsibility contract, one explicitly selected
tool module in later phases, deterministic offline fixtures/tests, and the
minimum project-structure registrations required by that later module.

The following are prohibited:

- product runtime, prompt ingress, effective routing, persistence, dispatch,
  task mutation, session control, external effect, or enforcement;
- treating Langium document state as operational phase state;
- treating XState transition availability as authority or approval;
- moving canonical mutable state from `.collab/memory/**` into tracked DSL;
- replacing Git or ledger evidence with a framework cache;
- modifying the six-mode revision 9 candidate or advancing its phase;
- storing prompts, transcripts, private reasoning, credentials, runtime
  handles, absolute local paths, or replayable approvals.

## Plan-Wide Completion Contract

- the responsibility contract rejects framework ownership amplification;
- a bounded Langium adapter resolves typed document references and affected
  document candidates without LSP activation;
- a bounded XState adapter evaluates only pure legal topology and has no actors,
  invocation, timers, persistence, or side effects;
- phase, authority, approval, settlement, and freshness decisions remain pure
  domain policies behind application ports;
- Unicode and composed-token regressions include generative coverage and retain
  the current privacy/compatibility distinction;
- test oracles remain domain-owned, fixtures are mutation-isolated, and
  generated failures retain sanitized deterministic replay evidence;
- the existing Vitest runner is reused for a later TypeScript module while the
  artifact contract remains independently runnable with `node:test`;
- JSON Schema and current checker compatibility remain explicit;
- JSON Schema, catalog, and example cardinalities are protected by a bounded
  parity oracle without adopting a runtime schema engine;
- actionable review findings use reproducible evidence, causal confidence,
  solution alternatives, owner decision, candidate-owner correction, and
  distinct independent revalidation;
- reusable review packets bind one exact candidate fingerprint, at least two
  actionable alternatives, protected owner separation, explicit retention
  controls, and a complete status/action matrix;
- the agent-review loop keeps architecture selection policy and investigation
  resolution policy under their declared sibling owners;
- the final decision records adopt, narrow, defer, or reject per responsibility,
  with rollback and no runtime authorization.

## Validation Ladder

Run phase-owned contract tests first, then package typecheck/tests, generated
output drift checks, plan/link/reference checks, `git diff --check`, root
typecheck when a registered module exists, and `npm run fitness` for every
cross-boundary candidate.

## Publication Boundary

This roadmap may publish report-only contracts, source-backed reference
knowledge, a replaceable local tool, and sanitized offline fixtures. It cannot
activate a language server, workflow actor, policy server, runtime hook, or
external delivery. Repository adoption requires the final owner decision;
runtime integration requires a different selected plan.
