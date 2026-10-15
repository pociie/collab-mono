# HITL Hold Resolution And RSI Hardening Roadmap

- Plan ID: `loop-architecture-hitl-hold-rsi-hardening`
- Plan selection: `selected_by_request`
- Objective owner: `loop-hitl-hold-rsi-hardening-owner`
- Bound source commit: `36aa275e1dc3b895be739cec3a302725f727eadd`
- Execution mode: `loop`
- Contribution shape: `one_owner`
- Authority effect: `none`

## Objective

Make coverage gaps and explicit holds actionable without treating every hold as
a user question. The default prompt-driven Composition must distinguish locally
discoverable facts, external evidence, user-owned meaning, material human
decisions, safety or authority blocks, task-local support, and post-settlement
reusable-improvement signals. A Human Decision result may request native-owner
re-evaluation but must never activate a successor. RSI may automatically
generate and validate a bounded candidate after a settled outcome join, and
may emit an automatically invocable source-promotion operation only under an
exact standing authorization, owner acceptance, lifecycle transition,
independent validation, rollback, worktree settlement, pre-read, and effect-
capability boundary.

## Reusable-Artifact Operation Binding

- Objective-owning subject: `loop-hitl-hold-rsi-hardening-owner`.
- Native Component owner: `owner:loop-architecture-adaptation`.
- Native Composition owner: `owner:loop-architecture-composition`.
- Human Decision consumer: `human-decision-contract-specialist`, advisory and
  non-activating.
- Requested outcome: one normalized hold-resolution contract, deterministic
  route, non-compensatory Rubric, Human Decision compatibility bridge,
  native-owner resume correlation, post-settlement RSI observation, examples,
  bounded automation/source-promotion admission, examples, and documentation.
- Success evidence: schema conformance, exact-output and negative cases,
  repeatability, input immutability, order invariance, Component and
  Composition conformance, Human Decision compatibility checks where the local
  dependency is available, documentation links, and repository fitness.
- Non-goals: application logic, provider/runtime adapters, live user contact,
  prompt or answer retention, authority/acceptance inference, unbounded self-
  modification, self-validation, promotion without exact receipts, or
  inventing a reusable Swarm from one gap.
- Bounded discovery surface: Adaptive Execution Control, Default AI Execution
  Control Composition, Human Decision, Six-Mode HITL Feedback, Engineering
  Rubric, reusable Artifact lifecycle, Artifact RSI, and directly referenced
  schemas, tests, and prompt-authoring documentation.
- Material-change signals: gap owner or discoverability, safety or authority
  state, user-owned information class, question fingerprint, correction or
  withdrawal, earliest affected Component, accepted-outcome join, settlement,
  reusable-candidate class, or evidence revision.
  Automation-specific signals also include cycle budget, candidate fingerprint,
  role binding, standing-authorization revision/scope, lifecycle receipt,
  source pre-read, effect state, read-back, and settlement changes.
- Stop conditions: raw interaction content would enter tracked artifacts; an
  unchanged fingerprint would be retried; a Human Decision would be treated as
  activation; an unsettled current execution would be called RSI improvement;
  a promotion would lack standing authorization, owner acceptance, lifecycle
  transition, independent validation, rollback, settlement, or read-back; an
  application/runtime adapter change would be required; or native ownership
  cannot be resolved.

The runtime reusable-artifact selection remains report-only and preserves its
inventory owner/scope unknowns. Those unknown inventory fields do not replace
the exact Component and Composition owner references above.

## Design Decisions

1. `coverage gap` is an observed fact; `hold` is a revision-bound control
   state; HITL is one eligible resolution boundary; RSI is a post-settlement
   improvement evaluation.
2. Adaptive Execution Control owns the hold-resolution algorithm because it
   already owns material-change reassessment, earliest-owner resume, and
   successor-only decisions.
3. The Default Composition owns runtime-only input binding, algorithm
   injection, and exposed decisions. Initial hold normalization is a follow-up
   request prepared from an exact exposed source decision; producers do not
   acquire a dependency on Adaptive Execution Control.
4. `human-decision-loop/v2` owns in-flight human decisions. Six-Mode HITL
   Feedback remains post-completion calibration and cannot release a hold.
5. The Rubric is stage-based and non-compensatory. Mandatory or qualifying
   unknowns cannot be hidden by a total score or lower user burden.
6. A valid Human Decision receipt yields only `reassess_native_owner` and the
   earliest affected Component. The original owner emits any successor.
7. RSI observation is eligible only after settlement and an explicit accepted-
   outcome disposition. One task-local result may be retained without a
   reusable candidate.
8. The observation itself never promotes source. A separate automation-
   admission decision may automatically request candidate generation and
   independent validation, then emit a provider-neutral source-promotion
   operation candidate only when every promotion receipt is exact and current.
9. `promotion_under_standing_authority` is a bounded automation mode, not
   inferred approval. The effect owner still performs the write and must return
   application, read-back, post-effect validation, and settlement receipts.

## Allowed Scope

- `artifacts/loop-architecture/**` for the Component, Composition, algorithm,
  Rubric, schemas, fixtures, tests, registry projections, and guidance owned by
  Loop Architecture;
- `artifacts/agent-loop/work/human-decision/**` only for the additive Loop
  Architecture compatibility consumer;
- `docs/architecture/**` and this selected plan family;
- generated registry, Artifact portfolio, semantic-graph, existing evolution-
  candidate, and shadow-report projections only through their native
  generators when the owned source change requires them; these report-only
  projections retain `sourceMutation: false` and grant no acceptance or
  promotion.

## Ordered Phase Contracts

1. [Phase 10 — Gap Contract And Rubric](phases/10-gap-contract-and-rubric.md)
2. [Phase 20 — Adaptive Resolution Algorithm](phases/20-adaptive-resolution-algorithm.md)
3. [Phase 30 — Composition And Human Decision Bridge](phases/30-composition-and-human-decision-bridge.md)
4. [Phase 40 — Post-Outcome RSI And Prompt Guidance](phases/40-post-outcome-rsi-and-prompt-guidance.md)
5. [Phase 45 — RSI Automation And Source Promotion Admission](phases/45-rsi-automation-and-source-promotion-admission.md)
6. [Phase 50 — Validation And Handoff](phases/50-validation-and-handoff.md)

The roadmap gives ordering only. Each phase document owns its executable
contract; no mutable phase state is stored in `docs/plan/**`.

## Validation Ladder

1. Parse every changed JSON and schema.
2. Run the focused hold-resolution unit and fixture-evaluation tests.
3. Run Adaptive Execution Control Component algorithm evaluation.
4. Run Default Composition input, multi-agent coverage, operability, and
   Composition-conformance checks.
5. Run Human Decision compatibility checks when AJV is available; otherwise
   preserve the dependency gap and run deterministic JSON assertions.
6. Run prompt-authoring evaluation, documentation links or format checks,
   `git diff --check`, and repository fitness.

## Rollback

Rollback by native-owner unit: Adaptive algorithm and ports, Composition
binding and outputs, Human Decision compatibility mapping, post-outcome RSI
projection, and documentation/evaluation guidance. Never roll back unrelated
multi-agent prompting candidate changes already present in the worktree.

