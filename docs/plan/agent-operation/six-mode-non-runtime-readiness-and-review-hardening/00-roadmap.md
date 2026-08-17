# Six-Mode Non-Runtime Readiness And Review Hardening Roadmap

- Plan ID: `six-mode-non-runtime-readiness-and-review-hardening`
- Plan status: `active`
- Owner: `six-mode-contract-and-agent-review-owners`
- Governing package: `artifacts/loop-architecture/package/harness-phase-contract`
- Accepted input commit: `22ed49c808e9dd78ef124165cab34932a916b597`
- Accepted input tree: `e245a054477cd366bb080abc53221bab83535598`
- Canonical state namespace: `.collab/memory/six-mode-non-runtime-readiness-and-review-hardening/`
- Authority effect: `none`
- Runtime integration: `prohibited`

## Objective

Increase the deterministic, offline confidence of the accepted six-mode routing
and agent-review contracts without modifying product runtime, prompt ingress,
effective routing, runtime persistence, provider selection, admission, dispatch,
or control behavior. Preserve the accepted Phase 10 candidates as immutable
inputs and keep every existing runtime Phase 20/30 hold in force.

This roadmap is a supplemental execution plan. It does not revise, complete, or
activate either accepted predecessor roadmap. Every executable phase has its own
contract, while mutable attempts, observations, reviews, and transition records
stay under the canonical state namespace.

## Phase Sequence

| Order | Phase                                  | Contract                                                                                            | Plan status |
| ----: | -------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------- |
|    10 | scope replan and runtime fence         | [10-scope-replan-and-runtime-fence.md](phases/10-scope-replan-and-runtime-fence.md)                 | selected    |
|    20 | offline routing corpus and evaluation  | [20-offline-routing-corpus-and-evaluation.md](phases/20-offline-routing-corpus-and-evaluation.md)   | planned     |
|    30 | agent-review contract coverage         | [30-agent-review-contract-coverage.md](phases/30-agent-review-contract-coverage.md)                 | planned     |
|    40 | observability and governance readiness | [40-observability-and-governance-readiness.md](phases/40-observability-and-governance-readiness.md) | planned     |
|    50 | non-runtime acceptance and handoff     | [50-non-runtime-acceptance-and-handoff.md](phases/50-non-runtime-acceptance-and-handoff.md)         | planned     |

Only a digest-bound transition record may complete a phase and make the exact
successor revision ready. Source creation, checker success, reviewer text, Git
state, or an Orca card projection does not advance this roadmap.

## Accepted Inputs And Non-Authority

- Six-mode prompt routing Phase 10 revision 3 is accepted input evidence.
- Agent-review architecture Phase 10 revision 5 is accepted input evidence.
- Their runtime successors remain planned, unselected, and owner-held.
- This plan may reference accepted contracts and extend offline fixtures or
  deterministic validation, but it cannot claim runtime parity, effectiveness,
  activation, calibration, promotion, or authority.

## Architecture Decision

The current request resolves to `orchestration` mode because one serialized
coordinator writer produces each bounded phase candidate and multiple dependent,
independent read-only reviewers contribute to the validated-candidate aggregate.
The primary pattern remains `pipeline`: scope fence -> offline routing corpus ->
agent-review coverage -> observability/governance review -> immutable acceptance
candidate. `generator_validator` and review-only `fan_out_fan_in` are nested
patterns after an immutable candidate exists. The coordinator owns lossless
finding synthesis and resource settlement; reviewers cannot repair, accept,
integrate, or widen authority. This topology does not alter the plan-wide
`authorityEffect: none` or authorize runtime work.

## Plan-Wide Scope Fence

Allowed changes are limited to the selected plan, reusable report-only contract
packages, deterministic checkers/tests/examples, related loop/reference indexes,
and bounded project knowledge corrections. The exact path policy belongs to the
offline evaluation package and is checked against the accepted input commit.

The following are prohibited:

- any `apps/**` product or runtime source change;
- prompt ingress, effective route, runtime adapter, persistence, telemetry,
  provider/model, deployment, environment, or composition change;
- runtime assignment, live pilot, worker dispatch, admission enforcement,
  control promotion, hold release, or successor activation;
- root workspace, TypeScript, Turbo, CI, or deployment configuration change;
- prompt bodies, transcripts, private reasoning, credentials, runtime handles,
  absolute local paths, or high-cardinality identity in tracked artifacts.

## Plan-Wide Completion Contract

- a deterministic path fence rejects runtime or unrelated changes;
- a sanitized offline corpus covers all six modes, unresolved routing,
  reassessment, ownership, authority, and all common architecture patterns;
- every agent-review mode has a positive deterministic conformance case and
  retained negative regressions;
- synthetic observations retain lifecycle and accepted-outcome joins without
  claiming runtime calibration;
- exact candidate validation, independent review eligibility, rollback, and
  worktree settlement are recorded;
- the final disposition says `runtimeIntegrationAuthorized: false`, leaves the
  runtime holds active, and activates no predecessor successor.

## Global Stop Conditions

- accepted input identity or governing contract digest changes unexpectedly;
- the diff reaches a denied path or implies an effective runtime effect;
- offline evidence is presented as live/runtime calibration;
- source, owner, authority, privacy, exact candidate, or settlement state is
  unknown;
- one revision 8 fingerprint is rejected, an equivalent fingerprint repeats
  within a later approved revision, or a later phase reaches its declared
  rejection limit;
- independent validation cannot be separated from candidate authorship at the
  final transition.

## Validation Ladder

Run the new package checks first, then agent-review contract tests, loop/package
and link checks, both predecessor plan checks, this plan checker, `git diff
--check`, and `npm run fitness`. Run the candidate path fence from the accepted
input commit on every material revision.

## Publication Boundary

The plan may publish reusable report-only schemas, examples, tests, references,
and sanitized offline evaluation results. External branch delivery requires a
separate branch-operation decision. Nothing in this plan permits a runtime
Phase 20/30 transition, product integration, enforcement, or production use.
