# Tool Adapter And Procedural Extension Contract

## Purpose

This package defines the provider-neutral manifest used to bind an external
tool adapter or a necessary procedural extension into a loop. The manifest
describes capabilities and boundaries; it never grants an assignment authority
or activates an external effect.

It also defines a portable external-tool context record. That record proves
that a consumer selected current knowledge, observed the chosen CLI/MCP/API
surface, classified gaps and bound safe target references before use. It does
not replace the adapter manifest or the runtime-only execution envelope.

The package additionally defines a portable operation binding that separates
common architectural intent from provider-owned usage instructions and from a
particular effect attempt. It classifies ambient observations, targeted
instructions, lifecycle signals, ownership effects, and source effects without
granting execution, acceptance, or ownership authority.

Phase 55 additionally composes these existing primitives into the report-only
`engineering-operation-binding/v1` projection. The projection binds
provider-neutral domain contracts and application ports to exact
provider-owned translations, keeps every qualification stage and operational
state axis independent, and produces a sanitized Phase 60 readiness packet.
It does not move ownership of worktree, Git, instruction-admission,
observability, or checker-optimization semantics into this package; it
references those owner contracts and verifies their joins.

The Phase 55 binding and Phase 60 packet carry the same portable
`repositoryRuntime` identity as the upstream checker model. Its exact Node
selector and bounded engine range come from raw-digest-bound `.nvmrc` and
`package.json#/engines/node` catalog leaves; neither projection stores a local
executable path. Any selector, engine, raw source byte or hidden runtime digest
change invalidates the checker model and both downstream projections without
adding a checker, subprocess, formatter pass or output root.

## Files

- `schemas/tool-adapter-manifest.schema.json`: adapter and extension shape;
- `schemas/external-tool-context.schema.json`: task-bound tool-selection,
  evidence, gap, and readiness shape;
- `schemas/external-tool-operation-binding.schema.json`: provider-neutral use,
  instruction, recipient, operation, authority, and evidence binding;
- `schemas/tool-adapter-qualification.schema.json`: exact-revision lifecycle
  qualification with stage evidence, stop provenance, archive/release
  separation, normalized failure and no authority effect;
- `schemas/engineering-operation-binding.schema.json`: Phase 55 cross-owner
  binding, translation, qualification, reconciliation, conformance and
  successor-handoff projection;
- `schemas/engineering-operation-readiness-packet.schema.json`: reusable,
  sanitized, non-activating readiness handoff shape. Exact predecessor phases
  and revisions belong to an example or runtime record.
  successor packet with supported, degraded and unavailable paths;
- `examples/orchestration-adapter.example.json`: report-only example;
- `examples/orca-orchestration-pilot-adapter.example.json`: granular,
  exact-version pilot binding for separately admitted Orca execution;
- `examples/orca-orchestration-qualification.failed.example.json`: sanitized
  closed-unsuccessful Phase 3 observation that preserves failed and unknown
  stages without inferring provider fault;
- `examples/external-tool-context.example.json`: Orca, Git, and GitHub
  consumer-context example;
- `examples/external-tool-context.pilot-2026-08-13.json`: sanitized read-only
  pilot bound to one observed Collab-mono candidate;
- `examples/external-tool-operation-binding.ambient-notice.example.json`:
  non-actionable worktree-observer projection;
- `examples/external-tool-operation-binding.targeted-lifecycle.example.json`:
  exact run-consumer lifecycle delivery projection;
- `examples/engineering-operation-binding.phase-55.candidate.json`:
  deterministic Phase 55 candidate with exact supported, degraded,
  unavailable and non-applicable dispositions;
- `examples/phase-60-readiness.phase-55.example.json`: sanitized successor
  readiness packet that remains non-activating and pre-delivery;
- `fixtures/engineering-operation-binding.phase-55-fixtures.json`: positive,
  anti-corruption, wrong-target, missing/empty/stale/false-digest/wrong-kind/
  nonportable/run-local stage evidence, failed-readback, ambiguous-selector,
  foreign-recipient, fallback and state-axis-collapse cases;
- `scripts/check_tool_adapter_manifest.py`: deterministic boundary checker;
- `scripts/check_tool_adapter_qualification.py`: lifecycle, evidence, privacy,
  root-cause and authority checker;
- `scripts/check_external_tool_context.py`: semantic readiness, evidence,
  target, and privacy checker;
- `scripts/check_external_tool_operation_binding.py`: deterministic event,
  recipient, effect, authority, and privacy checker;
- `scripts/test_check_external_tool_operation_binding.py`: positive and
  adversarial operation-binding tests;
- `scripts/generate_engineering_operation_binding.cjs`: deterministic Phase 55
  candidate and Phase 60 packet generator using the shared formatter-identity-
  checked JSON renderer;
- `scripts/check_engineering_operation_binding.cjs`: independent semantic and
  integrity checker;
- `scripts/test_check_engineering_operation_binding.cjs`: positive and
  adversarial Phase 55 regression suite;
- `../../../agent-loop/execution-preparation/tool-capability-resolution/governance.md`: selection and guardrails.

## Resolution

Resolve the requested capability first, then select a compatible adapter in the
composition layer. Bind the selected manifest to the current objective and
assignment revision. Confirm capability, authority, deterministic input,
idempotency, sensitive-content policy, and fallback immediately before use.

The core loop consumes normalized results and typed failures. Provider refs may
be retained as opaque evidence, but provider commands, credentials, mutable
sessions, and raw outputs stay outside the manifest.

## Procedural Extension Gate

`extension.mode: procedural` is valid only with a non-empty justification and
all safety fields. It must wrap a named application port, not bypass one. A
declarative alternative is preferred whenever the operation has a stable,
closed state space and deterministic validation.

The example is `report_only`; it documents a possible Orca binding without
requiring Orca for the common architecture.

Worker-backed orchestration resolves granular capabilities rather than one
aggregate `orchestration_mutate` claim. Placement, instruction submission,
worker-side Task acknowledgement observation, completion send/observation,
Dispatch terminal observation, terminal disposition, and resource
release/result observation are separate capabilities. The report-only Orca
example advertises observation only; it cannot activate placement, stop, or
release effects. A runtime adapter must bind the missing mutating capabilities,
exact installed-version fingerprint, freshness triggers, and typed
`lifecycle_rejected`/`release_rejected` outcomes before a completion probe can
be verified.

## Qualification Record

`tool-adapter-qualification/v1` evaluates one exact adapter revision and target
class. It is a portable report, not runtime state or an activation receipt.
Required lifecycle stages are named explicitly and every stage has exactly one
of `verified`, `failed`, `unknown`, or `not_applicable`.

Qualification keeps these observations independent:

- process start, provider session report, protocol initialization, capability
  negotiation, agent readiness and input acceptance;
- exact instruction-digest acknowledgement, execution, output validation and
  completion signal;
- Dispatch closure, evidence archive and resource release;
- coordinator/provider/worker/external stop provenance;
- confirmed, suspected or unproven root cause;
- common failure category and provider-specific detail code.

A verified stage requires at least one evidence binding that resolves uniquely
through the admitted source catalog and binds its exact digest, repository or
run-local source kind, and content kind. Repository evidence is reread and
hashed; run-local evidence remains unavailable in the deterministic tracked
candidate even when the catalog records its expected sanitized identity. Empty,
missing, stale, false-digest, wrong-kind and nonportable evidence produces a
typed finding and cannot be converted into a verified stage.

`qualified` and `qualified_with_limitations` require every declared required
stage to be verified. `closed_unsuccessful` requires a terminal observation
with at least one failed or unknown required stage. `incomplete` preserves a
non-terminal or otherwise insufficient observation. Resource release never
implies output capture or archive success.

Portable records contain sanitized refs only. Raw prompts, transcripts,
private reasoning, secrets, credentials, local absolute paths, runtime handles,
and raw provider payloads remain in policy-bounded private evidence.

## External Tool Context Gate

Before a material external-tool effect, construct
`external-tool-context/v2` from the exact objective and target revision. Every
selected tool declares:

- the selected Artifact Plugin ID and package-owned profile revision;
- the chosen surface and required/observed/missing capabilities;
- owner, official, installed, and project evidence actually consulted;
- freshness and refresh triggers;
- effect intent, exact-target requirement, provider-reread requirement,
  fallback, limitations, gaps, and unknowns.

`ready` and `ready_with_limitations` fail when a required capability is
missing, evidence is stale, a blocking gap/unknown remains, a mutation lacks an
exact target, or an external mutation lacks a provider reread. The portable
record rejects credentials, mutable terminal handles, absolute local paths,
raw provider output, and replayable authority. Those facts belong in a
retention-scoped local execution envelope.

When official documentation is missing, create a gap entry with the searched
evidence, classification, owner, bounded disposition, expiry/refresh trigger,
and blocking decision. Product source is not required merely to consume a
documented public surface.

## Use, Instruction, And Operation Separation

External-tool concerns are split across independently owned artifacts:

| Concern            | Owner                                         | Portable responsibility                                                                            |
| ------------------ | --------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| common contract    | domain/application architecture               | intent, capability, effect, authority ceiling, normalized result and failure semantics             |
| tool context       | current consumer                              | selected surface, current evidence, gaps, freshness, exact portable target and readiness           |
| adapter manifest   | composition/adapter owner                     | supported capability, input/output shape, effect class, compatibility and fallback                 |
| usage instruction  | selected Artifact Plugin package               | qualified provider profile, scoped Skill, version observations, safety rubric, and recovery policy |
| operation binding  | current assignment                            | event class, exact recipient, instruction reference/digest, effect target, gates and evidence refs |
| execution envelope | local effect owner                            | mutable locator, credential, raw provider result and retention-bounded attempt state               |
| effect receipt     | effect/authority owner                        | provider reread, normalized outcome, acknowledgement, ownership transfer or source effect          |

`external-tool-operation-binding/v1` is closed, portable, and report-only. It
references the current tool context, adapter manifest and version-matched owner
guide, but embeds no provider command or raw prompt. Mutation-bearing
operations require an exact target, current gate refs, provider reread policy
and idempotency ref. A separate authority decision still admits the effect.

An event delivered to a group or to worktree observers is an
`ambient_observation`: it is observation-only, requests no acknowledgement,
contains no task instruction and preserves every session's existing
assignment. It cannot select intent, initiate owner discovery, acquire a write
baton, or converge other chats onto the observed work.

An actionable instruction or lifecycle signal uses `single_recipient` and
binds the exact session, assignment and attempt. A lifecycle signal also binds
the exact run consumer and run. Foreign recipients ignore the event and
preserve their assignments. Ownership changes and source effects remain
separate event classes with separate receipts; completion visibility cannot be
reinterpreted as either effect.

## Check

```sh
python3 artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/check_tool_adapter_manifest.py \
  --input artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/orchestration-adapter.example.json

python3 artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/check_tool_adapter_manifest.py \
  --input artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/orca-orchestration-pilot-adapter.example.json

python3 artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/check_tool_adapter_qualification.py \
  --input artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/orca-orchestration-qualification.failed.example.json

python3 artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/check_external_tool_context.py \
  --input artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/external-tool-context.example.json

python3 artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/check_external_tool_operation_binding.py \
  --input artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/external-tool-operation-binding.ambient-notice.example.json

python3 -m unittest \
  artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/test_check_tool_adapter_manifest.py \
  artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/test_check_tool_adapter_qualification.py \
  artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/test_check_external_tool_context.py \
  artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/test_check_external_tool_operation_binding.py

node artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/generate_engineering_operation_binding.cjs --check

node artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/check_engineering_operation_binding.cjs --pretty

node artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/test_check_engineering_operation_binding.cjs
```
