# Plan-Bound Agent Swarm Orchestration Roadmap

## Purpose

Make `loop` and `orchestration` execution structurally verifiable instead of
depending on descriptive prompt wording. A `loop` must enter through an exact
plan and active phase contract. `orchestration` must additionally bind a
domain-evidence map, an evidence-selected Agent Architecture and Agent Swarm,
role-specific contribution contracts, and a post-operation Swarm receipt.

This roadmap is ordering context. Mutable assignments, provider handles, raw
messages, prompt bodies, transcripts, private reasoning, and live worker state
remain outside `docs/plan/**` and reusable source.

## Bound Request

- Baseline source revision: `1bf67e8ca1b9806dce130796bc772c1d9a01a4e2`.
- Request relation: `continue_objective`.
- Effective primary mode: `loop`.
- Objective-owning subject: one serialized Loop Architecture integration Agent.
- Execution surface: current task-root worktree, single writer, no parallel
  source-writing lane.
- Admitted candidate state: existing uncommitted changes inside
  `artifacts/loop-architecture/**` that support the same user-directed
  architecture improvement.
- Preserved state: unrelated dirty paths, including every `apps/**` path, are
  outside this operation and must not be changed or reverted.

## Requested Outcome

1. `loop` rejects execution entry when an exact plan, active phase, readiness
   decision, or digest binding is absent or stale.
2. `orchestration` inherits the plan gate and additionally requires an actual
   Agent Architecture plus Agent Swarm; a coordinator-only fallback cannot be
   reported as successful orchestration.
3. Domain research is decomposed into evidence-bearing questions and material
   contributions, then bound to expert responsibility, output, validation, and
   aggregation contracts. A role title alone is not expertise evidence.
4. Workflow-pattern selection remains evidence-driven across all supported
   patterns; mode, worker count, domain count, and baseline preference do not
   force a pattern.
5. Selection, activation, operation, contribution delivery, validation,
   aggregation, and settlement are separately evidenced. A selected Swarm is
   not proof that a Swarm ran.
6. Prompt-assistance examples remain reference-only and are evaluated with
   positive, edge, stale, and adversarial fixtures.

## Phase Order

| Order | Phase                                                                                               | Native owner                                   | Durable result                                               |
| ----- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------ |
| 10    | [Plan admission and mode invariants](phases/10-plan-admission-and-mode-invariants.md)               | execution-plan admission and execution routing | plan/phase admission decision and explicit mode obligations  |
| 20    | [Domain research and expert projection](phases/20-domain-research-and-expert-projection.md)         | work-pattern context resolution                | question-to-contribution-to-expert coverage decision         |
| 30    | [Swarm operation and contribution evidence](phases/30-swarm-operation-and-contribution-evidence.md) | Agent Architecture coordination                | actual Swarm operation receipt and artifact ledger closure   |
| 40    | [Prompt contracts, rubric, and evaluation](phases/40-prompt-contract-rubric-and-evaluation.md)      | prompt-assistance and evaluation owners        | reference-only examples and non-compensatory cases           |
| 50    | [Composition integration and validation](phases/50-composition-integration-and-validation.md)       | default AI execution-control Composition       | typed end-to-end stage/edge integration and fitness evidence |

No phase advances from this roadmap alone. Each phase is executable only under
its own contract below, and all phases execute serially in the current request.

The immutable implementation and validation snapshot for this execution is
[implementation-evidence.md](implementation-evidence.md). It records delivered
contracts, focused checks, and repository-wide residuals without acting as
mutable phase state or acceptance authority.

## Cross-Cutting Invariants

- Six-mode routing precedes Workflow pattern, Agent Architecture, Agent Swarm,
  worker count, and coordination selection.
- Plans are mandatory only where mode policy requires them, but missing or stale
  plan evidence in `loop` or `orchestration` is a non-compensatory hold.
- `orchestration` means multiple material contributions coordinated by an
  Architecture and an actual Swarm operation. A single writer, helper call, or
  coordinator label does not satisfy it.
- Pattern qualification compares activation evidence and disqualifiers first;
  structural cost is only a tie-break among fully qualified candidates.
- Domain concerns, competency questions, responsibility classes, material
  contributions, runtime members, validators, and aggregators remain distinct.
- Every required contribution has one content-bound artifact packet, validator
  disposition, and ledger row. Communication volume is not an artifact.
- Mandatory rubric failures cannot be offset by a score or by passing
  comparative criteria.
- Component and Composition outputs remain report-only and grant no execution,
  effect, approval, acceptance, integration, promotion, or settlement authority.

## Success Evidence

- closed schemas and deterministic implementations for plan admission, domain
  expertise coverage, and Swarm operation evidence;
- positive and adversarial cases covering missing/stale plan, absent Swarm,
  forced-pattern attempts, expert-title-only assignments, missing artifacts,
  unresolved dissent, and unsettled members;
- Component descriptors, compliance traces, Composition stages/edges, and
  pre-route documentation agree on the same ordering;
- focused Python/Node test suites and the Loop Architecture composition checker
  pass; broader fitness is run and any unrelated failures are reported.

## Stop And Replan

Stop rather than widen scope when implementation would require an `apps/**`
change, provider-specific runtime commands, live agent dispatch, raw prompt or
transcript retention, authority synthesis, automatic acceptance, or automatic
source promotion. Replan after a repeated unchanged failure fingerprint, a
changed native-owner contract, or a stale source/plan digest.
