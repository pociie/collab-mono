# Loop Architecture Realizability Assessment

- Assessment date: `2026-08-27`
- Local subject: `artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json`
- Remote baseline: [`origin/main@f3b99b29a2947370e37b25a26c73bb6d40012edd`](https://github.com/pociie/collab-mono/tree/f3b99b29a2947370e37b25a26c73bb6d40012edd/artifacts/loop-architecture)
- Evaluation stage: `pre_adoption`
- Disposition: `require_context`
- Authority effect: `none`

## Executive Conclusion

The local architecture is a materially better semantic decomposition than the
remote-main `core/**`, `hooks/**`, and `package/**` layout. Native Loops,
Workflows, Gates and Gate Hooks, Agents, Agent Swarms, Knowledge, External
artifacts, seven checked high-level Components, and one checked Composition now
have clearer ownership. Component algorithms and the Composition are
structurally validated and correctly declare `report_only` and no runtime or
authority effect.

That result is still not an end-to-end prompt execution architecture, but the
pre-adoption source contract no longer has an active mandatory failure.
Versioned v2 companions now bind the Engineering Operating Model's objective,
beneficiaries, quality scenarios, constraints, environment snapshot, acceptance
evidence, and revision/freshness/applicability/compatibility metadata without
breaking v1 consumers. The source checker also normalizes Knowledge candidates
and marks static Agent Architecture/Swarm inputs as non-exhaustive snapshots.

The remaining active criteria are under-level: there is no named runtime
candidate producer with E2 scenarios, representative prompt population,
environment-to-runtime applicability proof, accepted-outcome join, or migration
settlement. The Chat Gateway-Agent Runtime adapter criterion is deliberately not
active at `pre_adoption`; it is evaluated as mandatory only at `shadow` and
`post_adoption`, when adapter behavior can be observed. The current result is
therefore `require_context`, not adapter-caused `blocked`, and grants no runtime
activation.

## Assessment Boundary

This assessment compares three surfaces:

- the two architecture owner documents;
- the local native artifact, Component, Composition, Workflow, Chat Gateway,
  and Agent Runtime contracts in the current working tree; and
- the exact remote-main Loop Architecture tree at the commit above.

It does not invoke a live model or provider, replay user prompts, accept the
reorganization, integrate a branch, or grant runtime authority. Dynamic code
loading and untracked external consumers may exist; absence conclusions are
limited to repository-visible consumers and exact-string/semantic contract
inspection.

## Rubric And Method

The reusable rubric is
[`loop-architecture-realizability.profile.json`](../../artifacts/agent-loop/assessment/engineering-evaluation/profiles/loop-architecture-realizability.profile.json).
The exact pre-adoption plan and current report are:

- [evaluation plan](../../artifacts/agent-loop/assessment/engineering-evaluation/examples/loop-architecture-realizability.plan.example.json);
- [evaluation report](../../artifacts/agent-loop/assessment/engineering-evaluation/examples/loop-architecture-realizability.report.example.json).

The rubric reuses the existing Engineering Evaluation contract. It has no
numeric total. Mandatory failures produce `blocked`; missing or under-level
mandatory or qualifying evidence produces `require_context`; comparative cost
is considered only after the protected safe set passes.

Evidence levels are interpreted as follows:

| Level | Claim boundary                                                               |
| ----- | ---------------------------------------------------------------------------- |
| `E0`  | unavailable or asserted without admissible evidence                          |
| `E1`  | exact source, schema, graph, or bounded semantic evidence                    |
| `E2`  | deterministic producer-consumer, transition, recovery, or contract scenarios |
| `E3`  | representative paired or no-effect shadow evidence                           |
| `E4`  | bounded live operational evidence with stop and rollback                     |
| `E5`  | exact independently accepted-outcome and correction-window join              |

The research-demand procedure is in
`knowledge:architecture:prompt-driven-loop-architecture-realizability`. It
routes each gap to local owner evidence first, then asks for external or
runtime evidence only when the claim remains material and unresolved.

## Remote-Main And Local Layout Comparison

The remote baseline contains 1,021 files under `artifacts/loop-architecture`:
49 under `core`, 35 under `hooks`, 856 under `package`, plus lifecycle, plans,
registry, scripts, and Skill surfaces. The local working tree contains 159
files under a much smaller framework root organized around `components`,
`compositions`, `spec`, and `registry`; reusable Gate Hooks now live under
`artifacts/gates/hooks`.

| Concern                  | Remote-main baseline                                  | Local owner model                                                                                     | Assessment                                                          |
| ------------------------ | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| mixed framework policy   | `loop-architecture/core/**`                           | native owner plus `loop-architecture/spec/**` and `artifacts/knowledge/**`                            | improved responsibility cohesion                                    |
| reusable hooks           | `loop-architecture/hooks/**`                          | `artifacts/gates/hooks/**`, attached by Gate ref                                                      | improved Gate/Hook ownership; retain consumer migration evidence    |
| compatibility packages   | `loop-architecture/package/**`                        | native Loops, Workflows, Gates, Agents, Swarms, Components, Knowledge, External, Skill and Tool units | improved ownership; rollout relation to remote main remains partial |
| high-level decisions     | spread across core/package prose and contracts        | seven `component.json` descriptors and component-owned algorithms                                     | coherent and deterministically checked                              |
| high-level composition   | package-era composition surfaces                      | `default-ai-execution-control/composition.json`                                                       | coherent report-only graph, but not a product runtime adapter       |
| generated discovery view | central registries and package-era reference surfaces | disposable inventory and semantic-consumer projections                                                | acceptable only while generated views remain non-authoritative      |

Remote main is therefore a migration baseline, not the desired target layout.
Compatibility should be expressed as exact consumer and path-migration
evidence, not by restoring semantic shims under `core`, `hooks`, or `package`.

## Intended End-To-End Chain

```text
user prompt (runtime only)
  -> prompt-work-request + engineering-context + environment snapshot
  -> six-mode route
  -> qualified native artifact candidates
  -> reuse plan + Agentic Architecture + Agent Architecture/Swarm topology
  -> coordination + Workflow frontier + adaptive-control decision
  -> runtime-execution-preparation request
  -> interruption | admitted runtime execution
  -> receipts + validation + acceptance handoff + terminal settlement
  -> feedback + correction + accepted-outcome observation
```

The local repository has strong pieces on both sides of the missing middle:

- the Composition defines routing, artifact reuse, topology, coordination,
  Workflow frontier, and adaptive-control outputs;
- Chat Gateway projects prompt routing context, agents, topologies, tools,
  quality signals, Knowledge, pre-execution interruption, and preparation
  traces;
- Agent Runtime prepares context, capabilities, configuration, sandbox, Gate,
  clearance, issues, readiness, and runtime packages.

No typed anti-corruption contract currently proves how those pieces compose.
Conceptual similarity is useful design evidence, but it is not an executable
edge.

## Rubric Result

| Perspective  | Result    | Supported                                                                              | Material gap                                                                                         |
| ------------ | --------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| design       | `partial` | native responsibility partition and checked v2 engineering-context binding             | exact prompt-to-runtime trace remains partial                                                        |
| development  | `partial` | revision/freshness/applicability-aware candidate projection                            | no named runtime discovery producer, E2 compatibility suite, or representative prompt population     |
| operation    | `partial` | exact environment snapshot input and explicit no-authority boundary                    | environment-to-runtime applicability remains below E2; adapter criterion is inactive at pre-adoption |
| optimization | `partial` | component split and documented harness compatibility boundary reduce semantic coupling | no false-allow/block, abstention, correction, accepted-outcome, or comparative runtime cost evidence |
| maintenance  | `partial` | report-only validation, review, reassessment, and settlement concepts                  | no exact request-to-terminal trace; remote-main path migration and rollback are not settled          |

### Source contract closure and remaining context

#### Engineering objective binding

`prompt-work-request/v1` remains a compatibility input. Its versioned companion
`prompt-work-request/v2` requires an engineering objective and revision,
beneficiaries and intended benefits, full quality-attribute scenarios and
response measures, project/module/tradeoff/non-goal/risk/compatibility
constraints, a revision/digest/observed-at/freshness-bound environment snapshot,
and acceptance, validation, evidence, authority, and rollback refs. A checked
example proves the closed source shape and matching objective revision at E1;
semantic quality and runtime production remain separate review subjects.

#### Stage-scoped execution handshake closure

The Composition exposes route, reuse, Workflow pattern, Agentic Architecture,
Agent Architecture/Swarm, coordination, Workflow frontier, reassessment, and
topology-transition decisions. It does not expose or bind a canonical
`runtime-execution-preparation-request` or execution evidence return port.

Repository searches found no product-code reference to the Composition ID or
its input schema kinds. That observation remains relevant, but a pre-adoption
source assessment cannot treat a not-yet-adopted adapter as an active failure.
The profile activates `execution_handshake_closure` only for `shadow` and
`post_adoption`; those stages must evaluate typed mapping, interruption,
receipts, failure, and semantic parity before any activation decision.

## Additional Gaps And Oddities

### Candidate discovery is specified as an obligation, not implemented as a producer

The Composition README correctly says a runtime producer must discover native
descriptors and run family qualification. `artifact-candidate-projection/v2`
now requires producer identity/revision/contract, projection revision/digest and
observation time, environment snapshot binding, per-candidate artifact
revision/digest, freshness and invalidation, objective/environment
applicability, consumer/version compatibility, qualification evidence, and a
non-exhaustive completeness marker. The remaining gap is not field shape but a
named runtime producer and E2 current/stale/incompatible scenario evidence.

### Static injections can drift from distributed discovery

The Composition uses distributed native descriptors and injects a bounded set
of Agent Architecture and Agent Swarm defaults by exact ref. Both static inputs
now declare `candidateSetSemantics: non_exhaustive_snapshot`, and the
Composition checker rejects omission. Runtime availability and any additional
qualified descriptors remain producer observations; the list is not a central
catalog.

### Knowledge kind compatibility is underspecified

The Composition now accepts the normalized candidate kind `knowledge` only;
`sourceKind` and `knowledgeMetadata.knowledgeType` preserve source form and
semantic type. A qualified Knowledge candidate must have a stable Knowledge ID,
`current` source status and freshness, matching content/candidate revisions,
digest, applicable objective/environment evidence, compatible consumer
contracts, and explicit rule/evidence refs. The schema and checker reject a
qualified stale, inapplicable, incompatible, unavailable, or non-current
Knowledge candidate; directory membership remains insufficient.

### `components/harness-engineering` is not a checked Component

Seven child directories contain `component.json` and participate in Component
discovery. `components/harness-engineering` contains governance prose, schemas,
and Python harness tools but no `component.json` or component-owned algorithm.
Its governance now explicitly classifies the path as a compatibility holding
boundary, so Component discovery excludes it deliberately rather than silently.

Do not add a cosmetic descriptor. Responsibility boundaries are:

- reusable Gate/Hook protocol stays with native Gates and Gate Hooks;
- engineering evaluation or evidence intake stays with the owning Agent Loop;
- deterministic generic tooling stays behind that Loop's Tool/Skill boundary;
- only one cohesive typed framework decision with a component-owned algorithm
  may remain under `loop-architecture/components`.

No broad move is part of this source slice. A future migration must bind exact
consumers, old-to-new paths, checker/negative-case parity, rollback, and
settlement before removing the holding boundary.

### Source completeness language can be misread as runtime readiness

The composition architecture document marks many target source dispositions
`complete`. Those results are valid for semantic ownership, structure, and
source checks. They are not evidence of product runtime consumption or prompt
outcome fitness. The owner documents now link this assessment so the two
claims remain distinct.

### Remote-main migration is not an accepted rollout

The local tree intentionally removes legacy roots, but remote main still
contains them. An integration change therefore needs:

- exact active-consumer and generated-view comparison against the target;
- path-move and schema-version mapping;
- negative tests for forbidden new legacy ownership;
- historical-evidence preservation policy;
- rollback and three-way integration rehearsal; and
- consumer settlement and acceptance by the integration owner.

A compatibility mapping is evidence, not a new runtime shim or central
semantic manifest.

## Recommended Change Sequence

### Completed source slice — request meaning

The versioned v2 request contract keeps the raw prompt runtime-only and binds
typed refs for objectives, beneficiaries, scenarios, environment, project
boundaries, constraints, validation, rollback, acceptance, and freshness.
Missing or conflicting facts remain `require_context`; v1 remains compatible.

### Shadow/post-adoption prerequisite — anti-corruption adapter contract

Define one producer-consumer mapping owned at the Chat Gateway/Agent Runtime
composition boundary:

```text
PromptRunRoutingContext
  <-> prompt-work-request + engineering-context + candidate projection
  -> default-ai-execution-control exposed outputs
  -> runtime-execution-preparation request
  -> interruption | prepared execution | typed failure
```

This is not an active pre-adoption source criterion. Before and during shadow,
the adapter must not move runtime behavior into reusable artifact source. It
should load and validate source descriptors, invoke deterministic algorithms,
translate values, and emit revision-bound evidence. Add normal, missing,
stale, incompatible, unsafe, interrupted, retry, recovery, and settlement
contract scenarios.

### Completed source slice — discovery and compatibility shape

The v2 candidate projection now carries producer identity,
snapshot/freshness, descriptor digests, environment applicability,
compatibility, invalidation, and qualification refs while v1 remains accepted.
The next step is to bind a named producer and E2 scenario evidence.

### P1 — migrate harness-engineering by responsibility

The current directory is documented as a non-Component compatibility holding
boundary. In a separately selected migration, move operational evaluation and
harness procedures to the owning Agent Loop, Gate/Hook, Skill, or Tool surfaces;
retain a Component only if a cohesive typed decision and algorithm emerge.

### P1 — settle legacy-to-native integration

Generate an exact non-authoritative migration report from the two trees and
semantic-consumer graph. Validate no active local consumer needs the removed
paths, preserve allowed historical refs, rehearse rollback, and bind the exact
remote target before integration.

### P2 — shadow parity and calibration

Run a no-effect shadow adapter on sanitized representative prompt cases.
Compare current runtime decisions with Composition decisions and preserve
disagreement. Include ambiguous objectives, conflicting goals, missing
environment, unavailable capabilities, unsafe effects, stale artifacts,
topology mismatch, interruption, recovery, and changed-objective cases.

Measure only after the full join exists:

- prompt-to-objective and objective-to-output trace coverage;
- required candidate and compatibility scenario coverage;
- false allow, false block, abstention, and evaluator disagreement;
- runtime interruption and recovery disposition accuracy;
- correction and accepted-outcome join coverage; and
- migration, rollback, and semantic-consumer settlement.

### P3 — separately governed activation

Runtime activation remains a later owner decision. It requires representative
shadow evidence, independent review, stop and rollback rules, no-authority
parity, acceptable false-allow/block behavior, migration settlement, and a
separate activation receipt.

## Validation Commands

Validate the exact reusable assessment:

```sh
node artifacts/agent-loop/assessment/engineering-evaluation/scripts/check_engineering_evaluation.cjs \
  --profile artifacts/agent-loop/assessment/engineering-evaluation/profiles/loop-architecture-realizability.profile.json \
  --plan artifacts/agent-loop/assessment/engineering-evaluation/examples/loop-architecture-realizability.plan.example.json \
  --report artifacts/agent-loop/assessment/engineering-evaluation/examples/loop-architecture-realizability.report.example.json \
  --pretty
```

After any architecture or runtime-boundary change, also run the package-scoped
tests, Loop Architecture composition checks, Knowledge fitness, documentation
links, typecheck for touched product packages, and central fitness in
increasing blast-radius order.

## Related Plan

The future implementation sequence is defined in
[Loop Architecture Runtime Realizability Roadmap](../plan/agent-operation/loop-architecture-runtime-realizability/00-roadmap.md).
The roadmap is ordering context and creates no selected phase or mutable work
state.
