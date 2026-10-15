# Reusable Artifact Capability Lifecycle Contract

## Purpose

`reusable-artifact-capability-lifecycle/v1` turns one goal into a bounded,
digest-bound reusable-artifact shortlist and a report-only lifecycle
disposition. It composes the existing inventory and assessment contracts; it
does not redefine responsibility cards, external-candidate qualification, tool
admission, agent authority, phase transitions, acceptance, or promotion.

## Decision Order

1. Validate the request and exact inventory source-snapshot digest.
2. Apply mandatory base-class and scope constraints without inventing missing
   facts.
3. Select exact artifact ids.
4. Expand the closed relationship graph to the requested depth with a visited
   set.
5. Apply deterministic lexical matching over stable ids, source members,
   consumer refs, and validation refs.
6. Order by evidence tier, graph distance, matched-term count, artifact id,
   and source digest. Never emit a weighted total.
7. Apply mandatory, qualifying, comparative, and observational rubric layers
   separately and preserve unresolved facts.
8. Return one advisory disposition and residual gap.

The first implementation intentionally excludes embeddings, model-generated
scores, and RRF. The inventory lacks an accepted semantic index and broad
purpose-card coverage. A future adapter may combine independently evaluated
rankers, but it must retain deterministic ids, evidence refs, missing facts,
and the non-compensatory gate order.

## Progressive Disclosure

The selection report is a descriptor packet, not permission to materialize
all source. Consumers disclose in this order:

1. inventory unit metadata and source digest;
2. responsibility card or package entrypoint when one exists;
3. only the admitted source members needed for the current decision.

Protected authority, privacy, security, effect, and scope constraints are
repeated in the final decision packet. Prompt bodies, transcripts, private
reasoning, credentials, absolute local paths, raw memory content, runtime
handles, and executable external instructions are prohibited.

For material Component or reusable-Artifact operation, prefer the additive
`reusable-artifact-operation-request/v2`. It retains the bounded discovery
fields above and additionally binds one effective Agent subject, six-mode route,
requested lifecycle intent, success evidence, protected constraints, non-goals,
scope-expansion policy, material-change response, validation, and terminal
evidence. These fields constrain the outcome and environment without turning
Agency into an action allowlist or giving the request authority.

## Dispositions

- `reuse_as_is`
- `compose_existing`
- `improve_existing`
- `qualify_external`
- `wrap_external`
- `build_internal`
- `retain_task_specific`
- `reject`
- `require_context`

Only local selection can be derived by the deterministic selector. External
adoption/wrapping and internal construction require the assessment contract,
owner evidence, and their own generator-validator or tool-admission path.

## Coverage And Enrichment Review

Post-settlement review must not collapse every useful finding into
`reuse_as_is`, `improve_existing`, or direct promotion. Before a current-session
orchestrator changes source, it records the affected responsibility and current
provision state as `full`, `partial`, `conflicting`, or `absent`, then chooses
one or more owner-aligned routes:

- `component_enrichment`: the high-level Component already owns the decision
  and needs a port, policy, algorithm, invariant, research trace, or evaluation
  case;
- `artifact_enrichment`: a native reusable Artifact already owns the semantics
  and needs a stronger descriptor, lifecycle, checker, evidence, or example;
- `new_independent_unit`: the gap has its own lifecycle, version, compatibility,
  owner, or validation boundary;
- `runtime_only_support`: the evidence is specific to a task, provider, lane,
  environment, or claim;
- `external_capability`: an external domain supplies the behavior while local
  policy remains provider-neutral; or
- `require_context`: ownership, safety, applicability, authority, or evidence
  cannot yet be established.

This route supplements the lifecycle dispositions above. A run-private
candidate may provide evidence for several routes but cannot select or accept
one. The orchestrator must compare existing provision with the proposed
increment, retain counterevidence and limitations, use independent validation,
and keep current working claims on their frozen framework revision.

## Rubric Layers

- Mandatory: exact identity/digest, authority, required ownership/scope,
  privacy, security, effect, provenance, compatibility, fallback/recovery.
- Qualifying: consumer and capability fit, interface evidence,
  representative validation, bounded context, lifecycle owner.
- Comparative: directness, composition burden, maintenance, portability,
  reversibility, expected net reuse.
- Observational: candidate counts, tiers, unresolved facts, durations,
  failures, recovery, and accepted-outcome joins.

No scalar score, weighted sum, average, rating, or use count may compensate for
a failed mandatory criterion.

## Responsibility Lifecycle Matrix

| Responsibility                | Create when                                                                                            | Operate with                                                                                                        | Improve from                                                                            | Useful observations                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Loop Architecture Component   | one cohesive high-level control decision needs typed ports, local policy, and deterministic mechanisms | exact component revision, native owner, port contracts, admitted Artifact refs, compliance, and failure disposition | responsibility overlap, port drift, missing algorithm evidence, or repeated hold        | decision reproducibility, false allow/block, port compatibility, and bounded context |
| Loop Architecture Composition | compatible Components need one mode-bound controller and typed edge order                              | exact component revisions, activation conditions, injected Artifact refs, runtime handoff, and reassessment         | unnecessary stage activation, edge mismatch, runtime parity gap, or unowned convergence | activation precision, edge closure, adapter parity, reassessment, and stop reason    |
| Workflow                      | a repeatable ordered outcome crosses multiple responsibilities                                         | typed inputs/outputs, gates, handoffs, termination and settlement                                                   | handoff loss, topology mismatch, repeated recovery or unowned state                     | accepted outcome join, handoff completeness, settlement and recovery                 |
| Loop                          | an objective needs bounded iteration and reassessment                                                  | exact phase/attempt state, stop conditions, context/tool/memory boundaries                                          | repeated fingerprint, convergence failure, drift or excess retries                      | convergence, attempts, stop reason, recovery and residual gap                        |
| Agent profile                 | one stable output responsibility needs bounded judgment                                                | evidence, capability, authority, tools, writes, delegation, budget and validator                                    | recurring output-contract miss, capability mismatch or role overlap                     | output-contract validation, escalation, handoff and rejected assignment              |
| Agent architecture            | multiple roles need explicit ownership and topology                                                    | pattern, parent/validator/integration bindings and independent settlement                                           | coordination loss, duplicated decisions, fan-in omission or bottleneck                  | activation, handoff, dissent, validation and per-resource settlement                 |
| Skill                         | a repeatable instruction procedure has a precise trigger                                               | progressive instructions, references, deterministic helpers and stop behavior                                       | trigger false positive/negative, noisy context, failure or drift                        | trigger precision, reference/body disclosure, success, fallback and recovery         |
| Hook                          | a lifecycle boundary needs a repeatable check or projection                                            | exact timing, ordering, idempotency, failure, receipt and authority non-effect                                      | missed/duplicate activation, stale input or false block                                 | activation correctness, duplicate rate, latency and unresolved findings              |
| Contract/checker              | an invariant needs a portable record and deterministic check                                           | schema, vocabulary, examples, negative/mutation tests and strength state                                            | false positive/negative, bypass, format drift or poor diagnosis                         | fixture/mutation coverage, finding classes, parity and rollback                      |
| Knowledge reference           | reusable claims need identity, provenance and refresh                                                  | task-purpose query, claim roles, conflicts, omissions and freshness                                                 | retrieval miss, stale/conflicting claim or consumer misuse                              | retrieval sufficiency, freshness, conflict, omission and accepted use                |
| Context projection            | one consumer needs selected knowledge within a budget                                                  | protected claims, selected/excluded refs, derivations and token/item budgets                                        | protected omission, noise, lost constraint or position sensitivity                      | precision/coverage, protected-claim retention, budget and reload rounds              |
| Memory policy/evidence        | cross-turn/worktree metadata needs namespace and retention rules                                       | metadata-only inventory, sensitivity, freshness, publication and deletion                                           | stale namespace, privacy leak, merge error or failed recovery                           | namespace violations, staleness, recovery and publication rejections                 |
| Tool adapter                  | repeated mechanical or provider work needs typed effects                                               | exact target, authorization, receipt/read-back, idempotency and fallback                                            | schema/effect drift, failure, retry ambiguity or provider coupling                      | success/failure, duration, receipt/read-back, retry and recovery                     |
| MCP binding                   | a stable multi-consumer cross-runtime capability needs a protocol                                      | revision/capability discovery, authorization, disclosure, transport and outage policy                               | version drift, trust/disclosure gap, outage or consumer incompatibility                 | discovery parity, protocol/auth failure, disclosure, duration and fallback           |
| Dynamic blueprint             | no reusable package covers one finite task topology                                                    | expiry, exact parent contracts, narrowing-only authority and validation                                             | repeated recurrence, rejection, unsafe widening or stale materialization                | validation, expiry, recurrence and promotion-candidate evidence                      |

The row is a responsibility lens, not a new inventory owner. A specialization
must retain the base responsibility declared by the kind catalog.

## Scope-Aware Reuse Evidence

- Framework observations test portability, independent consumer coverage,
  backward compatibility, general failure/recovery, and owner continuity.
- Team observations test explicit team owner and consumers, outcome fit across
  representative work items, narrowed authority, and local maintenance burden.
- Personal observations test identity-free template portability, local-only
  state separation, no private-data publication, easy reset, and safe fallback.

Metrics bind exact artifact version/digest, scope, operation, and accepted
outcome or failure/recovery receipt. Aggregate by component and scope, never by
person, user, prompt, worker, Task, Run, worktree, branch, or commit identity.

## Package Layout

```text
reusable-artifact-capability-lifecycle-contract/
  README.md
  schemas/
    reusable-artifact-operation-request.schema.json
    reusable-artifact-operation-request-v2.schema.json
    reusable-artifact-selection-report.schema.json
  vocabularies/reusable-artifact-capability-lifecycle-profile.json
  examples/reusable-artifact-operation-request.example.json
  examples/reusable-artifact-operation-request.v2.example.json
  scripts/
    prepare_reusable_artifact_operation_request.py
    select_reusable_artifact_candidates.py
    check_reusable_artifact_capability_lifecycle.py
    test_reusable_artifact_capability_lifecycle.py
```

## Usage

```sh
python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/scripts/check_reusable_artifact_capability_lifecycle.py \
  --record-kind request \
  artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/examples/reusable-artifact-operation-request.example.json

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/scripts/check_reusable_artifact_capability_lifecycle.py \
  --record-kind request \
  artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/examples/reusable-artifact-operation-request.v2.example.json

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/scripts/prepare_reusable_artifact_operation_request.py \
  --repo-root . \
  artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/examples/reusable-artifact-operation-request.example.json \
  > .collab/artifacts/reusable-artifact-operation-request.json

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/scripts/select_reusable_artifact_candidates.py \
  --repo-root . .collab/artifacts/reusable-artifact-operation-request.json

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/scripts/test_reusable_artifact_capability_lifecycle.py
```

## Non-Authority Boundary

The request, selector, checker, report, and rubric have `authorityEffect:
none` and `acceptedAsEvidence: false`. They cannot install or share a Skill,
connect or publish an MCP server, invoke a tool, disclose memory, write source,
activate an agent, select a phase, accept output, integrate a change, promote a
component, or retire source.

The tracked example uses a non-current placeholder inventory digest because it
is itself part of the inventory source snapshot. Always use the preparation
tool to bind a runtime request to the current snapshot; never hand-edit the
generated inventory to make the example appear current.
