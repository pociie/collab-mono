# Responsibility, Domain Boundary And Algorithm Evaluation

## Knowledge Identity

- Knowledge ID: `knowledge:source:responsibility-domain-tool-boundary-algorithm-evaluation`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `responsibility allocation, bounded-context protection, ports/adapters, external-tool failure semantics and algorithm-engineering evaluation`
- Owners: `loop-architecture, agent-operation and architecture owners`
- Tags: `RDD, DDD, anti-corruption-layer, ports-adapters, tool-boundary, determinism, property-testing, algorithm-evaluation`
- Last reviewed: `2026-08-15`
- Review cadence: `180 days or on tool adapter, graph schema, provider, promotion or evaluation-policy change`
- Content revision: `responsibility-domain-tool-boundary-algorithm-evaluation/v1`

## Summary

Responsibility-Driven Design supplies the object-level question—who knows,
decides, coordinates and translates—while DDD supplies the model boundary and
anti-corruption relationship. Hexagonal architecture turns that allocation
into an executable port/adapter boundary. Algorithm engineering then evaluates
the deterministic kernel separately from the fidelity and reliability of the
external observations feeding it.

For work coordination, external tools are fact observers or effect mechanisms,
not graph-policy owners. A provider-neutral semantic snapshot is sealed before
analysis; tool identity and receipts live in a separate evidence projection.

## Scope And Applicability

Use this analysis when separating work-coordination algorithms from CLI, API,
MCP, filesystem or runtime providers; designing adapter responsibilities; or
evaluating a graph POC for promotion. It supplies design and evaluation evidence,
not live provider capability, work ownership or effect authority.

## Knowledge Claims

| Claim ID                                             | Kind      | Statement                                                                                                                                                                                | Confidence | Source refs                                                                          |
| ---------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------ |
| `claim:tool-boundary:rdd-allocation`                 | inference | Assign graph decisions to a cohesive policy role and translation/provider mechanics to interfacer roles; revisit allocations when collaborations become unreliable.                      | high       | `source:wirfs-brock:rdd`, `source:wirfs-brock:object-design`                         |
| `claim:tool-boundary:bounded-context-acl`            | inference | A bounded work-coordination model plus anti-corruption translation prevents provider vocabulary and failure behavior from becoming domain semantics.                                     | high       | `source:evans:ddd-reference`, `source:evans:bubble-context`                          |
| `claim:tool-boundary:ports-adapters`                 | inference | A pure application can be tested through alternate and mock adapters when provider conversations are expressed as explicit ports.                                                        | high       | `source:cockburn:hexagonal`                                                          |
| `claim:tool-boundary:retry-not-policy`               | inference | Retry safety is operation-specific: protocol idempotency can justify retry after uncertain transport failure, but cannot be assumed for arbitrary provider effects.                      | high       | `source:ietf:rfc9110`                                                                |
| `claim:tool-boundary:stable-machine-surface`         | source    | Tool adapters should prefer documented stable machine formats such as Git porcelain instead of parsing human output.                                                                     | high       | `source:git:status`                                                                  |
| `claim:tool-boundary:evaluation-separation`          | inference | Formal correctness, implementation validity, data validity, reproducibility and external validity must be evaluated separately; one aggregate score can hide a safety failure.           | high       | `source:acm:algorithm-engineering`, `source:moret-shapiro:experimental-algorithmics` |
| `claim:tool-boundary:properties-and-counterexamples` | inference | Determinism, permutation, provider substitution and fail-closed behavior are well suited to property-style tests, but generator distribution and represented cases limit the conclusion. | high       | `source:claessen-hughes:quickcheck`, `source:mit:algorithm-engineering`              |

## Sources And Provenance

| Source ID                                        | Authority        | Locator                                                                                                                                                                          | Revision/observation                        | Supports                                                                 | Limitations                                                     |
| ------------------------------------------------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `source:wirfs-brock:rdd`                         | primary-external | [Responsibility-Driven Design](https://wirfs-brock.com/Design.html)                                                                                                              | observed 2026-08-15                         | roles, responsibilities and collaborations                               | Design method, not distributed consistency protocol.            |
| `source:wirfs-brock:object-design`               | primary-external | [Object Design: Roles, Responsibilities, and Collaborations](https://wirfs-brock.com/rebecca/books/ObjectDesign/)                                                                | observed 2026-08-15                         | responsibility and collaboration modeling                                | Does not select this repository's authority owners.             |
| `source:evans:ddd-reference`                     | primary-external | [Domain-Driven Design Reference](https://www.domainlanguage.com/ddd/reference/)                                                                                                  | observed 2026-08-15                         | bounded contexts, model relationships and anti-corruption layers         | Strategic guidance requires local model evidence.               |
| `source:evans:bubble-context`                    | primary-external | [Getting Started With DDD When Surrounded By Legacy Systems](https://www.domainlanguage.com/wp-content/uploads/2016/04/GettingStartedWithDDDWhenSurroundedByLegacySystemsV1.pdf) | observed 2026-08-15                         | bounded bubble context and incremental ACL                               | Legacy-system framing is analogous, not wire compatibility.     |
| `source:cockburn:hexagonal`                      | primary-external | [Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture)                                                                                                    | observed 2026-08-15                         | application ports and technology adapters                                | Does not prescribe tool evidence or retry schema.               |
| `source:ietf:rfc9110`                            | primary-external | [RFC 9110 HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110)                                                                                                                | current RFC observed 2026-08-15             | idempotent method and retry semantics                                    | Applies to HTTP methods; provider business effects may differ.  |
| `source:git:status`                              | primary-external | [git-status](https://git-scm.com/docs/git-status.html)                                                                                                                           | online documentation observed 2026-08-15    | stable porcelain machine surface                                         | Installed version and local help still govern flags.            |
| `source:acm:algorithm-engineering`               | primary-external | [Methodology of Algorithm Engineering](https://doi.org/10.1145/3769071)                                                                                                          | ACM Computing Surveys 2025                  | correctness, empirical methodology, validity and reproducibility         | General methodology; project hard gates remain owner decisions. |
| `source:moret-shapiro:experimental-algorithmics` | primary-external | [Algorithms and Experiments: The New (and Old) Methodology](https://www.jucs.org/jucs_7_5/algorithms_and_experiments_the.html)                                                   | JUCS 2001 observed 2026-08-15               | experimental evaluation of practical algorithms                          | Predates current provider/runtime practice.                     |
| `source:claessen-hughes:quickcheck`              | primary-external | [QuickCheck: A Lightweight Tool for Random Testing of Haskell Programs](https://doi.org/10.1145/1988042.1988046)                                                                 | original paper metadata observed 2026-08-15 | executable properties, generated inputs and counterexamples              | Random testing is not proof and depends on generators.          |
| `source:mit:algorithm-engineering`               | primary-external | [MIT 6.506 Algorithm Engineering](https://jshun.csail.mit.edu/6506-s24/lectures/lecture1.pdf)                                                                                    | Spring 2024 notes observed 2026-08-15       | fixed seeds, repetitions, real/synthetic data and environment disclosure | Teaching material, not project acceptance authority.            |
| `source:local:tool-governance`                   | owner-document   | [Tool Capability Resolution Governance](../../agent-loop/execution-preparation/tool-capability-resolution/governance.md)                                                         | current branch revision                     | repository port/adapter and authority policy                             | Provider-neutral; live capability must be reread.               |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `work-coordination POC implementation owner against author sources, standards, primary research and repository owner documents`
- Method: `source-to-responsibility mapping, authority-boundary review, evaluation-validity analysis and code-level falsifiable property selection`
- Residual uncertainty: `production adapter collection completeness, live provider equivalence, real-history corpus and independent acceptance remain unavailable`

## Responsibility And Domain Mapping

Use five questions before adding a tool call:

1. **Who knows the fact?** The canonical tool or project record reports a
   bounded observation and revision.
2. **Who decides?** The domain kernel owns graph invariants and policy.
3. **Who coordinates?** The application boundary verifies completeness,
   currentness and semantic binding before invoking policy.
4. **Who translates?** An adapter maps provider vocabulary and typed failures
   into the port without inventing domain truth.
5. **Who effects?** A separately authorized operator/adapter mutates the
   external system and rereads it; analysis does not imply permission.

In DDD terms, work coordination is its own bounded context. Git, Orca, Codex
and GitHub are upstream contexts with explicit relationships. Their adapters
are anti-corruption layers. Provider-specific ids, lifecycle names, retries and
raw output do not enter the ubiquitous graph language unless the domain owner
defines a stable semantic mapping.

## Evaluation Framework

Evaluate four layers independently:

| Layer                | Primary question                                           | Hard measures                                                                                            | Advisory measures                        |
| -------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| domain algorithm     | Is the normalized graph result correct and deterministic?  | oracle agreement, no conflict-in-wave, capacity bound, cycle/drift rejection, no false completion        | wave count, utilization, runtime         |
| observation boundary | Can incomplete or contradictory evidence reach policy?     | required-fact coverage, digest equality, currentness, closed schema, no raw reflection                   | envelope size, diagnostic specificity    |
| provider adapter     | Does the adapter collect and translate the right fact?     | target identity, stable machine surface, typed unknown/failure, duplicate and uncertain-outcome handling | latency, availability, retry count       |
| end-to-end operation | Does the operating model converge without authority drift? | no unauthorized effect, no stale overwrite, settlement receipts, recoverability                          | operator effort, replan rate, throughput |

Required test populations are exhaustive small graphs, adversarial synthetic
envelopes, provider-substitution/metamorphic cases, unavailable/degraded/retry
fixtures and sanitized historical shadow replay. Record fixture/revision,
environment, algorithm/adapter revision and exact command. Do not compare
performance across environments without disclosure.

## Validity Threats And Tradeoffs

- **Construct validity:** a passing graph test may validate policy while the
  adapter omits a real conflict edge. Measure collection completeness or mark it
  unknown.
- **Internal validity:** tool/version, target or fixture drift can explain an
  output change. Seal semantic and evidence digests independently.
- **External validity:** four-node exhaustive graphs and synthetic providers do
  not represent production scale or failure correlations. Add sanitized
  history before promotion.
- **Conclusion validity:** advisory averages can hide rare safety failures.
  Hard failures remain non-compensable.
- **Reliability vs availability:** fail-closed currentness prevents stale
  decisions but pauses work during tool outages. Permit read-only diagnosis,
  not inferred policy.
- **Portability vs diagnostics:** excluding raw output protects privacy and
  provider independence but reduces debug detail. Keep authorized raw evidence
  local and reference it opaquely.
- **Extensibility vs semantic drift:** opaque provider refs ease substitution;
  stable fact kinds and closed schemas prevent arbitrary mappings.
- **Performance vs auditability:** full recomputation and separate evidence
  digests cost work but make the POC reproducible. Measure before adding caches.

## Unknowns And Conflicts

- No production adapter currently proves complete conflict or convergence fact
  collection.
- Provider substitution proves kernel independence only for equal normalized
  facts; it does not prove the providers observe equivalent reality.
- Codex session state can support work-session evidence but cannot reveal
  private reasoning or prove task acceptance.
- RFC idempotency cannot be generalized to Git, Orca, Codex or GitHub effects
  without operation-specific evidence.
- An anti-corruption layer can itself contain mapping defects; contract tests
  and shadow comparison remain necessary.

## Relationships

- `knowledge:source:work-coordination-graph-algorithms`
- `knowledge:source:network-control-plane-conflict-propagation-models`
- `knowledge:operation:tool-neutral-work-coordination`
- `knowledge:operation:external-tool-context-acquisition`
- [Work Coordination Tool Boundary Contract](../../agent-loop/work/issue-worktree-orchestration/work-coordination-tool-boundary-contract.md)

## Retrieval Cues

`responsibility driven design tool adapter`, `DDD anti corruption external
tool`, `provider neutral graph algorithm`, `deterministic responsibility`,
`algorithm evaluation validity`, `property provider substitution`, `tool outage
fail closed`.

## Invalidation And Refresh

Refresh when fact kinds, graph schema, adapter manifests, provider semantics,
retry policy, privacy boundary, evaluation corpus or promotion authority changes.

## Non-Authority Boundary

This source analysis cannot select a provider, authorize a tool call, mutate a
worktree, dispatch a session, approve a plan, schedule a wave, accept a result
or declare convergence.

## Change History

- 2026-08-15: Added RDD, DDD, ports/adapters, retry and algorithm-engineering
  evidence for a provider-neutral work-coordination boundary.
