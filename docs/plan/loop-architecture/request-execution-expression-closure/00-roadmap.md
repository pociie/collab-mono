# Loop Architecture Request Execution Expression Closure Roadmap

- Plan ID: `loop-architecture-request-execution-expression-closure`
- Plan status: `completed`
- Roadmap revision: `1`
- Source baseline: `e275132e141090c987e49428dc4086b2f943f068`
- Primary owner: `default-ai-execution-control Composition owner`
- Authority effect: `none`
- Runtime activation: `not selected`
- Related roadmap:
  [Loop Architecture Runtime Realizability](../../agent-operation/loop-architecture-runtime-realizability/00-roadmap.md)

## Objective

Make every request semantic unit and every applicable Default AI Execution
Control Composition surface explicitly visible before work proceeds. A
request-scoped projection must account for the exact prompt-work-request
revision, Composition revision, selected mode and topology, Components and
stages, domain concerns, exposed outputs, reusable Artifact families,
capability fallbacks, and native execution boundaries without copying or
re-owning their meaning.

The result is a closed-world expression projection, not a central functional-
requirement manifest. Native Loops, Components, Workflows, Gates, Agents, and
runtime owners retain their existing semantics. `complete_expression` proves
only that the request and Composition surfaces have explicit dispositions; it
does not prove execution, effect authority, acceptance, delivery, or
settlement.

## Problem Statement

The source Composition checks that its static Components, ports, stages,
injections, and activation tables are closed. The prompt-work-request contract
also preserves engineering objectives, scenarios, constraints, environment,
validation, and acceptance references. There is no single request-scoped,
deterministically checked projection that proves these two closed sets were
joined for the current request.

Without that projection a runtime can load only a convenient subset, omit an
inactive or blocked concern without an explicit `not_required` or `hold`, lose
a user requirement across a handoff, or claim that selecting an Architecture
represented actual operation. Documentation review can notice those failures
afterward, but cannot make omission structurally visible at the execution
boundary.

## Phase Sequence

| Order | Phase                           | Executable contract                                                                   | Entry fence                                                                 |
| ----: | ------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
|    10 | report-only expression contract | [10-report-only-expression-contract.md](phases/10-report-only-expression-contract.md) | exact request and Composition revisions; bounded source owner               |
|    20 | runtime projection adapter      | [20-runtime-projection-adapter.md](phases/20-runtime-projection-adapter.md)           | accepted Phase 10 contract; named runtime ingress and preparation consumers |
|    30 | shadow omission evaluation      | [30-shadow-omission-evaluation.md](phases/30-shadow-omission-evaluation.md)           | tested no-effect adapter; sanitized representative request population       |
|    40 | guarded adoption review         | [40-guarded-adoption-review.md](phases/40-guarded-adoption-review.md)                 | calibrated shadow evidence; rollback; independent owner review              |

The table is dependency order, not mutable phase state. Current selection,
attempts, receipts, and transitions remain runtime-owned and outside
`docs/plan/**`.

The completed planning sequence produced a report-only expression contract, an
optional no-effect runtime handoff, a sanitized evaluation of every file under
`docs/plan/**`, and a guarded-adoption review. The review selected
`continue_report_only_shadow`; completion of this roadmap does not activate the
runtime guard or grant effect authority.

## Target Contract Chain

```text
prompt-work-request/v2
  + exact loop-architecture-component-composition/v2
  + selected six-mode and topology requirement
  -> request-execution-expression/v1
       - exact request semantic-unit partition
       - exact stage and domain-concern partition
       - exact exposed-output partition
       - exact Artifact-family and fallback partition
       - exact native-boundary partition
       - explicit hold / not_required / superseded
  -> runtime preparation adapter
  -> native operation and effect receipts
  -> validation, acceptance, convergence, and delivery
```

## Cross-Phase Invariants

- Preserve one native semantic owner for every requirement and decision.
- Use references and digests; do not copy Component, Loop, Workflow, Gate,
  Agent, or runtime semantics into the projection.
- Every closed inventory is an exact partition. Absence is never interpreted
  as `not_required`.
- `complete_expression` is source-level representation evidence only.
- Keep prompt bodies, transcripts, private reasoning, credentials, personal
  data, provider handles, and mutable runtime state out of tracked source.
- A request, objective, Composition, mode, topology, public contract, effect,
  privacy, or lifecycle change invalidates the affected projection.
- Runtime adapters may consume the projection but may not use it as assignment,
  capability, permission, instruction admission, effect, acceptance, or
  settlement authority.
- Do not add a new Component unless a future independently reviewed gap has its
  own cohesive decision semantics. Phase 10 remains Composition-owned.

## Plan-Wide Validation

Each phase runs its narrow contract tests first. Source changes then run the
Default AI Execution Control input checks, Composition checks, `git diff
--check`, and repository fitness in proportion to the affected boundary.
Runtime adoption additionally requires bilateral producer-consumer contract
tests, stale-revision and omission mutations, no-private-content checks,
rollback, and independent shadow evaluation.

## Stop Conditions

Stop when the request or Composition revision cannot be bound, native ownership
would be duplicated, a semantic unit cannot be deterministically inventoried,
a runtime consumer or rollback path is unknown, tracked source would contain
runtime-private material, or the same rejected fingerprint repeats unchanged.
Report optional Component, provider, or enforcement improvements without
executing them in the current phase.
