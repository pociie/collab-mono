# <Knowledge Page Title>

## Knowledge Identity

- Knowledge ID: `<stable-id>`
- Knowledge type: `<concept|system|decision-context|procedure|source-analysis|work-item-research|snapshot>`
- Status: `<draft|current|superseded|archived>`
- Scope: `<project, domain, component, operation, or work-item boundary>`
- Owners: `<document owner or review role>`
- Tags: `<comma-separated retrieval tags>`
- Last reviewed: `<YYYY-MM-DD>`
- Review cadence: `<duration or event-driven>`
- Content revision: `<source commit, document digest, or observed revision>`
- Projection profile ref: `<stable project-purpose profile identity or not-applicable>`

## Summary

State what this page lets a fresh worker understand without the originating
chat.

## Scope And Applicability

Name included contexts, excluded contexts, prerequisites, and version limits.

## Composition Purpose

- Objective: `<why this project-purpose view exists>`
- Intended consumers and use: `<roles or work types and the decision/use supported>`
- Target refs and revisions: `<repository, module, issue, plan, or system identities>`
- Risk class and failure concerns: `<low, moderate, high, or critical plus material failures>`
- Context budget: `<item, claim/excerpt, token/byte, redundancy, and conflict reserve>`
- Work kind and phase: `<research/planning/... plus planning/execution/validation>`
- Required consumer capabilities: `<capability profile refs>`

## Projection Binding

- Record kind: `<knowledge-projection/v1 or legacy combined packet kind>`
- Projection identity and revision policy: `<stable ID, revision rules, and refresh boundary>`
- Authority policy and governing scope: `<policy, owners, and non-overridable claim refs>`
- Source snapshots: `<store/owner-source refs and immutable revisions/digests>`
- Phase view: `<ordered claim refs and role sections>`
- Integrity evidence: `<machine Projection digest when instantiated, or why this is a reusable profile>`

## Knowledge Claims

| Claim ID | Origin                | Epistemic kind                                                   | Project roles         | Source authority                   | Normativity                             | Lifecycle/freshness       | Overrideability                        | Statement         | Confidence                        | Source/input refs |
| -------- | --------------------- | ---------------------------------------------------------------- | --------------------- | ---------------------------------- | --------------------------------------- | ------------------------- | -------------------------------------- | ----------------- | --------------------------------- | ----------------- |
| `<id>`   | `<source or derived>` | `<fact, inference, decision-context, procedure, or observation>` | `<one or more roles>` | `<source class or not-applicable>` | `<normative, advisory, or informative>` | `<status plus freshness>` | `<prohibited, owner-only, or allowed>` | `<bounded claim>` | `<high, medium, low, or unknown>` | `<refs>`          |

Keep source authority class separate from normativity and lifecycle. For each
derived claim, retain every input claim, rule/method, assumptions, limitations,
verification state, and reviewer. Review does not convert it into source fact.

## Sources And Provenance

Identify authoritative local or external sources, observed revisions or dates,
how each source supports the claims, and any source limitations. When context
originates in a request, preserve only the sanitized durable requirement and
cite its work item or accepted decision—not a raw prompt or transcript.

## Reusable Knowledge Inputs

List each `artifacts/knowledge/**` stable ID, content revision/digest, selected
claim IDs, applicability decision, and excluded reusable candidates. Keep
project owner sources distinct from reusable inputs.

## Selection And Transformation

Record retrieval strategy/policy, candidates and dispositions, selected claim
order, bounded excerpts, deduplication or summarization, input/output digests,
tool revision, lossy flags, assumptions, limitations, and measured budget use.

## Verification Record

- Decision: `<accepted|accepted-with-limitations|revise|quarantine>`
- Verified by: `<distinct review role or authorized owner>`
- Method: `<category-specific checks and contradiction review>`
- Residual uncertainty: `<bounded unknowns>`

## Evaluation And Feedback

Record retrieval, grounding, answer/use quality, freshness, budget, safety, and
privacy evaluations appropriate to risk. Name evaluator and revision,
threshold, result, evidence, uncertainty, observed use/rejection, refresh
triggers, and proposed knowledge change-set refs.

## Execution-context Boundary

State which consumers may derive `execution-context/v1`, which Projection
revision/digest they must bind, what may be compressed or omitted, where the
ephemeral delivery record belongs, and what must never be persisted here.

## Relationships

Link parent, child, related, depends-on, supersedes, superseded-by, issue, PR,
plan, module, and contract relationships that aid retrieval.

## Retrieval Cues

List task language, aliases, questions, symbols, paths, tags, and symptoms a
worker may use to discover this page.

## Unknowns And Conflicts

Keep unresolved claims, contradictory sources, missing owners, and confidence
limits visible.

## Invalidation And Refresh

Name refresh triggers, review cadence when applicable, owner, and how a stale
page must be handled.

## Non-Authority Boundary

State what reading or updating this page cannot authorize.

## Change History

Summarize material page revisions without copying session or terminal history.
