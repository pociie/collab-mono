# Work Coordination Tool Boundary Contract

## Purpose

This contract keeps external tool behavior from becoming work-coordination
policy. It defines a provider-neutral observation envelope between Git, Orca,
Codex, GitHub, project records or future adapters and the deterministic work-
coordination graph kernel.

The boundary is report-only. It cannot invoke a provider, mutate a worktree,
dispatch a session, select a plan, schedule a wave, integrate a candidate or
declare completion.

## Responsibility Model

| Role                             | Owns                                                                                                                           | Must not own                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| graph domain kernel              | graph vocabulary, normalization, invariants, SCC, reachability, conflict projection, advisory waves and convergence predicates | CLI, files, clocks, auth, provider names, retries or raw output                    |
| observation application boundary | required fact kinds, semantic snapshot seal, completeness/currentness admission, evidence digest and typed refusal             | collection commands, provider-specific parsing or graph-policy override            |
| external-tool adapter            | capability discovery, exact target read, provider response translation, observation status and typed failure                   | graph edges inferred beyond its fact contract, scheduling, ownership or acceptance |
| composition owner                | selects adapters, narrows capability and authority, supplies current target binding                                            | policy hidden in provider selection or silent fallback                             |
| effect owner/operator            | separately authorized external mutation and post-effect reread                                                                 | treating a report-only graph or observation as effect authority                    |

This allocation follows the repository module rule:

```text
domain graph policy -> application observation port -> composition binding -> provider adapter
```

## Provider-Neutral Observation Envelope

`work-coordination-tool-observation/v1` contains exactly:

- one normalized semantic graph snapshot and its digest;
- the domain fact kinds required for that snapshot;
- closed observations with fact kind, provider ref, adapter revision,
  capability ref, status, semantic snapshot digest, target revision, evidence
  ref and optional typed failure code.

The portable envelope excludes credentials, absolute paths, prompt bodies,
transcripts, private reasoning, raw command output, mutable terminal handles and
replayable approvals. Exact runtime locators remain in the local execution
envelope governed by the external-tool context contract.

## Fact Kinds And Current Owners

| Fact kind               | Typical current source               | Deterministic responsibility                                                                                        |
| ----------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `repository_snapshot`   | Git plus bounded filesystem adapter  | report exact local HEAD, status/path facts and target revision; never infer ownership or acceptance                 |
| `work_session_snapshot` | Orca/Codex session adapters          | report selected workspace/session identity and observed lifecycle; never infer Git base or completion               |
| `plan_snapshot`         | canonical project plan/phase records | report selected revision and binding; never infer selection from a terminal or branch                               |
| `propagation_snapshot`  | message/receipt event adapter        | report advertise/replace/withdraw/ack evidence and cursor; never treat send as apply                                |
| `convergence_snapshot`  | lifecycle/effect observers           | report terminal, acknowledgement, withdrawal and effect settlement; never use silence or empty queues as completion |

GitHub remains the owner of hosted issue, pull-request, review, check and
Actions facts when those facts enter a later snapshot. It does not own local
Git state or graph policy.

## Admission And Failure Semantics

Before graph analysis, the boundary must:

1. close-validate and normalize the semantic snapshot with the graph schema;
2. recompute its digest rather than trust a provider-supplied digest;
3. require at least one `current` observation for every required fact kind;
4. require every observation to bind the same semantic snapshot digest;
5. reject `current` observations carrying a failure and non-current
   observations missing a typed failure;
6. calculate tool evidence separately from semantic graph evidence;
7. call the pure graph kernel only after tool evidence admission succeeds.

Missing, stale, degraded, unavailable, unknown or contradictory required
evidence returns `tool_evidence_unavailable` with no graph analysis. A valid
observation envelope cannot override graph rejection. Unknown fields, including
raw provider output, fail closed and are not echoed.

There is no arbitrary-shell, cached-success or alternate-provider fallback.
Composition may select another declared adapter only by constructing a new,
current envelope. Timeout or uncertain external effect outcomes require a
provider reread before retry; an idempotency claim must come from the adapter
manifest and the provider operation, not from this boundary.

## Determinism And Provider Invariance

The semantic snapshot digest and graph digest exclude provider identity,
adapter revision, capability name and evidence locator. The tool evidence digest
includes those fields. Therefore:

- reordering equivalent observations changes neither digest;
- substituting providers with identical normalized facts keeps the graph result
  identical while changing tool evidence;
- changing semantic facts requires a new semantic snapshot digest;
- a tool outage blocks admission rather than changing nodes, edges or policy;
- no provider can return an authoritative candidate wave.

## Evaluation Contract

Hard gates:

- pure kernel and boundary import no filesystem, process, network, clock,
  environment or provider SDK;
- semantic permutation and provider substitution preserve graph results;
- incomplete/currentness/digest failures prevent graph invocation;
- valid tool evidence cannot bypass cycle, drift, overflow or convergence
  rejection;
- raw/private provider output is rejected without reflection;
- every result retains `authorityEffect: none` and
  `acceptedAsEvidence: false`.

Advisory measures include boundary latency, normalized envelope size, required-
fact coverage, unavailable/stale rate, provider substitution coverage and
diagnostic specificity. Advisory scores cannot compensate for a hard-gate
failure.

Evaluation must distinguish algorithm correctness from adapter collection
completeness, construct validity from fixture coverage, and internal validity
from provider/environment drift. Passing fixtures do not prove that production
adapters collect every conflict or convergence fact.

## POC Binding And Promotion

The current POC consists of:

- pure graph kernel `work_coordination_graph.py`;
- file-only inbound adapter `work_coordination_graph_cli.py`;
- pure observation boundary `work_coordination_tool_boundary.py`;
- file-only inbound adapter `work_coordination_tool_boundary_cli.py`;
- closed JSON Schemas, sanitized fixture and provider-invariance tests.

It does not implement provider adapters or change a product runtime module.

Promotion beyond report-only requires adapter manifests, unavailable/degraded/
duplicate/retry fixtures, complete-or-unknown collection, exact target binding,
sanitized real-history shadow replay, privacy review, recovery testing,
independent validation and explicit governance acceptance.

The [Work Coordination Promotion Readiness Contract](work-coordination-promotion-readiness-contract.md)
defines the canonical source bundle and exact-candidate review packet for those
gates. Tool adapters can supply evidence to that bundle but cannot assert its
completeness, accept a review or activate the accepted control strength.

## Relationships

- [Work Coordination Graph Contract](work-coordination-graph-contract.md)
- [Work Coordination Promotion Readiness Contract](work-coordination-promotion-readiness-contract.md)
- [Tool Adapter And Procedural Extension Contract](../../execution-preparation/tool-capability-resolution/tool-adapter/contract.md)
- [Tool Capability Resolution Governance](../../execution-preparation/tool-capability-resolution/governance.md)
- [External Tool Context Operation](../../../../docs/reference/operations/external-tool-context-operation.md)
- [Tool-Neutral Work Coordination Operation](../../../knowledge/operations/tool-neutral-work-coordination-operation.md)
- [Responsibility, Domain Boundary And Algorithm Evaluation](../../../knowledge/sources/responsibility-domain-tool-boundary-and-algorithm-evaluation.md)
