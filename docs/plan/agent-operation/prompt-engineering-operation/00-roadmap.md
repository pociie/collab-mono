# Prompt Engineering Operation Roadmap

## Purpose

Make prompt design for reusable artifacts, generated loops, and dynamic agents
evidence-based, bounded, testable, and compatible with Loop Architecture. The
roadmap joins reusable knowledge, a provider-neutral prompt contract,
deterministic validation, local operating evidence, and workflow routing.

This roadmap records ordering context. Mutable execution state, exact runtime
handles, raw prompts, transcripts, private reasoning, and local log paths do
not belong in `docs/plan/**` or reusable knowledge.

## Operating Decision

- Active slice: [Prompt knowledge and contract integration](phases/10-prompt-knowledge-and-contract-integration.md).
- Owner: prompt-contract publication owner, with repository integration owner
  retaining delivery authority.
- Scope: reusable prompt methods and limitations, sanitized local operating
  observations, a reference-only contract and checker, dynamic-agent and loop
  routing, reports, and validation.
- Non-scope: provider model changes, runtime prompt interception, hidden
  reasoning capture, automatic prompt optimization, new agent dispatch, or
  promotion of report-only checks to hard gates.
- Authority effect: none. Prompt quality evidence cannot grant tools, writes,
  approval, acceptance, integration, or external effects.

## Outcome Order

| Order | Outcome                           | Durable result                                                       |
| ----- | --------------------------------- | -------------------------------------------------------------------- |
| 1     | Evidence and method synthesis     | reusable prompt-design knowledge and bounded local audit report      |
| 2     | Contract and deterministic checks | schema, method vocabulary, example, checker, and adversarial tests   |
| 3     | Workflow adoption and delivery    | AGENTS/loop/dynamic-agent routing, indexes, validation, and draft PR |

The outcomes execute as one bounded phase on one isolated task worktree. They
do not create independently advancing phases or successor authority.

## Cross-Cutting Invariants

1. Instructions, knowledge, task goals, runtime narrowing, authority, and
   acceptance are separate contracts.
2. Prompt methods are selected for observed failure classes; techniques are
   not stacked by default.
3. Explicit chain-of-thought is neither required nor retained. Persist only
   task-relevant conclusions, evidence, decisions, and bounded diagnostics.
4. Reflection, search, sampling, tool use, and retries have explicit budgets,
   external checks, repeated-fingerprint handling, and stop conditions.
5. Prompt injection, wrong Git base, stale runtime state, permission widening,
   and semantic correctness cannot be solved by wording alone.
6. Evaluation is revision-bound and multidimensional. A scalar quality score
   cannot compensate for authority, privacy, or critical grounding failures.
7. Local observations remain sanitized snapshots with a population, method,
   time boundary, and stated limits; they are not billing or causal evidence.

## Dependencies And Integration Predecessors

- Accepted Git baseline: `origin/integration` at the preflighted commit.
- Required owners: knowledge governance, dynamic-agent composition, source
  control, loop operation, and documentation reporting.
- PRs `#88` and `#89` touch shared indexes or adjacent governance and are
  integration predecessors for conflict revalidation, not authority sources.
- External primary research and current official provider guidance are
  evidence inputs only.

## Completion Contract

The roadmap is complete for the selected consumer scope when the phase
contract is implemented, the new contract accepts its canonical example and
rejects adversarial fixtures, knowledge and loop fitness pass, links and
formatting pass, the candidate is committed, and a draft PR targets
`integration` with residual limitations stated.

Completion does not imply runtime adoption, independent acceptance, merge,
provider behavior stability, or universal prompt quality.

## Rollback And Replan

Rollback removes workflow routing to the candidate contract while preserving
the research report and rejected evidence. Replan instead of retrying when the
same contract fingerprint fails twice, a required owner contract changes, the
accepted integration head invalidates the candidate, or implementation would
require runtime enforcement or raw prompt/reasoning retention.
