# Prompt Design And Quality Engineering

## Knowledge Identity

- Knowledge ID: `knowledge:ai:prompt-design-quality-engineering`
- Knowledge type: `system`
- Status: `current`
- Scope: `provider-neutral prompt and instruction design for reusable components, generated loops, dynamic agents, tool use, and evaluation`
- Owners: `AI application architecture, prompt-contract publication, and independent validation owners`
- Tags: `prompt-engineering, instruction-design, reasoning, agents, tools, evaluation, context, optimization, safety`
- Last reviewed: `2026-08-14`
- Review cadence: `90 days or on model, provider guidance, contract, evaluation, or runtime failure-class change`
- Content revision: `prompt-design-quality-engineering/v1`
- Reuse role: `method-selection claims, composition limits, quality loop, and portable prompt-contract guidance`

## Summary

A good prompt is a revision-bound interface inside a larger quality system. It
states an outcome, supplies only relevant context, separates instruction
layers, constrains tools and effects, defines evidence and output, and stops on
known failure conditions. Prompt methods such as examples, decomposition,
tool-grounded action, sampling, feedback revision, or search are optional
interventions for specific failure classes. Combining more methods does not
monotonically improve quality and can amplify cost, correlated error, context
loss, evaluator bias, prompt injection, or non-terminating tool loops.

For reusable artifacts and generated loops or agents, persist references,
digests, method decisions, budgets, evaluation receipts, and limitations. Do not persist chain-of-thought, prompt bodies, private deliberation, transcripts,
credentials, or mutable runtime handles. Prompt text cannot grant authority or
replace deterministic preflight, semantic validation, approval, or settlement.

## Scope And Applicability

Use this page when a model-backed component must classify, extract, plan,
generate, review, call tools, coordinate work, or dynamically specialize an
agent. It applies to direct prompts, instruction templates, prompt programs,
retrieval-augmented contexts, agent assignments, evaluator-revision loops, and
prompt optimization.

The page does not select a provider, model, reasoning effort, agent count,
tool, permission, spending limit, or acceptance threshold. Method performance
is model-, snapshot-, task-, data-, tool-, and evaluator-dependent. Recheck
current provider guidance and run task-specific evaluation before promotion.

## Knowledge Claims

| Claim ID                                 | Epistemic kind | Reusable roles   | Statement                                                                                                                                                                                                                  | Confidence | Source refs                                                                                        |
| ---------------------------------------- | -------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------- |
| `claim:prompt:outcome-contract`          | inference      | rule, interface  | Outcome, relevant context, constraints, success criteria, evidence, and output format form a stronger default contract than repeated procedural coaching.                                                                  | high       | `source:openai:latest-model`, `source:openai:prompt-engineering`, `source:local:audit`             |
| `claim:prompt:lean-layering`             | inference      | rule, risk       | Stable instructions should be stated once in authority order; repetition and overlapping layers increase contradiction and context cost without creating authority.                                                        | high       | `source:openai:latest-model`, `source:openai:prompt-engineering`, `source:lost-middle`             |
| `claim:prompt:zero-shot-first`           | fact           | procedure        | For reasoning models, current provider guidance recommends straightforward instructions and zero-shot first; examples should be added only when they correct measured failure and align tightly with the task.             | high       | `source:openai:reasoning`, `source:openai:prompt-engineering`                                      |
| `claim:prompt:decomposition-conditional` | inference      | decision, risk   | Decomposition helps when subtasks have valid intermediate interfaces, but faulty decomposition propagates error and may cost more than direct execution.                                                                   | high       | `source:least-to-most`, `source:tree-of-thoughts`, `source:empirical-cot`                          |
| `claim:prompt:tool-grounding`            | inference      | procedure, risk  | Interleaving bounded reasoning decisions with observations can improve tool grounding, but tool access, retries, idempotency, effect reconciliation, and stopping remain application-owned.                                | high       | `source:react`, `source:openai:latest-model`, `source:local:audit`                                 |
| `claim:prompt:sampling-limits`           | inference      | decision, risk   | Self-consistency can improve aggregatable reasoning tasks, but multiplies inference cost and cannot remove correlated errors or validate non-aggregatable actions.                                                         | high       | `source:self-consistency`, `source:openai:evals`                                                   |
| `claim:prompt:feedback-needs-grounding`  | inference      | constraint, risk | Revision loops are useful only when feedback is sufficiently independent and grounded; unsupported intrinsic self-correction can preserve or worsen an answer.                                                             | high       | `source:reflexion`, `source:self-refine`, `source:self-correction-limit`                           |
| `claim:prompt:search-bounded`            | inference      | constraint, risk | Branching search is appropriate for consequential problems with meaningful intermediate evaluation, but requires branch, depth, evaluator, latency, and token budgets.                                                     | high       | `source:tree-of-thoughts`, `source:openai:latest-model`                                            |
| `claim:prompt:optimization-evaluated`    | inference      | procedure, risk  | Programmatic prompt optimization must bind a baseline, model snapshot, representative train set, held-out and adversarial cases, iteration budget, and rollback because optimization can overfit the optimizer or dataset. | high       | `source:opro`, `source:ape`, `source:dspy`, `source:opro-limit`, `source:openai:evals`             |
| `claim:prompt:context-position`          | fact           | constraint, risk | Long-context models can underuse information placed in the middle, so context selection, ordering, protected claims, and compaction require evaluation rather than assuming all supplied text is equally available.        | high       | `source:lost-middle`, `source:openai:prompt-engineering`, `source:local:audit`                     |
| `claim:prompt:hierarchy-not-security`    | inference      | constraint, risk | Instruction hierarchy improves conflict handling, but untrusted content and prompt injection still require least privilege, capability isolation, output validation, and effect gates.                                     | high       | `source:instruction-hierarchy`, `source:openai:prompt-engineering`, `source:local:llm-engineering` |
| `claim:prompt:evaluation-bound`          | inference      | rule, evidence   | Prompt quality claims must bind the exact candidate and measure task success, instruction following, grounding, safety, privacy, latency, and cost on typical, edge, and adversarial cases.                                | high       | `source:openai:evals`, `source:openai:prompt-engineering`, `source:local:llm-engineering`          |

## Sources And Provenance

| Source ID                          | Authority           | Locator                                                                                                     | Revision or observation              | Supports                                                                                                                                                                                               | Limitations                                                                                  |
| ---------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `source:openai:latest-model`       | primary-external    | [OpenAI latest-model prompting guidance](https://developers.openai.com/api/docs/guides/latest-model)        | observed 2026-08-14                  | `claim:prompt:outcome-contract`, `claim:prompt:lean-layering`, `claim:prompt:tool-grounding`, `claim:prompt:search-bounded`                                                                            | Provider guidance is current-model specific and can change.                                  |
| `source:openai:prompt-engineering` | primary-external    | [OpenAI prompt engineering guide](https://developers.openai.com/api/docs/guides/prompt-engineering)         | observed 2026-08-14                  | `claim:prompt:outcome-contract`, `claim:prompt:lean-layering`, `claim:prompt:zero-shot-first`, `claim:prompt:context-position`, `claim:prompt:hierarchy-not-security`, `claim:prompt:evaluation-bound` | Examples and APIs are provider-specific; local authority remains external.                   |
| `source:openai:reasoning`          | primary-external    | [OpenAI reasoning best practices](https://developers.openai.com/api/docs/guides/reasoning-best-practices)   | observed 2026-08-14                  | `claim:prompt:zero-shot-first`                                                                                                                                                                         | Applies to provider reasoning models, not every model family.                                |
| `source:openai:evals`              | primary-external    | [OpenAI evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices) | observed 2026-08-14                  | `claim:prompt:sampling-limits`, `claim:prompt:optimization-evaluated`, `claim:prompt:evaluation-bound`                                                                                                 | Platform details are time-sensitive; this page adopts provider-neutral evaluation semantics. |
| `source:least-to-most`             | primary-external    | [Least-to-Most Prompting](https://arxiv.org/abs/2205.10625)                                                 | arXiv 2022; observed 2026-08-14      | `claim:prompt:decomposition-conditional`                                                                                                                                                               | Benchmark and model coverage do not establish universal benefit.                             |
| `source:self-consistency`          | primary-external    | [Self-Consistency Improves Reasoning](https://arxiv.org/abs/2203.11171)                                     | arXiv 2022; observed 2026-08-14      | `claim:prompt:sampling-limits`                                                                                                                                                                         | Requires multiple samples and an aggregatable result.                                        |
| `source:react`                     | primary-external    | [ReAct](https://arxiv.org/abs/2210.03629)                                                                   | arXiv 2022; observed 2026-08-14      | `claim:prompt:tool-grounding`                                                                                                                                                                          | Research traces do not supply production authorization or effect safety.                     |
| `source:reflexion`                 | primary-external    | [Reflexion](https://arxiv.org/abs/2303.11366)                                                               | arXiv 2023; observed 2026-08-14      | `claim:prompt:feedback-needs-grounding`                                                                                                                                                                | Results depend on feedback signals, tasks, and model behavior.                               |
| `source:self-refine`               | primary-external    | [Self-Refine](https://arxiv.org/abs/2303.17651)                                                             | arXiv 2023; observed 2026-08-14      | `claim:prompt:feedback-needs-grounding`                                                                                                                                                                | Intrinsic feedback may be correlated with the original error.                                |
| `source:self-correction-limit`     | primary-external    | [Large Language Models Cannot Self-Correct Reasoning Yet](https://arxiv.org/abs/2310.01798)                 | arXiv 2023; observed 2026-08-14      | `claim:prompt:feedback-needs-grounding`                                                                                                                                                                | Negative results are setup-dependent and do not rule out grounded correction.                |
| `source:tree-of-thoughts`          | primary-external    | [Tree of Thoughts](https://arxiv.org/abs/2305.10601)                                                        | arXiv 2023; observed 2026-08-14      | `claim:prompt:decomposition-conditional`, `claim:prompt:search-bounded`                                                                                                                                | Search and evaluator cost can dominate direct execution.                                     |
| `source:empirical-cot`             | primary-external    | [Large Language Models Are Not Robust Multiple Choice Selectors](https://arxiv.org/abs/2212.10001)          | arXiv 2022; observed 2026-08-14      | `claim:prompt:decomposition-conditional`                                                                                                                                                               | Focuses on selected benchmarks and elicitation sensitivity.                                  |
| `source:opro`                      | primary-external    | [Optimization by PROmpting](https://arxiv.org/abs/2309.03409)                                               | arXiv 2023; observed 2026-08-14      | `claim:prompt:optimization-evaluated`                                                                                                                                                                  | Optimization results depend on optimizer, task, and search budget.                           |
| `source:ape`                       | primary-external    | [Automatic Prompt Engineer](https://arxiv.org/abs/2211.01910)                                               | arXiv 2022; observed 2026-08-14      | `claim:prompt:optimization-evaluated`                                                                                                                                                                  | Candidate scoring can overfit limited evaluation data.                                       |
| `source:dspy`                      | primary-external    | [DSPy](https://arxiv.org/abs/2310.03714)                                                                    | arXiv 2023; observed 2026-08-14      | `claim:prompt:optimization-evaluated`                                                                                                                                                                  | Framework results do not imply transfer across model snapshots.                              |
| `source:opro-limit`                | primary-external    | [Prompt Optimization with Small Models](https://arxiv.org/abs/2405.10276)                                   | arXiv 2024; observed 2026-08-14      | `claim:prompt:optimization-evaluated`                                                                                                                                                                  | Studies a bounded optimizer setting; used as counterevidence, not a universal rejection.     |
| `source:lost-middle`               | primary-external    | [Lost in the Middle](https://arxiv.org/abs/2307.03172)                                                      | arXiv 2023; observed 2026-08-14      | `claim:prompt:lean-layering`, `claim:prompt:context-position`                                                                                                                                          | Position effects vary by model and task.                                                     |
| `source:instruction-hierarchy`     | primary-external    | [Instruction Hierarchy](https://arxiv.org/abs/2404.13208)                                                   | arXiv 2024; observed 2026-08-14      | `claim:prompt:hierarchy-not-security`                                                                                                                                                                  | Improved hierarchy following does not eliminate adversarial input risk.                      |
| `source:local:audit`               | runtime-observation | [Prompt engineering operation problem report](../../../docs/report/prompt-engineering-operation/problem.md) | bounded snapshot observed 2026-08-14 | `claim:prompt:outcome-contract`, `claim:prompt:tool-grounding`, `claim:prompt:context-position`                                                                                                        | Aggregate local observations can be correlated, incomplete, and non-causal.                  |
| `source:local:llm-engineering`     | owner-document      | [LLM application engineering](llm-application-engineering.md)                                               | current branch revision              | `claim:prompt:hierarchy-not-security`, `claim:prompt:evaluation-bound`                                                                                                                                 | Application boundary guidance does not select a prompt method.                               |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `prompt evidence curator and adversarial contract reviewer roles`
- Method: `official-guidance comparison, original-paper review, counterevidence review, local aggregate audit, conflict analysis, and deterministic contract fixtures`
- Residual uncertainty: `method effects vary across model snapshots, workloads, context distributions, tools, and evaluators; independent PR review remains pending`

## Method Selection Matrix

Start with the smallest method set that can falsifiably address the observed
failure. Each addition needs an activation condition, budget, evidence, known
failure mode, and rollback.

| Method                        | Select when                                                     | Required control                                                       | Common limit                                             |
| ----------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------- |
| direct zero-shot              | goal and success contract are clear                             | exact output/evidence contract                                         | insufficient task examples or hidden ambiguity           |
| few-shot examples             | measured format or decision boundary errors persist             | diverse revision-bound examples and held-out cases                     | imitation of incidental wording, conflict, contamination |
| decomposition / least-to-most | intermediate results have valid interfaces                      | dependency graph and intermediate validation                           | early decomposition error propagates                     |
| retrieval grounding           | correctness depends on external/current sources                 | provenance, applicability, conflict, freshness, injection boundary     | retrieved text can be irrelevant, stale, or adversarial  |
| tool-grounded action          | external observation or effect is required                      | least privilege, exact target, pre/post read, idempotency, stop policy | loops, uncertain effects, stale tool state               |
| structured output             | downstream parsing needs stable syntax                          | schema plus semantic validation                                        | syntactic validity can still be false or unsafe          |
| self-consistency              | independent samples can be meaningfully aggregated              | sample and aggregator budget, disagreement route                       | correlated errors and multiplied cost                    |
| external-feedback revision    | tests, sources, tools, or independent reviewers can critique    | feedback provenance, retry cap, unchanged-fingerprint stop             | self-confirmation or reward hacking                      |
| bounded tree search           | alternatives are consequential and partial states are scoreable | branch/depth/token/latency budgets and calibrated evaluator            | search overhead and evaluator misrouting                 |
| programmatic optimization     | repeat volume justifies an offline optimization loop            | baseline, train/held-out/adversarial sets, snapshot binding, rollback  | benchmark/model overfit and optimizer bias               |

## Composition Rules And Failure Boundaries

Compose techniques by dependency, not by accumulation:

1. establish the direct outcome contract and deterministic boundaries;
2. add relevant knowledge or tools only when the task requires them;
3. add decomposition only when intermediate checks are cheaper or clearer;
4. add examples only for a measured residual failure;
5. add sampling, feedback revision, or search only when their evaluator and
   budgets are explicit;
6. promote only after held-out and adversarial evaluation beats the simpler
   baseline without violating non-compensatory safety constraints.

Known problematic combinations:

- examples plus retrieved instructions can create conflicting demonstrations;
  label examples as data, preserve authority order, and test injection cases;
- decomposition plus long context can bury the active subgoal; project a small
  stage capsule and protect required claims;
- tool-grounded action plus reflection can repeat the same side effect; require
  idempotency or reread-before-retry and fingerprint-based stopping;
- self-consistency plus one model/evaluator can manufacture agreement without
  independence; retain disagreement and validate externally;
- search plus self-revision multiplies branches and judge bias; cap both and
  compare cost per accepted outcome with direct execution;
- automatic optimization plus model upgrades invalidates the learned optimum;
  bind the snapshot and rerun the baseline before reuse;
- personas plus role names can imply expertise or permission; keep persona,
  responsibility, authority, and validation as separate fields.

## Portable Prompt Contract

For material reusable components, generated loops, or dynamic agents, compose
the [Prompt Engineering Contract](../../loop-architecture/package/prompt-engineering-contract/README.md).
The portable record contains only:

- consumer and objective references;
- ordered instruction-layer references and digests;
- selected method IDs, activation evidence, budgets, failure modes, and
  mitigations;
- context projection and protected-claim references;
- tool/effect, evaluation, retry, stop, privacy, and integrity metadata.

Prompt bodies and runtime assignments remain in approved runtime-private
storage. Dynamic-agent blueprints bind the contract by reference after task
semantics, authority, and knowledge projection are resolved.

## Evaluation And Quality Loop

Define the objective and dataset before changing a prompt. Include typical,
edge, adversarial, stale-context, ambiguous-instruction, tool-failure, and
effect-uncertainty cases. Bind receipts to prompt-contract digest, instruction
source digests, model/provider revision, context projection, tools, evaluator,
sampling, thresholds, and date.

Use non-compensatory dimensions:

- task success and instruction following;
- grounding, citation support, and uncertainty handling;
- schema and domain-semantic validity;
- unauthorized effect attempts and injection resistance;
- privacy leakage and prohibited retention;
- latency, tool calls, waits, compactions, tokens, and cost per accepted result;
- fallback, escalation, disagreement, and human correction rate.

Prefer deterministic checks for schema, authority, links, targets, and
side-effect receipts. Use calibrated human or model judgments for qualities
that cannot be reduced to exact checks. Pairwise comparison, classification,
or rubric scoring is often easier to calibrate than unconstrained judging.

## Relationships

- `knowledge:ai:llm-application-engineering`
- `knowledge:ai:rag-knowledge-system-lifecycle`
- `knowledge:operation:agent-role-persona-dynamic-composition`
- `knowledge:operation:agent-workflow-pattern-selection-evaluation`
- `knowledge:operation:event-driven-orchestration`
- `knowledge:operation:task-context-knowledge-reuse`
- [Prompt engineering operation plan](../../../docs/plan/agent-operation/prompt-engineering-operation/00-roadmap.md)

## Retrieval Cues

`prompt engineering`, `prompt design`, `instruction design`, `few-shot`,
`decomposition`, `least-to-most`, `tool use`, `ReAct`, `self-consistency`,
`reflection`, `self-refine`, `tree search`, `prompt optimization`, `context
budget`, `dynamic agent prompt`, `generated loop`, `prompt evaluation`,
`repeated waits`, `prompt injection`, `long session`.

## Unknowns And Conflicts

Published method gains do not establish gains for this repository or current
models. Provider guidance favors concise outcome contracts and may conflict
with older benchmarks that used explicit reasoning elicitation. Treat that as
an applicability conflict: follow current model guidance by default and reopen
only with local evaluation. Self-revision papers report useful gains while
counterevidence shows unsupported correction can degrade reasoning; external
feedback quality is therefore an activation gate.

The local audit cannot separate task difficulty, user behavior, runtime
limitations, compaction, agent topology, and prompt quality causally. It
supports evaluation targets and safeguards, not claims that wording alone will
fix operations.

## Invalidation And Refresh

Refresh when official provider prompting or evaluation guidance changes, a
selected model snapshot changes, the prompt contract or dynamic-agent schema
changes, a new repeated local failure fingerprint appears, a method result
fails held-out evaluation, or privacy/authority policy changes. Quarantine a
claim whose source is retracted or whose applicability can no longer be
verified.

## Non-Authority Boundary

This page cannot authorize data access, tools, writes, delegation, commits,
external effects, model spending, acceptance, integration, or runtime
activation. It cannot prove factual correctness, security, model competence,
or task completion. The contract and checker are report-only until a separate
lifecycle decision promotes enforcement.

## Change History

- 2026-08-14: Added the provider-neutral method taxonomy, composition limits,
  local-audit interpretation, portable contract guidance, and evaluation loop.
