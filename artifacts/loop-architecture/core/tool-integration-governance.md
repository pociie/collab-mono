# Tool Integration Governance

## Purpose

This governance keeps engineering loops independent of a repository host,
orchestrator, model provider, browser, CLI, or message transport while still
allowing each tool to expose useful capabilities. Common architecture owns
intent, authority, evidence, and failure semantics. Adapters own concrete API,
CLI, authentication, pagination, retry, and provider-state mapping.

## Boundary Model

```text
domain language and policy
  -> application port (capability request/result)
  -> composition binding (selected adapter + narrower authority)
  -> external-tool adapter (provider API/CLI/runtime)
```

Core contracts may contain opaque provider refs and normalized observations.
They must not require a command name, environment variable, provider session,
terminal layout, raw API response, or vendor-specific lifecycle state.

## Use, Instruction, And Operation Boundary

Common architecture specifies why a capability is needed, its authority
ceiling, effect class, target semantics, required gates, normalized evidence
and failures. Provider-specific owner guides and scoped skills specify how a
current public surface is used. Adapter manifests specify which capability a
provider can implement. A portable operation binding joins those references to
one objective, assignment revision and recipient without copying executable
procedure into common policy.

The local execution envelope alone may carry mutable provider locators,
credentials and raw response material. It is retention-scoped and is not a
portable architecture artifact. The effect owner rereads provider state and
emits a normalized receipt. Neither the context, manifest, instruction nor
operation binding grants execution, acceptance, ownership, or source-write
authority.

External event delivery has this mandatory boundary:

- group and worktree-observer delivery is an ambient observation only; it
  cannot carry a task instruction, request acknowledgement, rebind a session,
  trigger owner resolution, or authorize a mutation;
- a targeted instruction binds one session, assignment and attempt plus an
  instruction reference and digest;
- a lifecycle signal binds one exact run consumer and run in addition to the
  session/assignment/attempt tuple and requires a separate acknowledgement;
- ownership and source effects use their own event classes, authority gates,
  exact targets and receipts. Completion visibility is not such a receipt;
- a foreign recipient ignores the event and preserves its existing assignment.

This prevents adapter-wide broadcast, terminal discovery, worktree membership,
or message visibility from becoming implicit task selection. The closed
`external-tool-operation-binding/v1` contract and report-only checker live in
the [Tool Adapter Contract](../package/tool-adapter-contract/README.md).

## Port Responsibilities

Every external effect belongs to one capability class:

- `work_item_read` and `work_item_write`;
- `orchestration_read` and `orchestration_mutate`;
- `message_deliver` and `message_acknowledge`;
- `source_read`, `source_write`, and `source_publish`;
- `validation_execute`;
- `artifact_read` and `artifact_publish`;
- `runtime_observe` and `runtime_mutate`;
- `human_decision_request`.

Read and mutate capabilities remain distinct. Capability discovery reports
supported, unsupported, degraded, and unknown. Missing support chooses a
declared fallback or fails closed; it never silently widens to arbitrary shell
execution.

An adapter manifest declares input/output schema refs, effect class, authority
requirements, idempotency, timeout and retry, evidence projection, sensitive
data boundary, failure vocabulary, fallback, and version compatibility. The
composition layer binds it to one assignment and may only narrow authority.

## Declarative Core And Procedural Extension

Use a declarative contract when all of the following are true:

1. the state space and transitions are finite enough to review;
2. inputs and outputs have stable schemas;
3. deterministic validation can reject invalid states;
4. the operation does not require open-ended discovery or negotiation;
5. the declaration does not hide executable code in strings.

A procedural extension is justified only when dynamic discovery, interactive
negotiation, bounded iterative control, conditional recovery, streaming, or
provider capability variance cannot be expressed without turning the data
format into a programming language. The extension must remain behind a named
application port and declare:

- purpose and the exact gap in the declarative model;
- input and output schema refs;
- capability and external-effect class;
- authority and human gates;
- deterministic boundary before and after execution;
- idempotency key, timeout, retry, cancellation, and compensation;
- sandbox, network, filesystem, and sensitive-data limits;
- evidence, metrics, typed failures, unsupported behavior, and fallback;
- adapter version, compatibility range, owner, expiry, and review trigger.

Catalogs and envelopes must not contain raw shell commands, eval-like source,
credentials, raw prompts, or hidden reasoning. Provider command examples belong
in scoped adapter skills or operator references.

Unknown extension ids, incompatible versions, missing schemas, missing current
authority, stale objective revision, or unavailable deterministic validation
fail closed. Report-only observation is the default fallback when safe; no-op
with a typed result is preferred to invented success.

## Tool-Specific Mappings

- GitHub implements work-item and source-publication ports. Repository issue or
  PR state is never the live orchestration ledger.
- Orca implements orchestration, coordination-message, managed-worktree, and
  embedded-artifact ports. A Run/Task/Dispatch is adapter evidence, not common
  package configuration.
- Git implements local source and contribution ports. Git ancestry and Orca
  workspace lineage remain distinct.
- Model providers implement bounded inference capabilities selected after the
  role, evidence, authority, and cost envelopes are resolved.
- Observability exporters implement trace, metric, log, or snapshot transport
  behind the [Operational Observability Contract](../package/operational-observability-contract/README.md).
  Exporter naming, sampling, retention, and cardinality do not define domain
  metric meaning or decision authority.

Common docs may state “use the orchestration adapter.” Exact Orca commands are
allowed only inside Orca-specific skill instructions, compatibility references,
or evidence records. The same rule applies to `gh`, provider SDKs, and browser
automation.

## Consumer Context Acquisition

Before a material tool effect, select current reusable profiles and construct
`external-tool-context/v1` through the
[Tool Adapter Contract](../package/tool-adapter-contract/README.md). The record
binds objective/target revision, selected surface, required and observed
capabilities, owner/official/installed/project evidence, freshness, exact
portable target refs, limitations, gaps, unknowns, fallback and readiness. It
has `authorityEffect=none`.

Use progressive disclosure:

1. safety and authority ceiling;
2. tool descriptor, version, capabilities and limitations;
3. capability-specific procedure and gap treatment;
4. runtime-only exact locator and pre-effect receipt;
5. normalized effect and reconciliation receipt.

Product source and build revisions are not prerequisites for ordinary
consumer-side use of a documented public surface. They become prerequisites
only when the selected outcome is to change/rebuild the product or when a
required guarantee cannot be established or safely compensated at the public
surface.

If official owner information is missing, create a gap with the exact topic,
searched evidence, installed observation, classification, risk, owner,
disposition and refresh trigger. A bounded read-only probe may establish local
availability; it cannot manufacture product guarantees. Unknown atomicity,
idempotency, acknowledgement, destructive recovery, target identity, or
authority fails closed when the operation depends on it.

## Promotion And Fitness

New adapters and procedural extensions start report-only. Promotion requires
contract fixtures, unavailable/degraded behavior, duplicate/retry tests,
authority and sensitive-content tests, an alternate or unsupported-provider
path, rollback, and an owning review decision. A recurring adapter workaround
should become a tested adapter or harness hook rather than permanent plan prose.
