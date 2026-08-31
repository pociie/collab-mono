# Workflow Pattern Extensibility V2 Implementation And Migration Plan

Status: historical implementation contract relocated from the reusable
artifact root. It records the completed artifact-only slice based on
commit `161460d6e618afbcedf447a9b9faf8b00c98167d`.

This plan records the independently reviewed redesign selected by task
`task_31e974398841`. It is execution guidance, not runtime state, review
acceptance, integration authority, or settlement evidence.

## Routing Decision

The six-mode routing catalog selects `loop`: the slice has one bounded writer,
local artifact mutation, a multi-phase temporal shape, explicit checkpoints,
and finite validation/rollback. The execution pattern is `pipeline` because
registry, record/executor, migration, projection, and validation outputs are
ordered dependencies. The coordinator's wider operation may be
`orchestration`; that does not turn provider identity or this one-owner slice
into a workflow pattern.

Unknowns are preserved: independent review acceptance and downstream consumer
migration remain outside this worker's authority. Material changes to scope,
effect, contribution shape, capability, lifecycle readiness, or acceptance
criteria require re-routing.

## Review Findings Incorporated

- The six existing patterns are the closed owner-reviewed canonical kernel set,
  not an exhaustive set of provider or context strategies.
- Pattern metadata and canonical examples need one machine-readable owner.
- Provider/runtime operation belongs in a separately federated execution
  strategy registry.
- Version 1 over-requires worker/prompt receipts and conflates generic execution
  units with a particular orchestration surface.
- Delivery adapters need checked parent extension instead of a hard-coded
  pattern-to-adapter map.
- Dynamic-loop legacy aliases currently cannot always resolve to executable
  canonical kernels.
- Responsibility roles need reusable slot metadata and late-bound profiles.
- Canonical teaching examples must not inherit fan-out interruption, resume, or
  output-accounting semantics across unrelated patterns.
- Documentation projections must derive protocol/example truth from registries;
  editorial overrides may only add keyed prose.
- Canonical fan-out must preserve independent lanes with one shared input and
  direct lane-to-synthesis handoffs; all six kernels need adversarial semantic
  topology coverage.
- Selected Orca strategies need one non-reusable correlated Task, Dispatch,
  worker, terminal, claim, and receipt row per unit; accepted validation needs
  typed independent evidence on the exact candidate digest and criteria
  revision; delivery repeats that digest; and convergence needs a separately
  bound/digested resource universe whose owner and expected disposition match
  every settlement row.
- The dynamic v1 schema and compatibility alias registry must expose the same
  alias set, third-party profiles must resolve exactly, and all registry IDs
  and repository refs must fail closed on collision or escape.
- Migration validates its v1 source first, points to source evidence rather
  than fabricating receipts, and never promotes a `require_context` projection
  as accepted v2 evidence.
- Executability requires evidenced lifecycle selection; fan-out, expert,
  supervisor, and hierarchy candidates resolve only from their declared
  synthesis, specialist, or root output; topology-required handoffs must be
  acknowledged; selection and capability evidence cannot stand in for
  acceptance evidence; and supervisor worker caps count correlated
  orchestration worker resources rather than assignee labels alone.
- Independent validation and acceptance evidence cannot self-attest with any
  semantically known input, runtime, output, handoff, present/classification,
  or candidate ref; external validator evidence remains a distinct typed ref.
- Delivery adapter ancestry is an exact ordered acyclic child-to-root lineage,
  not unordered membership. Dynamic blueprint stacks admit canonical kernel IDs
  directly as well as the closed compatibility aliases.
- Portable refs reject Windows drive-relative and every tilde-user form before
  migration or v2 propagation. Unit states, output accounting, and lifecycle
  completion remain joined while legitimate terminal classifications stay valid.
- Candidate-owned validation exclusion now uses explicit typed identity
  collection across registry/semantic-validator/policy/strategy/delivery/
  profile/kernel/slot/parent-chain IDs and all record, resource, input, output,
  handoff, candidate, lifecycle, and runtime identities. It does not use field
  suffixes, and distinct typed external validation evidence remains valid.
- Delivery reaches `delivered` only with exact independent accepted validation
  and reached acceptance/convergence; pending, ready, skipped, failed, and
  blocked remain non-delivery dispositions. Lifecycle slots accept only their
  own reached state or `not_reached` in one monotone prefix. Unit and output
  states form a full join: pending/active units have pending incomplete
  accounting, classified units have valid non-present classifications, and
  completed units have present outputs.

## Scope And Compatibility

Owned scope is `artifacts/**`, excluding `artifacts/knowledge/**`. Version 1
schema, examples, and reader remain readable and are explicitly
compatibility-only. New execution uses v2; deterministic migration preserves a
source ref/digest and returns `require_context` when the source cannot prove an
execution strategy. Public pattern IDs stay stable.

No Git remote, PR, provider, runtime, worktree metadata, tracked prompt body,
private reasoning, transcript, secret, or mutable runtime handle is in scope.

## Phases

| Order | Phase                               | Contract                                                                                      | Completion evidence                                                   | Downstream status |
| ----- | ----------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------- |
| 1     | Registry foundation                 | [10-registry-foundation.md](phases/10-registry-foundation.md)                                 | kernel, strategy, delivery, and responsibility registries validate    | selected          |
| 2     | V2 execution and migration          | [20-v2-execution-and-migration.md](phases/20-v2-execution-and-migration.md)                   | v2 dispatch, executor, examples, and deterministic migration validate | pending phase 1   |
| 3     | Dynamic and documentation alignment | [30-dynamic-and-documentation-alignment.md](phases/30-dynamic-and-documentation-alignment.md) | aliases resolve and generated views are drift-free                    | pending phase 2   |
| 4     | Validation and handoff              | [40-validation-and-handoff.md](phases/40-validation-and-handoff.md)                           | focused checks, fitness, diff check, and artifact-only commit         | pending phase 3   |

Mutable phase advancement is not recorded here. Worker completion cannot imply
phase acceptance, integration, or convergence.

## Acceptance Tests

- Registry schema plus semantic checks cover all six kernels and all strategy,
  responsibility, and delivery refs.
- Positive and negative tests reject unknown kernels/parents, cycles, adapter
  mismatch, invariant weakening, provider-as-pattern, duplicate registry IDs,
  repository-escaping refs, unresolvable profiles, and invalid provider or
  capability evidence.
- Kernel-specific adversaries cover reversed pipeline order and non-terminal
  delivery, serialized or same-owner fan-out with reused/uncorrelated receipts,
  router-owned expert contribution, missing expert route reasons,
  generator/validation criteria drift and repeated fingerprints, supervisor
  worker-cap/task mapping and handoff failures, and invalid hierarchy
  parent/depth or missing child-to-parent handoff topology.
- Lifecycle and terminal-output adversaries reject unselected execution,
  undeclared validation/delivery candidates for fan-out, expert, supervisor,
  and hierarchy, and rejected or blocked topology-required handoffs.
- Accepted/converged adversaries reject typed validation evidence that reuses
  selection, capability, or any Task/Dispatch/worker/terminal/claim/unit/runtime
  receipt or resource identity, delivery digest substitution,
  supervisor worker-label aliasing across distinct correlated worker resources,
  self-declared unit-only
  settlement, missing Task/Dispatch/worker/terminal/claim coverage, and
  resource owner/disposition drift.
- Acceptance non-reuse adversaries include exact input, unit, output,
  `presentEvidenceRef`, `handoff:1`, validation candidate, and delivery
  candidate identities while preserving a distinct external validator ref.
- Parameterized acceptance non-reuse adversaries cover every explicit identity
  class, including all three registry refs, semantic validator, policy,
  strategy, adapter, profile, kernel, slot, parent chain, candidate digest,
  lifecycle evidence, resources, and all Orca runtime identity families.
- Six-kernel delivery matrices reject `delivered` beside pending validation or
  not-reached acceptance and accept exact independent accepted/converged
  evidence; pending, ready, skipped, failed, and blocked dispositions remain
  schema-valid. Full cross-slot lifecycle mutations reject every reached state
  in every foreign slot and every non-prefix reach.
- Six-kernel unit/output matrices require pending entries plus incomplete
  accounting for pending/active units, present entries for completed units, and
  kernel-valid non-present entries for classified units while retaining valid
  mixed fan-out and supervisor cases.
- Delivery lineage tests accept the exact child→moderated-debate→baseline chain
  and reject child→baseline→moderated-debate; completed lifecycle and present
  output tests reject pending/active units, and classified units require
  non-present typed accounting.
- Every canonical kernel has a v2 example checked through version dispatch.
- A deterministic local pipeline validates without prompt or worker receipts.
- Blocked/classified accounting validates without fabricated present output.
- `moderated_debate` extends `generator_validator` and executes through the v2
  executor without framework code changes.
- V1 fixtures remain readable; migration is deterministic, source-bound,
  rejects invalid v1 and non-portable source refs, preserves deferred
  non-present output accounting without fabricated evidence, and remains
  non-accepted while strategy context is missing.
- Dynamic blueprints pass canonical kernel IDs through unchanged and resolve
  every schema-valid legacy alias to kernels plus modifiers. The schema is the
  exact union of canonical IDs and compatibility aliases, with no arbitrary or
  registry-only values, and aliases use only the pinned canonical registry ref.
- Generated pattern and execution-strategy views have no source drift.
- Focused checks, loop registry/link checks, `git diff --check`, and
  `npm run fitness` pass or report exact unrelated baseline failures.

## Rollback

Rollback is removal of the v2 registries, v2 record/executor/migrator, generated
v2 views, and dynamic resolution additions, followed by restoration of the
v1-dispatch wrapper. V1 files remain unchanged enough to keep their original
reader and fixtures available throughout rollback. A failed invariant or
untranslatable blueprint stops the slice; it is not bypassed with an alias or
provider-specific pattern.

## Downstream Migration Ledger

| Consumer                           | Status             | Compatibility / next action                                                         |
| ---------------------------------- | ------------------ | ----------------------------------------------------------------------------------- |
| v1 execution fixtures              | compatibility-only | readable; migrate on write                                                          |
| new execution records              | selected           | emit v2 from kernel and strategy registries                                         |
| dynamic-loop blueprint v1          | selected           | resolve legacy aliases; retain blueprint version                                    |
| session-slice delivery v1 registry | compatible         | v2 resolver consumes a new extensible registry without mutating the historical file |
| documentation surface catalog      | selected           | project kernel and strategy truth from registries                                   |
| external/provider runtimes         | not activated      | adapters must supply strategy evidence; no effect in this slice                     |
