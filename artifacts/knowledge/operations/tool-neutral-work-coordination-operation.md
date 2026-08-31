# Tool-Neutral Work Coordination Operation

## Knowledge Identity

- Knowledge ID: `knowledge:operation:tool-neutral-work-coordination`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `provider-neutral observation admission and deterministic graph evaluation for same-worktree multi-session coordination`
- Owners: `agent-operation, loop-architecture and worktree-lifecycle owners`
- Tags: `external-tool, worktree, graph, observation-port, anti-corruption-layer, provider-invariance, evaluation`
- Last reviewed: `2026-08-15`
- Review cadence: `90 days or on tool, schema, graph, worktree, privacy or promotion change`
- Content revision: `tool-neutral-work-coordination-operation/v1`

## Summary

Operate work coordination through two immutable projections: a semantic graph
snapshot and a tool evidence envelope. External tools observe facts; the
application boundary admits only complete, current and digest-consistent
evidence; the pure graph kernel makes deterministic report-only findings.

This prevents provider outages, version changes, output formatting and session
handles from changing graph policy. It also prevents a tool from claiming
ownership, readiness, acceptance or completion beyond the facts it owns.

## Scope And Applicability

Use this procedure when a same-worktree request-coordination graph is assembled
from external tools or project records, or when reviewing a provider adapter for
that graph. It applies to report-only POC and shadow evaluation. It does not
authorize live provider effects or production runtime adoption.

## Knowledge Claims

| Claim ID                                    | Kind           | Statement                                                                                                                                           | Confidence | Source refs                                                                   |
| ------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------- |
| `claim:tool-neutral:separate-digests`       | owner-decision | Semantic graph evidence and provider/tool evidence use separate digests so provider substitution cannot silently change policy.                     | high       | `source:local:tool-boundary-contract`, `source:local:responsibility-analysis` |
| `claim:tool-neutral:current-required-facts` | owner-decision | Every selected required fact must have current, same-snapshot evidence before graph evaluation; unavailable or contradictory evidence fails closed. | high       | `source:local:tool-boundary-contract`, `source:local:external-tool-operation` |
| `claim:tool-neutral:evaluation-layers`      | inference      | Domain algorithm, observation admission, provider adapter and end-to-end convergence require independent hard gates and advisory metrics.           | high       | `source:local:responsibility-analysis`, `source:local:graph-evaluation`       |

## Sources And Provenance

| Source ID                              | Authority      | Locator                                                                                                                                    | Revision or observation | Supports                                                        | Limitations                                 |
| -------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- | --------------------------------------------------------------- | ------------------------------------------- |
| `source:local:tool-boundary-contract`  | owner-document | [Work Coordination Tool Boundary Contract](../../agent-loop/work/issue-worktree-orchestration/work-coordination-tool-boundary-contract.md) | current branch revision | fact vocabulary, digest, admission, failure and authority rules | Report-only; no production adapters.        |
| `source:local:responsibility-analysis` | secondary      | [Responsibility, Domain Boundary And Algorithm Evaluation](../sources/responsibility-domain-tool-boundary-and-algorithm-evaluation.md)     | reviewed 2026-08-15     | RDD, DDD, ports/adapters and evaluation methodology             | General evidence requires local mapping.    |
| `source:local:external-tool-operation` | owner-document | [External Tool Context Operation](../../../docs/reference/operations/external-tool-context-operation.md)                                   | current branch revision | current tool owners, live target, privacy and reread boundaries | Exact live capability is not persisted.     |
| `source:local:graph-evaluation`        | owner-document | [Work Coordination Graph POC Evaluation](./work-coordination-graph-poc-evaluation.md)                                                      | reviewed 2026-08-14     | graph hard gates, corpus and promotion boundary                 | Production edge collection remains unknown. |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `work-coordination tool-boundary POC implementation owner`
- Method: `contract comparison, strict schema, import-boundary inspection, provider-substitution properties, adversarial fixtures and compatibility tests`
- Residual uncertainty: `production adapter manifests, complete fact collection, unavailable/degraded/retry suites, real-history replay and independent review remain unavailable`

## Current Engineering Tool Inventory

| Surface         | Facts it may own                                                                                   | Deterministic adapter responsibility                                                                                       | Forbidden inference                                                              |
| --------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Git             | local objects, refs, HEAD, index/worktree status, ancestry and configured remotes                  | bind exact repository/worktree/revision; use stable machine output; normalize status/path facts; report command failure    | clean/committed means owned, accepted, pushed or complete                        |
| Orca            | managed worktree metadata, folder context, terminals, messages, artifacts and runtime observations | bind exact managed context and fresh handle; normalize session/worktree observations; expose unsupported/unknown semantics | Orca lineage equals Git base; terminal/process state equals task completion      |
| Codex           | selected workspace/session and bounded agent interaction observations                              | bind explicit workspace/session; expose message/turn receipt or unavailable state without prompt/transcript publication    | model output/private reasoning equals fact, authority, acceptance or convergence |
| GitHub          | hosted issue, PR, review, check, Actions and repository-provider state                             | bind host/repository/item/revision; reread before/after effects; normalize pagination and typed provider errors            | local branch or green check means merged, accepted or deployed                   |
| project records | selected plan/phase, request, ownership and governance revisions                                   | emit exact canonical revision and digest                                                                                   | terminal, branch or provider item silently selects a plan                        |
| CLI/filesystem  | inbound JSON transport for the POC                                                                 | read one declared file and print one closed report                                                                         | file presence or successful exit proves semantic validity                        |

Tool availability is evidence only. Exact capabilities and versions must be
refreshed before a version-sensitive effect using the external-tool context
operation. The portable graph envelope stores no credentials, raw output,
absolute paths or mutable runtime handles.

## Operating Procedure

1. Run shared-worktree preflight/settlement and bind the selected request,
   target HEAD, governing contract, plan revision and event cursor.
2. Classify required facts as repository, session, plan, propagation and
   convergence facts. Unknown required facts remain required; they are not
   omitted to obtain a pass.
3. Select declared adapters through composition. Each adapter reads only its
   owned surface and emits a closed observation with current/degraded/
   unavailable/unknown/stale status and typed failure.
4. Build one normalized semantic snapshot. Recompute its digest locally and
   attach every observation to that digest and an exact target revision.
5. Pass the envelope through the tool boundary. Structural, digest,
   completeness or currentness failure returns `tool_evidence_unavailable` and
   no graph analysis.
6. If admitted, run the pure graph kernel. Graph drift, cycle, dangling edge,
   overflow or nonconvergence remains a graph rejection even when all tools
   reported success.
7. Present findings, full typed causes, freshness and separate semantic/evidence
   digests. Candidate waves are advisory only and re-enter normal admission.
8. For any separately authorized effect, create a local execution envelope,
   verify target/capability/authority, execute once and reread. On uncertain
   outcome, reread before retry.
9. Rebuild from current sources after any wait, target/provider/plan revision or
   acknowledgement change. Never patch canonical state to make a snapshot pass.
10. Complete work only through the owning lifecycle settlement contract.

## Conflict, Outage And Redistribution Handling

- A detected graph conflict expands review to its connected component; plan and
  integration owners decide serialize, isolate, rebase or redistribute.
- A tool outage freezes decisions that require its facts but permits bounded
  read-only diagnosis from clearly stale evidence.
- A substituted provider must produce the same normalized fact contract. Equal
  semantic facts yield the same graph result; the evidence digest records the
  provider change.
- Contradictory current observations fail closed. No priority order silently
  selects one provider.
- A new user request is first checked against the selected objective and plan
  graph. Goal-changing requests use the existing active-work impact/replan gate
  before redistribution.
- Direct shared-checkout mutation remains serialized. Parallel preparation uses
  isolated private candidates and one integration owner under the shared-
  worktree contract.

## POC Evaluation Result

Observation date: `2026-08-15`.

| Lens                           | Evidence                                                                                                                                               | Result | Residual limitation                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | --------------------------------------------------------------------------------------------- |
| responsibility/module boundary | graph kernel and observation boundary have no filesystem, process, network, environment, clock or provider SDK imports; CLI/file adapters are separate | pass   | legacy request evaluators still combine CLI and application logic outside this selected slice |
| domain determinism             | exhaustive four-node directed SCC oracle, exhaustive four-node conflict/capacity oracle and snapshot permutation tests                                 | pass   | small graphs do not establish production-scale performance                                    |
| provider invariance            | alternate provider/adapter/capability/evidence refs preserve semantic snapshot, analysis and graph digest while evidence digest changes                | pass   | equal normalized facts do not prove collection equivalence                                    |
| fail-closed evidence           | unavailable required fact, digest mismatch, unknown/raw field and structural envelope tests stop before graph analysis                                 | pass   | production unavailable/degraded adapter fixtures are not implemented                          |
| policy independence            | current tool evidence cannot override target-drift graph rejection                                                                                     | pass   | complete production edge collection remains unknown                                           |
| privacy/authority              | raw provider output is rejected without reflection; all reports retain no authority/no acceptance                                                      | pass   | authorized local diagnostic evidence requires a runtime retention implementation              |
| compatibility                  | existing graph, shadow replay and request-coordination tests remain passing; `agent-runtime` unchanged                                                 | pass   | no production consumer has adopted the boundary                                               |

Focused result: graph tests `11/11`, tool-boundary tests `11/11`, request-
coordination tests `41/41`. This is implementation-owner evidence, not
independent acceptance.

## Promotion Metrics And Gates

Hard rejection metrics:

- known conflict false-negative count greater than zero;
- provider substitution changes semantic graph output for equal normalized
  facts;
- missing/stale/contradictory required evidence invokes the kernel;
- unauthorized effect, raw/private output reflection or false completion;
- unknown retry outcome followed by mutation without reread.

Advisory metrics:

- per-fact current coverage and unknown/stale/unavailable rates;
- observation normalization and graph latency percentiles by graph size;
- fixture mutation score and diagnostic code specificity;
- provider contract-test pass rate;
- conflict conservative false-positive rate, wave utilization and replan rate;
- operator recovery time and evidence-envelope size.

Do not combine these into one compensating score. Report population, revision,
environment, sample count and confidence/uncertainty. Promotion requires all
hard gates plus sanitized historical replay, adapter contract fixtures,
recovery evidence and independent owner review.

## Recovery And Rollback

On adapter or boundary failure, preserve canonical request/plan/candidate
records, mark derived evidence invalid, stop effectful dispatch, reread the
owning tools and rebuild the envelope. Rollback of this additive POC removes the
boundary evaluator, CLI, schema, fixture and loop metadata while retaining the
source analysis and existing graph contract. It does not require changes to
`apps/components/core-domain/agent-runtime`.

## Unknowns And Conflicts

- Equal normalized facts prove kernel independence but not that two providers
  observed equivalent real state.
- A provider can be available while returning incomplete facts; adapter contract
  tests and complete-or-unknown collection remain mandatory.
- Fail-closed currentness protects correctness but reduces availability during
  tool outages; only read-only diagnosis may continue from marked stale evidence.
- The current POC has no production effect or raw-evidence retention adapter.

## Relationships

- `knowledge:source:responsibility-domain-tool-boundary-algorithm-evaluation`
- `knowledge:operation:work-coordination-graph-poc-evaluation`
- `knowledge:operation:worktree-multi-session-request-coordination`
- `knowledge:operation:external-tool-context-acquisition`
- [Work Coordination Tool Boundary Contract](../../agent-loop/work/issue-worktree-orchestration/work-coordination-tool-boundary-contract.md)
- [Tool Boundary POC Roadmap](../../../docs/plan/agent-operation/worktree-request-coordination/tool-boundary-poc-roadmap.md)

## Retrieval Cues

`same worktree external tool boundary`, `Git Orca Codex graph responsibility`,
`provider invariant coordination`, `tool evidence unavailable`, `semantic
snapshot tool evidence digest`, `anti corruption work coordination`.

## Invalidation And Refresh

Refresh when a provider or CLI changes, a fact kind/schema changes, the selected
plan/event model changes, a production adapter appears, evaluation finds a
false negative, or promotion beyond report-only is proposed.

## Non-Authority Boundary

This procedure cannot authorize a tool effect, write source, dispatch a worker,
select or mutate a plan, transfer ownership, integrate a candidate, accept a
result or declare convergence.

## Change History

- 2026-08-15: Added current tool responsibility inventory, provider-neutral
  observation procedure and code-level POC evaluation.
