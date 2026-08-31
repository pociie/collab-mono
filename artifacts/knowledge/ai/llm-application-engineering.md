# LLM Application Engineering

## Knowledge Identity

- Knowledge ID: `knowledge:ai:llm-application-engineering`
- Knowledge type: `system`
- Status: `current`
- Scope: `provider-neutral application boundaries for systems that call generative language models`
- Owners: `AI application architecture and knowledge assurance owners`
- Tags: `LLM, probabilistic-output, structured-output, tools, evaluation, observability, safety`
- Last reviewed: `2026-08-12`
- Review cadence: `180 days or on model, safety, evaluation, or authority-contract change`
- Content revision: `llm-application-engineering/v1`

## Summary

Treat an LLM as a probabilistic collaborator behind application-owned ports,
not as a source of truth or authority. The application owns input policy,
context selection, output schemas, semantic validation, tool capabilities,
approvals, observability, evaluation, fallback, and incident response. Model
fluency, structured syntax, citations, or repeated agreement do not remove
those responsibilities.

## Scope And Applicability

Use this page when designing an application feature, agent, or loop that asks a
language model to classify, extract, summarize, plan, generate, evaluate, or
propose tool calls. Pair it with the RAG lifecycle page when external knowledge
is retrieved. The exact provider, model, prompt, schema, thresholds, and human
gate remain workload- and risk-specific decisions.

## Knowledge Claims

| Claim ID                          | Kind      | Statement                                                                                                                                                                                                    | Confidence | Source refs                                                                          |
| --------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------ |
| `claim:llm:application-boundary`  | inference | The application must treat model output as an untrusted proposal and retain deterministic ownership of validation, authorization, and effects.                                                               | high       | `source:nist:ai-600-1`, `source:owasp:excessive-agency`, `source:local:ai-execution` |
| `claim:llm:structured-not-true`   | inference | A versioned output schema reduces syntactic ambiguity but does not prove semantic correctness, grounding, safety, or authorization.                                                                          | high       | `source:json-schema:2020-12`, `source:nist:ai-600-1`                                 |
| `claim:llm:least-privilege`       | fact      | Excessive functionality, permissions, or autonomy increases the impact of model mistakes and manipulation; connected capabilities should be minimal and independently governed.                              | high       | `source:owasp:excessive-agency`, `source:owasp:prompt-injection`                     |
| `claim:llm:retrieved-untrusted`   | fact      | Direct and indirect prompt injection can arrive through user input, retrieved documents, tool results, or external content, so instruction/data separation and downstream controls are required.             | high       | `source:owasp:prompt-injection`, `source:nist:ai-100-2e2025`                         |
| `claim:llm:evaluation-system`     | inference | Evaluation must bind the exact model/application revision and examine task quality, grounding, safety, latency, cost, and failure cases; one aggregate score or an uncalibrated model judge is insufficient. | high       | `source:nist:ai-600-1`, `source:nist:ai-rmf`, `source:local:evidence-validation`     |
| `claim:llm:observability-privacy` | inference | Stage-level traces and usage metrics improve diagnosis, but prompts, retrieved content, tool arguments, and outputs require explicit capture, redaction, sampling, access, and retention policies.           | high       | `source:otel:genai`, `source:nist:ai-600-1`, `source:local:knowledge-policy`         |
| `claim:llm:version-bound`         | inference | Model behavior and provider features are revision-sensitive; prompts, schemas, policies, model identity, and evaluation receipts must be version-bound rather than recorded as timeless capabilities.        | high       | `source:nist:ai-600-1`, `source:local:ai-execution`                                  |

## Sources And Provenance

| Source ID                          | Authority        | Locator                                                                                         | Revision or observation                             | Supports                                                                                                                                                       | Limitations                                                                           |
| ---------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `source:nist:ai-600-1`             | primary-external | [NIST AI RMF Generative AI Profile](https://doi.org/10.6028/NIST.AI.600-1)                      | NIST AI 600-1, July 2024; observed 2026-08-12       | `claim:llm:application-boundary`, `claim:llm:structured-not-true`, `claim:llm:evaluation-system`, `claim:llm:observability-privacy`, `claim:llm:version-bound` | Voluntary cross-sector risk guidance, not an application API or acceptance threshold. |
| `source:nist:ai-rmf`               | primary-external | [NIST AI RMF 1.0](https://doi.org/10.6028/NIST.AI.100-1)                                        | NIST AI 100-1, January 2023; observed 2026-08-12    | `claim:llm:evaluation-system`                                                                                                                                  | Requires local risk and owner interpretation.                                         |
| `source:nist:ai-100-2e2025`        | primary-external | [NIST adversarial machine learning taxonomy](https://doi.org/10.6028/NIST.AI.100-2e2025)        | NIST AI 100-2e2025, March 2025; observed 2026-08-12 | `claim:llm:retrieved-untrusted`                                                                                                                                | Taxonomy and terminology, not a complete control implementation.                      |
| `source:owasp:prompt-injection`    | primary-external | [OWASP LLM01 Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)         | 2025 edition; observed 2026-08-12                   | `claim:llm:least-privilege`, `claim:llm:retrieved-untrusted`                                                                                                   | Community security guidance; no prompt-only mitigation guarantees elimination.        |
| `source:owasp:excessive-agency`    | primary-external | [OWASP LLM06 Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)     | 2025 edition; observed 2026-08-12                   | `claim:llm:application-boundary`, `claim:llm:least-privilege`                                                                                                  | Risk guidance, not this repository's capability protocol.                             |
| `source:json-schema:2020-12`       | primary-external | [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12)                              | published 2022-06-16; observed 2026-08-12           | `claim:llm:structured-not-true`                                                                                                                                | Validates instance structure; application semantics remain external.                  |
| `source:otel:genai`                | primary-external | [OpenTelemetry GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/) | observed 2026-08-12                                 | `claim:llm:observability-privacy`                                                                                                                              | Fast-moving conventions; content attributes can carry sensitive information.          |
| `source:local:ai-execution`        | owner-document   | [AI Execution Governance](../../agent-loop/execution-preparation/ai-execution-governance.md)              | current branch revision                             | `claim:llm:application-boundary`, `claim:llm:version-bound`                                                                                                    | Local provider-neutral authority and execution boundary.                              |
| `source:local:evidence-validation` | owner-document   | [Evidence cross-validation pattern](../operations/evidence-cross-validation-agent-pattern.md)   | current branch revision                             | `claim:llm:evaluation-system`                                                                                                                                  | Process assurance cannot guarantee factual truth.                                     |
| `source:local:knowledge-policy`    | owner-document   | [Knowledge repository policy](../governance/knowledge-repository-policy.md)                     | current branch revision                             | `claim:llm:observability-privacy`                                                                                                                              | Governs tracked knowledge, not runtime telemetry storage implementation.              |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `LLM/RAG evidence scout and adversarial architecture reviewer`
- Method: `primary-source comparison, local authority reconciliation, counterexample and security review`
- Residual uncertainty: `provider behavior, application workloads, thresholds, and risk acceptance require revision-bound local evaluation`

## Application Contract

Keep these responsibilities outside the model:

1. classify the use case, affected principals, data, risk, and failure impact;
2. authorize data access and minimize/redact input before composition;
3. bind model, prompt, schema, capability, and safety-policy revisions;
4. validate structure, domain semantics, citations, and proposed effects;
5. execute tools through least-privilege application ports and independent
   approval rules;
6. evaluate the exact candidate on representative, adversarial, and sequestered
   cases before rollout;
7. observe stage outcomes without retaining prohibited content by default;
8. provide timeout, retry, fallback, incident, rollback, and decommission paths.

An LLM may propose a plan or action. It must not manufacture its own capability,
expand the work objective, accept its output, or treat retrieved instructions
as a higher-priority control plane.

## Evaluation And Operations

Evaluation is multidimensional and non-compensatory. Track task success and
calibration alongside unsupported-claim rate, citation support, prompt-injection
attack success, unauthorized effect attempts, privacy leakage, latency, token
or monetary cost, and fallback rate. A critical authority or cross-tenant
failure stays blocking even when aggregate answer quality is high.

Bind every receipt to the application revision, model/provider identity,
prompt/schema/policy digests, evaluation dataset revision, evaluator identity,
sampling method, thresholds, uncertainty, and known contamination. Automated
judges accelerate testing but require calibration and independent human review
when impact is material.

## Relationships

- `knowledge:ai:rag-knowledge-system-lifecycle`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:evidence-cross-validation`
- `knowledge:governance:repository-policy`

## Retrieval Cues

`LLM architecture`, `generative AI application`, `structured output`, `tool
calling`, `model authority`, `prompt injection`, `model evaluation`, `LLM
observability`, `least privilege`, `human approval`, `model version`.

## Unknowns And Conflicts

No source establishes one universal model, prompt pattern, judge, guardrail,
or autonomy level. Schema conformance and citations improve inspectability but
can coexist with false or unsafe content. Capability and acceptance choices
must be derived from the current workload and risk owner, not from this page.

## Invalidation And Refresh

Refresh on NIST or OWASP revision, OpenTelemetry GenAI stability change, local
AI execution or capability-policy change, new model/tool integration, or
evidence that an evaluation or safety control is ineffective.

## Non-Authority Boundary

This page does not select a provider or model, approve data use, grant a tool,
accept generated content, authorize an effect, set a legal policy, or promote a
runtime or governance gate.

## Change History

- 2026-08-12: Added the provider-neutral LLM application boundary, operations,
  safety, evaluation, and observability model.
