# Phase 60: Runtime Parity And Operating Handoff

- Phase ID: `phase-60-runtime-parity-and-operating-handoff`
- Plan status: `planned`
- Plan ref: `../00-roadmap.md`
- Phase revision: `5`
- Predecessor phase: `phase-55-engineering-operation-binding-and-tool-qualification`
- Successor phase: `phase-70-evaluation-promotion-and-retirement`
- Authority effect: `none`
- Owner: `@judangs:bootstrap-domain-steward`
- Canonical state ref: `.collab/memory/loop-architecture-artifact-governance-refactor/phase-60-runtime-parity-and-operating-handoff.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `1`
- Phase rejection limit: `1`

## Purpose

Create a thin, offline runtime-parity observation envelope as a report-only
artifact candidate under
`artifacts/loop-architecture/package/operational-observability-contract/`.
The candidate composes existing Phase 55 tool-qualification and workflow
observation evidence by immutable refs and digests, measures whether the
required joins could be represented without semantic or authority loss, and
produces an immutable operating handoff. It does not observe or change the
product runtime. Revision 5 preserves every accepted revision-4 contract and
closes only the revision-4 validation rejection for non-finite JSON-number
admission and privacy-finding content reflection without widening that
boundary.

## Entry Gate

Phase 55 is accepted at exact source HEAD and tree, and the immutable
revision-4 validation rejection records the non-finite-number and
privacy-finding gaps without accepting or retrying that candidate. A
digest-bound Phase 60 revision-5 strategy review, changed-fingerprint owner
decision, and `allow_current_writer` settlement receipt must name the single
writer, the preserved revision-4 contracts, and the exact three-file scope.
The runtime integration hold remains in force. Any changed source tree,
instruction revision, ownership fact, runtime hold, rejection fact, or selected
scope invalidates admission and requires a fresh owner selection before
writing.

## Inputs And Evidence

- the immutable revision-4 candidate and independent-validator rejection
  evidence for non-finite JSON numbers and privacy-finding content reflection;
- the Phase 60 revision-5 strategy review, changed-fingerprint owner decision,
  and `allow_current_writer` worktree-settlement receipt;
- Phase 60 revision 4 and the accepted Phase 55 candidate, readiness packet,
  tool qualifications, and validation digests;
- the operational-observability contract and the exact
  `architecture-domain-catalog/v1` revision;
- current runtime-hold and adjacent-plan facts, only as owner-supplied
  immutable refs or typed unavailable results;
- exact worktree, HEAD, tree, status, instruction, and candidate digests.

## Revision-5 Replan Context And Exact Closure

Revision 4 is rejected rather than accepted, corrected, or retried because its
dependency-free checker did not prove that Python's non-standard `NaN`,
positive-infinity, and negative-infinity values fail before numeric constraints
and did not prove that privacy findings remain content-free for runtime identity
and credential-token families. The revision-5 strategy review selects only
checker, checker-test, and fixture hardening. The revision-4 schema and example
remain frozen, and all accepted revision-4 contracts remain in force:
schema-driven recursive validation, portable-ref privacy, runtime-hold
preservation, provider/live-fact agreement, derived join counts, critical-join
claim suppression, exact 6/16/256 budgets, and their adversarial tests.

Revision 5 admits exactly one changed-fingerprint candidate and zero
post-rejection correction or retry. Any writer, checker, or
independent-validator rejection stops the candidate and returns to replan/HITL;
a correction is not a new Task. The metadata `Same-fingerprint retry limit`
remains `1` solely within the phase-plan checker's accepted `1..2` vocabulary;
it grants no executable retry authority.

## Owned Scope

The executable scope is artifact-only, offline, and report-only. It may change
only the existing three files named below to close:

- the dependency-free runtime checker;
- its runtime checker tests;
- its Phase 60 runtime fixture.

The `runtime-parity-observation/v1` schema and Phase 60 runtime example are
frozen accepted revision-4 inputs. They must remain byte-for-byte unchanged.
No dependency, dependency declaration, schema, example, or new path is needed
or permitted.

The envelope continues to reference rather than duplicate existing Phase 55
tool qualifications, workflow-pattern observations, operational snapshots, and
architecture-domain catalog facts. No catalog or general operational checker
change is needed or permitted. One immutable handoff packet is generated
outside tracked source after the exact artifact candidate is committed and
independently validated.

No runtime source, adapter, provider, ledger, route, or phase-state mutation is
owned by this phase. No external delivery, pull request, push, deployment, or
provider effect is authorized.

## Exact Implementation Files

After this plan commit, the artifact writer may modify only these three existing
tracked files, and the candidate manifest must contain exactly the changed
subset of them:

1. `artifacts/loop-architecture/package/operational-observability-contract/scripts/check_runtime_parity_observation.py`
2. `artifacts/loop-architecture/package/operational-observability-contract/scripts/test_check_runtime_parity_observation.py`
3. `artifacts/loop-architecture/package/operational-observability-contract/fixtures/runtime-parity-observation.phase-60-fixtures.json`

The runtime-parity schema and example, README files, catalogs, the operational
checker and its tests, all other schemas, fixtures and examples, manifests,
lockfiles, dependency declarations, dependencies, new paths, and all other
tracked files are explicitly excluded. Any excluded-path change, frozen Phase
55 or revision-4 input change, or new tracked or generated implementation path
requires replan. The post-validation handoff is generated only at
`.collab/artifacts/loop-architecture-artifact-governance-refactor/phase-60/runtime-parity-handoff.<candidate-digest>.json`;
it is local, immutable evidence and is not a tracked implementation file.

## Non-Scope

The following surfaces remain separately owned and must not be read as if this
artifact phase had exercised them, modified, deployed, or accepted them:

- actual prompt ingress and live context selection, delivery,
  materialization, application, and reassessment;
- Agent Runtime and Chat Gateway source, tests, processes, transports, and
  public payloads;
- provider execution, provider adapters, network calls, and provider-side
  storage;
- any runtime ledger writer, event stream, exporter, or readback mechanism;
- the effective route, legacy behavior, model selection, capability, effect,
  enforcement, or rollback behavior;
- adjacent plan selection, acceptance, transition, retirement, or mutable
  phase state;
- the runtime integration hold and its release decision.

For each surface, the candidate records an owner-supplied immutable evidence
ref and exact observation when available; otherwise it records the matching
typed result: `real_ingress_unavailable`, `agent_runtime_unavailable`,
`chat_gateway_unavailable`, `provider_write_unavailable`,
`provider_readback_unavailable`, `runtime_ledger_unavailable`,
`effective_route_unavailable`, `adjacent_plan_state_unavailable`, or
`runtime_hold_disposition_unavailable`. Offline fixtures may prove checker
behavior only and must never be relabeled as live evidence.

## Allowed Task Kinds

- one `artifact_contract_writer` Task over the exact three implementation files;
- one subsequent `independent_no_write_validator` Task bound to the exact
  candidate commit/tree/digest;
- one coordinator-owned immutable-handoff generation step after validation and
  settlement.

Runtime inspection, source writing outside the package, provider execution,
deployment, promotion, hold release, and parallel writing are not allowed Task
kinds.

## Runtime-Parity Observation Envelope

Each envelope binds its schema/catalog revisions, objective and Phase 60
revision, candidate commit/tree/document digest, source catalog digest,
composed-evidence refs and digests, observation window, workload fingerprint,
authority effect, and limitations. It contains only these projections:

1. six-mode requirement rows for `communication`, `single_task`, `iteration`,
   `parallel_execution`, `complex_task`, and `long_time_orchestration`;
2. fourteen semantic-domain rows and thirteen cross-domain edge rows from the
   exact architecture-domain catalog revision;
3. a required/observed/missing join inventory;
4. provider write/readback evidence or a typed unavailable result;
5. bounded metrics and content-free trace/evidence refs;
6. comparable-load baseline/candidate telemetry burden;
7. limitations, stop findings including required `runtime_hold_preserved`, and
   handoff refs.

The envelope is not a replacement schema for provider events, runtime ledgers,
workflow patterns, Phase 55 tool qualification, acceptance, or settlement. It
references those contracts and rejects copied or divergent semantic ownership.

## Observation

Observation is limited to deterministic offline fixture and contract-checker
output plus immutable owner-supplied refs. Each live or provider-dependent fact
is exact or typed unavailable; activity, terminal state, a passing fixture, or
a narrative cannot be promoted into runtime evidence. The observation packet
retains source completeness, join coverage, clock/order limitations,
comparability, and every budget or privacy finding with authority effect
`none`.

## Strict Closed-World Schema Evaluation

Strict mode must validate the entire packet recursively from the checked-in
schema before applying semantic cross-field checks. The checker implements a
dependency-free, schema-driven evaluator using only the Python standard library
for the finite JSON Schema vocabulary actually used by this schema:
`$schema`, `$id`, `$defs`, `$ref`, `title`, `type`, `required`, `properties`,
`additionalProperties`, `items`, `minItems`, `maxItems`, `uniqueItems`,
`minProperties`, `maxProperties`, `propertyNames`, `minLength`, `maxLength`,
`pattern`, `format`, `enum`, `const`, `minimum`, `maximum`, and `oneOf`.
Annotation keywords are inert; every validation keyword is enforced. Any
unsupported keyword anywhere in the schema, unresolved or non-local `$ref`, or
ambiguous `oneOf` evaluation fails closed before packet acceptance.

Strict mode rejects missing required fields at every nesting depth, unexpected
properties wherever `additionalProperties` closes an object, wrong JSON types,
and numeric `minimum` or `maximum` violations. Python booleans are not accepted
as integers or numbers. Every numeric value must also be finite: `NaN`, positive
infinity, and negative infinity are rejected immediately after numeric type
recognition and before `minimum`, `maximum`, summary, budget, comparison, or
other numeric constraints. The same ordering applies to values admitted from
CLI JSON parsing and to values supplied directly to the in-memory checker API.
Schema success is necessary but not sufficient: the existing semantic checks
and every accepted revision-4 cross-field rule below must also pass.

Every portable singular `*Ref`, every item in portable `*Refs`, and every
adapter revision is a lowercase `sha256:<64-hex>` digest, or `null` only where
the schema explicitly permits null for a typed unavailable fact. Local
schema/catalog locator fields are repository-relative resolution paths paired
with exact digests and are not portable refs. Strict mode rejects other
non-digest portable refs and recursively rejects secrets, credentials, prompt
bodies, private reasoning, transcript content, source contents, and runtime
handles wherever they carry data or identity. The content-free privacy fence
explicitly covers runtime capability, message, terminal, Run, Task, Dispatch,
worker, and session identifier families plus credential and token families,
including values shaped like `dcap_`, `msg_`, and `ghp_` identifiers. A privacy
finding contains only its stable finding ID and the RFC 6901 JSON pointer to the
offending location; it must not copy, quote, serialize, interpolate, or retain
the matched value, matched prefix, excerpt, or source content in CLI output,
returned in-memory findings, or exception text. Closed exclusion labels may
appear only in the privacy declaration. The required
`runtime_hold_preserved` stop finding is closed-world evidence of preservation
only; deleting it, changing it, or presenting a hold-release claim rejects the
packet and grants no authority.

## Domain Parity Rows

Every row independently records the required rule and context revisions,
provided and consumed contract refs, expected consumer, observed consumer,
application decision, output ref, validation ref, acceptance ref, and
`exact | mismatch | unavailable` result. The checker requires exactly one row
for each catalog domain:

| Row | Domain ID                                      |
| --: | ---------------------------------------------- |
|   1 | `architecture_language_and_boundaries`         |
|   2 | `knowledge_context_and_evidence`               |
|   3 | `routing_and_pattern_selection`                |
|   4 | `workflow_loop_and_dynamic_composition`        |
|   5 | `agent_responsibility_and_instruction_quality` |
|   6 | `authority_admission_and_assurance`            |
|   7 | `runtime_capability_tools_and_environment`     |
|   8 | `work_coordination_and_phase_control`          |
|   9 | `execution_handoff_synthesis_and_review`       |
|  10 | `runtime_state_lifecycle_and_recovery`         |
|  11 | `worktree_source_control_and_delivery`         |
|  12 | `artifact_memory_privacy_and_retention`        |
|  13 | `quality_gates_evaluation_and_promotion`       |
|  14 | `observability_feedback_and_improvement`       |

An aggregate six-mode result cannot replace, default, or hide a domain row.
Pending live consumers or contracts remain `unavailable`.

## Cross-Domain Edge Parity Rows

Every edge row independently binds its catalog relation, provided/consumed
contract refs, translation owner, adapter revision, required/observed/missing
joins, and `exact | mismatch | unavailable` result. The checker requires
exactly these thirteen rows:

| Row | From                                       | Relation            | To                                             |
| --: | ------------------------------------------ | ------------------- | ---------------------------------------------- |
|   1 | `architecture_language_and_boundaries`     | `constrains`        | `knowledge_context_and_evidence`               |
|   2 | `knowledge_context_and_evidence`           | `informs`           | `routing_and_pattern_selection`                |
|   3 | `routing_and_pattern_selection`            | `selects_candidate` | `workflow_loop_and_dynamic_composition`        |
|   4 | `workflow_loop_and_dynamic_composition`    | `binds`             | `agent_responsibility_and_instruction_quality` |
|   5 | `authority_admission_and_assurance`        | `gates`             | `runtime_capability_tools_and_environment`     |
|   6 | `work_coordination_and_phase_control`      | `orders`            | `execution_handoff_synthesis_and_review`       |
|   7 | `runtime_capability_tools_and_environment` | `enables`           | `execution_handoff_synthesis_and_review`       |
|   8 | `execution_handoff_synthesis_and_review`   | `produces_evidence` | `runtime_state_lifecycle_and_recovery`         |
|   9 | `worktree_source_control_and_delivery`     | `isolates`          | `execution_handoff_synthesis_and_review`       |
|  10 | `artifact_memory_privacy_and_retention`    | `constrains`        | `knowledge_context_and_evidence`               |
|  11 | `quality_gates_evaluation_and_promotion`   | `validates`         | `workflow_loop_and_dynamic_composition`        |
|  12 | `runtime_state_lifecycle_and_recovery`     | `observed_by`       | `observability_feedback_and_improvement`       |
|  13 | `observability_feedback_and_improvement`   | `feeds`             | `quality_gates_evaluation_and_promotion`       |

A missing contract or translation owner is `unavailable`; an adapter or
generated route never becomes the semantic owner.

## Join, Cardinality, And Privacy Contract

The candidate declares a stable required-join inventory covering assessment,
mode, context/rule materialization, effective-route observation, provider
write, provider readback, output, validation, acceptance, handoff, delivery,
and settlement. Each join appears once as `required`, `observed`, and `missing`
with an `exact | partial | missing | unavailable` result and content-free
evidence refs. Missing or partial critical joins force causal attribution,
accepted-outcome attribution, efficiency attribution, and the overall
comparable-load improvement claim to `unavailable`. `partial`, `missing`, and
`unavailable` are all non-exact for this rule.

The checker derives baseline and candidate `requiredJoinCount`,
`observedJoinCount`, and `missingJoinCount` from `joinInventory`; it does not
trust submitted summaries. Declared comparable-load counts must equal those
derived values and preserve the same critical-join identities. A falsified,
omitted, duplicated, or internally contradictory join row or summary rejects
the packet. No burden delta can compensate for one non-exact critical join.

Metric observations retain the existing maximum of six attributes. Each
attribute name and its closed value vocabulary must be cataloged; each
attribute permits at most 16 values, and each workload cell permits at most 256
distinct metric series. Dynamic objectives, prompts, Run/Task/Dispatch,
worktree, commit, candidate, output, receipt, user, worker, branch, transcript,
and source-content identities are forbidden as metric attributes or values.
They may occur only in a content-free trace/evidence record referenced by an
opaque `sha256:<64-lowercase-hex>` digest; prompt bodies, transcripts, private
reasoning, credentials, secrets, source contents, and runtime handles are never
copied into the envelope. Rejection diagnostics preserve only the stable finding
kind and JSON pointer, never matched runtime capability, message, terminal,
Run, Task, Dispatch, worker, session, credential, or token content.

Budget violations are typed as `attribute_budget_overflow`,
`attribute_value_budget_overflow`, or `series_budget_overflow`. A critical join
lost through sampling, aggregation, export, retention, or overflow is also
typed `dropped_critical_join`; the checker rejects any record that reports a
success, causal claim, or efficiency value after that result. Sampling may
reduce noncritical observations only when the sampling policy and counts are
present and no critical join is dropped.

## Provider And Comparable-Load Evidence

Provider success requires one exact chain containing adapter kind/revision,
stable event identity, write request digest, write receipt ref/digest, readback
request digest, readback receipt ref/digest, matching stored event identity,
ordering/clock limitations, and retry/idempotency result. A write without exact
readback is `provider_readback_unavailable`; an unexecuted or inaccessible
provider is `provider_write_unavailable`. Fixture round trips prove only local
schema/checker behavior.

An `exact` provider result is valid only when the exact live facts for both
provider write and provider readback also report `exact`, agree on the same
adapter revision and stored event identity, and are backed by owner-supplied
immutable digest evidence. Exact provider evidence contradicted by unavailable,
mismatched, fixture-only, or missing live facts is rejected. Typed provider
unavailability must likewise agree with the exact live-fact result; narrative,
locally synthesized receipts, and fixture identities cannot satisfy provider
exactness.

For the same workload fingerprint, request count, observation window, sampling
policy, and source population, baseline and candidate rows separately record:

- metric payload bytes and trace/evidence payload bytes;
- exporter CPU milliseconds and peak RSS bytes;
- write and readback latency distributions, or typed unavailable;
- operator query count, query-step count, and elapsed operator-query
  milliseconds needed to resolve every critical join;
- observed series, attributes, value-cardinality maxima, required joins,
  observed joins, missing joins, overflow count, and dropped-critical-join
  count.

No improvement is claimed across non-comparable workload cells. Smaller bytes,
CPU, RSS, latency, or query burden fails parity if a semantic, authority,
effect, validation, acceptance, delivery, or settlement join becomes missing.
These are candidate contract budgets and observations, not inferred promotion
thresholds or runtime authority.

## Revision-5 Adversarial Matrix

The frozen revision-4 schema and example remain unchanged inputs. The checker
tests and fixture matrix must continue to exercise every accepted revision-4
boundary and rejected adversarial mutation, plus the revision-5 gaps. The matrix
includes:

- deletion of nested required fields and insertion of unexpected nested and
  top-level properties;
- wrong scalar, array, and object types, numeric booleans, values below a schema
  `minimum`, and `NaN`, positive infinity, and negative infinity before numeric
  constraints;
- portable refs and adapter revisions containing paths, opaque identifiers,
  secrets, private reasoning, transcripts, runtime handles, runtime capability,
  message, terminal, Run, Task, Dispatch, worker, session, credential, or token
  identifiers instead of a digest-or-allowed-null, including adversarial
  `dcap_`, `msg_`, and `ghp_` values;
- privacy-finding assertions that expose only the stable finding ID and exact
  JSON pointer and prove sentinel values, matched prefixes, excerpts, and source
  content are absent from CLI output and returned in-memory findings;
- exact provider evidence contradicted by unavailable or mismatched live write
  or readback facts, and exact live facts lacking owner-supplied immutable
  evidence;
- deletion or mutation of `runtime_hold_preserved` and any attempted hold
  release;
- falsified join summaries, duplicated or contradictory join rows, and causal,
  accepted-outcome, efficiency, or overall improvement claims when any critical
  join is non-exact;
- exact-boundary acceptance at six attributes, 16 values for one cataloged
  attribute, and 256 distinct series in one workload cell, plus rejection at
  the corresponding N+1 values of seven attributes, 17 values, and 257 series.

The sweep mutates nested positions, not only top-level samples, and each
negative case must assert a stable typed finding. Non-finite cases run through
both the CLI parser and direct in-memory invocation so neither entry surface can
bypass the finite-number fence. Privacy-family cases likewise cover both entry
surfaces and assert that findings retain pointers but no matched content. The
clean frozen example and every exact-boundary case must pass strict mode; every
N+1, privacy, non-finite, contradiction, hold-deletion, and falsified-claim case
must fail strict mode.

## Execution Contract

1. Rebind the exact plan, catalog, Phase 55 evidence, HEAD/tree/status, owner
   decision, revision-4 rejection, instruction revision, and writer settlement
   receipt.
2. Run a single serialized artifact writer over only the exact three existing
   implementation files.
3. Compose existing evidence by refs/digests and harden the schema-driven
   closed-world evaluator, checker tests, and fixtures while keeping the schema
   and example unchanged and without querying product runtime or providers or
   adding a dependency.
4. Run deterministic positive, schema-adversarial, privacy, provider-
   contradiction, finite-number CLI and in-memory, content-free-finding,
   hold-preservation, join-claim, exact-budget, N+1-budget,
   unavailable-provider, fourteen-domain, and thirteen-edge cases.
5. Commit the exact candidate, freeze its commit/tree/digest and file manifest,
   then run one independent no-write validator against that exact candidate.
6. Stop on source digest drift, scope expansion, runtime-owned work, inferred
   threshold, privacy leak, untyped unavailable result, critical join loss,
   hold deletion, or any writer/checker/independent-validator rejection.
7. After validation and resource settlement, generate the immutable local
   handoff bound to candidate commit/tree/document and manifest digests,
   validation receipts, limitations, rollback scope, and runtime-owner ref.

## Agent Workflow Architecture

The revision-5 routing decision selects `single_task` and a simple serialized
pipeline. Its supervised execution surface is `orca_orchestration` only for
exact Task, Dispatch, candidate, validation, and settlement provenance; that
surface grants no authority or runtime effect. The plan is written by one
registered plan-slicer and does not activate delegated architecture. Future
implementation uses one serialized artifact writer followed by one independent,
exact-candidate, no-write validator. Writer and validator outputs are
reconciled before the handoff; no parallel source writing is allowed.

The pattern states remain separate: selection is the digest-bound owner
decision, activation is the admitted writer receipt, completion is the exact
artifact output, acceptance is independent validation of that output, and
convergence additionally requires commit and resource settlement plus the
immutable handoff. Task totals, terminal presence, `worker_done`, a commit, or
passing unrelated checks cannot substitute for those states.

## Completion Contract

- Every one of the exact three implementation files is either unchanged or part
  of one exact candidate manifest, the frozen schema and example remain
  byte-for-byte unchanged, and no other path changed.
- The dependency-free schema-driven evaluator fails closed on unsupported
  schema keywords and strict mode rejects nested required/additional-property,
  type, non-finite-before-constraint, numeric-bound, privacy, portable-ref,
  hold, provider, join-summary, and claim violations.
- The frozen schema and example plus the checker, tests, and fixtures prove all
  six modes, fourteen separate domain rows, thirteen separate edge rows, typed
  unavailable live facts, provider/live-fact agreement, derived join coverage,
  exact 6/16/256 budgets, N+1 overflow, privacy, and comparable-load burden.
- CLI and direct in-memory adversarial cases reject `NaN` and both infinities
  before numeric constraints and prove privacy findings expose a pointer but no
  matched runtime-identity, credential, or token content.
- Every critical join is observed exactly or explicitly missing/unavailable;
  no causal, accepted-outcome, efficiency, or overall comparable-load
  improvement claim survives any non-exact critical join.
- Independent validation is bound to the candidate commit/tree/digest and the
  worktree and worker resources are settled.
- The immutable handoff exists and preserves the runtime hold, effective route,
  authority effect `none`, limitations, and rollback boundary.

Artifact completion does not prove runtime parity, alter the effective route,
release the hold, or accept a runtime promotion.

## Validation

Run exactly this ladder from repository Node `22.22.0`; ambient Node
`24.16.0` is a known mismatch and cannot validate the frozen Phase 55 inputs:

```sh
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/check_phase_plan_documents.py docs/plan/agent-operation/loop-architecture-artifact-governance-refactor --pretty
npx prettier --check --no-config --no-editorconfig docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/60-runtime-parity-and-operating-handoff.md
git diff --check

python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/test_check_operational_observation.py
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/test_check_workflow_pattern_observation.py
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/test_check_runtime_parity_observation.py
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/check_operational_observation.py --input artifacts/loop-architecture/package/operational-observability-contract/examples/operational-observation-snapshot.phase-60.example.json --format markdown --strict
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/check_workflow_pattern_observation.py --input artifacts/loop-architecture/package/operational-observability-contract/examples/workflow-pattern-observation.phase-60.example.json --format markdown --strict
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/check_runtime_parity_observation.py --input artifacts/loop-architecture/package/operational-observability-contract/examples/runtime-parity-observation.phase-60.example.json --format markdown --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/60-runtime-parity-and-operating-handoff.md
npm run fitness -- --no-cache
```

During this plan-only revision, run the directory-scoped phase-plan checker and
record its existing baseline separately, then verify that no finding reason
names `60-runtime-parity-and-operating-handoff.md`. Also run neutral
non-writing scoped Prettier, the scoped loop-link check, and
`git diff --check`. The remaining commands become mandatory only after the
exact three-file writer is admitted following this plan commit.

## Retry And Replan

Allow one revision-5 candidate only because its fingerprint differs from the
rejected revision-4 candidate. Allow zero correction or retry after any
rejection and zero same-fingerprint retry. The checker-compatible metadata
value `1` is vocabulary only and does not weaken this execution rule. Any
checker or validator rejection, scope expansion, missing owner,
runtime-owned requirement, provider/live-fact contradiction, critical join
loss, or hold-preservation failure stops equivalent work and follows phase
replan/HITL policy. Typed unavailable is a valid artifact result, not
permission to retry the live surface.

## Stop Conditions

Stop before another write or Task when the source/candidate fingerprint drifts,
the exact scope expands, a runtime-owned requirement is discovered, a critical
join is dropped, privacy or a cardinality budget fails, numeric promotion
thresholds would be inferred, a non-finite number reaches numeric constraints,
a privacy finding reflects matched content, validation rejects the exact
candidate, the owner is missing, or `runtime_hold_preserved` is absent or
contradicted.

## HITL Conditions

Return to the phase owner for every rejection, a changed scope, conflicting
domain/translation ownership, requested runtime or provider access, proposed
enforcement, requested hold release, adjacent-plan mutation, any
same-fingerprint retry, or any decision that would widen authority or effects.

## Worker Settlement

The writer commits before the validator starts. The validator performs no
writes and reports against the exact candidate. Both Dispatches and all owned
terminals/worktrees must be terminally settled or explicitly retained with an
owner reason before the immutable handoff is generated; Run-wide Task totals
or raw retained-worker counts are not settlement evidence.

## Blocked External Policy

Unavailable real ingress, Agent Runtime, Chat Gateway, provider, ledger,
effective-route, adjacent-plan, or hold evidence remains an external typed
blocker. The artifact candidate may complete with that limitation, but no
equivalent live pilot, provider call, or runtime Task is created by this phase.

## Immutable Handoff And Runtime Disposition

The immutable handoff records the exact candidate commit/tree/digests, manifest,
validation receipts, domain/edge/join coverage, budgets and measured burden,
typed unavailable facts, runtime hold, non-scope, rollback, and the separately
owned runtime decision requested. It is append-only and cannot be rewritten by
the runtime owner.

The runtime owner records `retain | revise | reject | bounded_promotion` in a
separate
`.collab/artifacts/loop-architecture-artifact-governance-refactor/phase-60/runtime-owner-disposition.<candidate-digest>.json`
bound to the handoff digest. Absence is
`runtime_hold_disposition_unavailable`. The disposition itself grants no phase,
capability, effect, deployment, acceptance, or hold-release authority.

## Transition And Successor

Phase 70 may evaluate the artifact candidate after the exact candidate passes
independent validation, the immutable handoff exists, and all Phase 60
resources settle. A missing runtime-owner disposition does not block Phase 70's
artifact-only evaluation; it remains a typed unavailable fact.

Affected runtime promotion remains blocked while the runtime hold is active or
until the separately owned runtime plan supplies exact ingress/provider/ledger/
route evidence, records and accepts its disposition, and authorizes a transition
through its own governance. Phase 70 artifact evaluation cannot infer or perform
that runtime promotion.

## Outputs

- one exact tracked runtime-parity artifact candidate limited to the changed
  subset of the three exact implementation files, with the schema and example
  unchanged;
- deterministic frozen-schema/example plus checker/test/fixture validation
  receipts;
- one exact-candidate independent no-write validation receipt;
- one immutable local handoff packet and, when later supplied, one separate
  runtime-owner disposition bound to its digest;
- typed unavailable and blocker records for every missing live fact.

## Rollback

Revert only the operational-observability artifact candidate and preserve the
immutable handoff, validation, disagreement, and typed-unavailable evidence.
Never alter runtime source, provider state, the effective route, adjacent plan
state, or the runtime hold as implicit rollback.

## Evidence

Retain the revision-4 validation rejection, revision-5 strategy review and
owner decision, writer settlement receipt, exact candidate
commit/tree/document and manifest digests, checker/test/format/link/fitness
receipts, independent validation, separate domain and edge rows, derived join
and burden comparisons, finite-number CLI and in-memory findings,
exact-boundary/N+1 and content-free privacy findings, provider/live-fact
agreement or typed unavailability, `runtime_hold_preserved`, immutable handoff,
separate runtime disposition when available, and final resource settlement.
