# Model Cost Routing Governance

## Purpose

This document defines how a loop selects a model, reasoning effort, and service
tier without coupling model strength to AI execution mode or treating a costly
model as additional authority. The objective is the lowest expected cost per
successful task that still satisfies the selected output, validation, safety,
latency, and compatibility contracts.

Model routing begins report-only. Runtime enforcement requires shadow evidence,
versioned provider catalogs, usage normalization, budget-owner acceptance, and
rollback. Current provider facts are referenced through catalog snapshots rather
than copied into plan prose.

## Independent Decision Axis

Model cost routing is independent from:

- work purpose and workstream;
- AI execution mode;
- coordinator mode and architecture pattern;
- capability and authority decisions;
- evidence tier and validation strength;
- execution surface and provider connection;
- tool, workspace, commit, external-action, and session-control permission.

Mode and role may contribute non-authorizing workload evidence. Neither may fix
one provider model or reasoning effort. A more capable or expensive model never
writes, dispatches, commits, approves, or controls a session without the same
capability-owner decision required for a cheaper model.

The structured contract is defined by
[Model Execution Cost Policy Contract](../../../../agent-loop/execution-preparation/tool-capability-resolution/policy/model-execution-cost.policy.md).

## Optimization Objective

Do not optimize only the price of one call. Repeated cheap failures can cost
more than one appropriately selected call. Optimize:

```text
expected cost per successful task
  = expected total execution cost / accepted task outcomes
```

`accepted task outcome` means the declared output contract and validation gate
passed. Tool completion, a syntactically valid answer, or lower token count is
not success by itself.

Cost estimates include every priced component available from the provider:

- uncached input, cached input, and cache writes;
- output and reasoning usage;
- short- or long-context price brackets;
- service tier;
- tool calls, search content, containers, storage, and other metered effects;
- retries, validators, fan-in, and failed or rejected contributions.

Record unknown components explicitly. Never report a partial estimate as exact.

## Workload Facts

Select from normalized facts rather than prompt keywords. At minimum capture:

- task and output-contract class;
- reversibility and risk class;
- uncertainty and dependency complexity;
- expected input, cached, cache-write, and output volume;
- context-window and multimodal requirements;
- latency class and whether deferred processing is allowed;
- tool, structured-output, endpoint, state-replay, and cache requirements;
- deterministic, model-based, or human validation strength;
- prior attempt fingerprints and accepted evaluation evidence;
- per-call, assignment, phase, and session budget state.

When a user-owned requirement needed for safe selection is missing, issue one
bounded human decision request. Do not create additional discovery agents,
documents, or readiness audits to infer it.

## Quality Classes And Reasoning

Use provider-neutral quality classes:

- `economy`: high-volume, latency- or cost-sensitive, mechanically verifiable
  work;
- `balanced`: ordinary engineering, review, and bounded implementation;
- `frontier`: complex, high-risk, ambiguous, or quality-first work.

Use canonical reasoning efforts `none`, `low`, `medium`, `high`, `xhigh`, and
`max`. Preserve a workload's effective effort before tuning, then compare the
same effort and one lower on representative evaluations. `xhigh` and `max`
require measured quality benefit; they are not normal readiness or coordinator
defaults.

An execution surface may expose an additional preset. Store it separately as a
surface preset with a capability-snapshot ref. Do not silently equate it with a
canonical provider effort.

## Mode And Role Starting Hints

These are starting candidates, not fixed mappings:

| Mode or role              | Starting quality | Starting effort | Escalate when                                              |
| ------------------------- | ---------------- | --------------- | ---------------------------------------------------------- |
| communication             | economy          | none or low     | long-context synthesis or material factual risk            |
| investigation             | balanced         | medium          | cross-boundary causes conflict or evidence stays ambiguous |
| single task               | balanced         | low or medium   | public contract, schema, authority, or hard-safety risk    |
| loop coordinator          | balanced         | medium          | final synthesis cannot reconcile accepted stage evidence   |
| ordinary worker           | balanced         | low or medium   | a measured output gap survives one corrected attempt       |
| final high-risk validator | frontier         | high or xhigh   | only when validation is not deterministic                  |
| session control           | economy          | none or low     | recovery semantics require non-trivial judgment            |

Orchestration does not make every assignment frontier work. Resolve the
coordinator, workers, reviewers, and final synthesis independently. Do not
dispatch more model work when a deterministic checker can prove the contract.

## Selection And Escalation

Resolve model execution in this order:

1. Resolve purpose, mode, bounded slice, capabilities, and human gates.
2. Normalize workload and compatibility facts.
3. Load the accepted provider capability and pricing snapshots.
4. Remove candidates that fail endpoint, context, modality, tool, output, data,
   service-tier, or surface constraints.
5. Apply role profile quality and reasoning bounds.
6. Estimate total assignment and phase cost, including validation and retry.
7. Select the least-cost candidate expected to meet the accepted quality gate.
8. Materialize the decision and estimate before dispatch.
9. Normalize actual usage, cost, latency, and validation outcome after execution.
10. Keep, lower, escalate once, ask a human, degrade, or stop.

The same failure fingerprint must not repeat with the same model, effort,
context, and prompt. One phase has at most one automatic quality or effort
escalation. A second unresolved attempt routes to a human decision, rescope, or
stop according to the phase contract.

Quality-critical work may begin at `frontier`; cheapest-first execution is not
mandatory. The decision must name why the expected failure cost of a lower
class exceeds the selected candidate's cost.

## Provider And Endpoint Compatibility

Provider catalogs own model identifiers, aliases, limits, endpoint features,
pricing brackets, and observed timestamps. Plans and role profiles own only
provider-neutral requirements and allowed bounds.

For OpenAI GPT-5.6, use the versioned
[OpenAI GPT-5.6 Provider Catalog](../../../../external/model-provider/openai-gpt-5-6/provider-catalog.json).
The live OpenAI model guide and pricing page remain authoritative when a later
implementation refreshes that snapshot.

Endpoint incompatibility is a hard selection constraint. For example, a route
that requires reasoning plus function tools must use an endpoint and request
shape that supports both. The router must not remove a required tool or lower a
required reasoning contract merely to make a candidate executable.

## Budget And Human Gates

Budgets use explicit units and scope:

- estimated and actual currency per call;
- assignment, phase, session, and optional workspace caps;
- maximum attempts and one automatic escalation;
- context, output, tool-call, and wall-time limits;
- warning and hard-stop thresholds;
- budget owner and override authority.

Crossing a warning threshold may lower a later non-critical assignment or ask
for a strategy change. Crossing a hard cap blocks new dispatch until the budget
owner approves an override. Budget pressure never weakens validation, safety,
or authority gates.

## Runtime Observation And Memory

The selected `.collab/memory` session records canonical refs for:

- workload facts and candidate set;
- selected model, returned model identity, canonical effort, surface preset,
  endpoint, service tier, pricing snapshot, and decision reasons;
- estimated usage and cost with confidence/classification;
- actual input, cached input, cache-write, output, reasoning, tool, container,
  retry, latency, and cost observations;
- output-contract and validation results;
- escalation, de-escalation, human decision, degradation, and stop facts;
- assignment, phase, and session cost-per-success projections.

Runtime files are projections of canonical ledger facts. Source-controlled
catalogs and governance documents are not rewritten after every run. A price
refresh creates a new catalog revision; an old decision retains the exact
snapshot ref used for its estimate.

## Activation And Rollback

Promote in this order:

```text
contract and catalog checks
  -> usage-only observation
  -> shadow selection and cost comparison
  -> bounded canary with current-route fallback
  -> owner-accepted activation
```

Record four independent activation states:

- approval: the authorized owner accepted cohort, budget, and thresholds;
- configuration: the runtime can recognize the versioned flag and cohort;
- effective activation: the flag currently changes eligible routing;
- observation: effective calls are being observed or have reached evaluation.

Use `approved`, `configured`, `active`, and `observing` only for their own
state. Approval plus configuration with an unset flag is not active. Observation
cannot precede effective activation. Cohort expansion is a new owner decision,
not a consequence of elapsed time or sample count.

Rollback restores the prior effective selector while retaining decisions and
observations. New model, cache, persisted-reasoning, pro, programmatic-tool, or
multi-agent features are separate opt-in changes and do not enter baseline
activation implicitly.

## Stop Conditions

Stop or request a human decision when:

- a mode, role, model name, or reasoning preset is treated as authority;
- the provider snapshot is missing, stale beyond policy, or incompatible with
  the intended endpoint;
- cost cannot be estimated within the accepted confidence policy;
- a candidate exceeds a hard budget or role bound;
- the same failure fingerprint would be repeated without a changed strategy;
- required validation would be weakened to preserve a cheaper route;
- actual usage cannot be reconciled with the selected model and price snapshot;
- a surface-only preset is presented as a portable provider effort;
- a report-only recommendation would become effective without shadow parity,
  owner acceptance, and rollback.
