# Harness Execution Mode Routing Integration Note

## Purpose

This note records how the earlier harness routing implementation is reconciled
with the accepted loop-architecture catalog. It does not authorize a separate
execution roadmap. The active implementation order, stop conditions, evidence
ledger, and completion criteria are owned by
`docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop-plan.md`.

## Canonical Vocabulary

| Mode              | Runtime meaning                                                                      | Default activation posture |
| ----------------- | ------------------------------------------------------------------------------------ | -------------------------- |
| `communication`   | direct explanation or clarification                                                  | shadow only                |
| `investigation`   | evidence-backed read-only inspection                                                 | shadow only                |
| `single_task`     | one bounded outcome                                                                  | shadow only                |
| `loop`            | checkpointed iterative execution                                                     | shadow only                |
| `orchestration`   | bounded multi-assignment coordination with explicit fan-in                           | shadow only                |
| `session_control` | observe, continue, cancel, or recover a session without inherited mutation authority | shadow only                |

Execution mode describes participation shape. It never grants a capability,
workspace access, provider use, source mutation, delegation, integration, or
session-control authority.

## Reconciled Runtime Ownership

- Conversation owns request-purpose and control language only.
- Agent Runtime owns the six provider-neutral modes, capability requests and
  decisions, evidence requirements, transitions, degradation, and effective
  envelope policy.
- Chat Gateway maps trusted request context into the Agent Runtime resolver,
  compares the result with legacy behavior, and records report-only parity.
- Agent Runtime adapters will own approved catalog loading and canonical SQLite
  evidence persistence under `.collab/memory`; neither is activated in this
  integration slice.
- Composition may wire shadow collaborators but may not wire an effective
  execution lane before a later activation issue is accepted.

## Retained Implementation

- gate-policy hard-safety and workspace-authority fail-closed behavior;
- Conversation purpose projection through explicit inbound surfaces;
- Agent Runtime zero-grant profile and transition policy;
- Gateway shadow selection and in-memory mismatch classification with no
  binding, continuation, cancellation, persistence, or cleanup side effect;
- private test-runtime support that cannot run in production;
- legacy CLI rejection when verified OBO authority is unavailable.

## Removed Or Deferred Implementation

- the pre-catalog mode vocabulary and duplicate mode catalog;
- direct `communication` execution and its private activation flag;
- mode-owned provider/model preparation and one-turn provider changes;
- workspace-less effective routing;
- public Socket or CLI `executionMode` input;
- workflow observation UI and positive workspace authority;
- binding seed issuance, reserved continuation transfer, and cancellation-signal wiring;
- canonical evidence-ledger migration and durable Gateway recording;
- tracked `tmp/harness/**` run outputs.

These capabilities require separate bounded activation issues after versioned
shadow parity, migration replay/rebuild/rollback, lifecycle hardening, and
evidence acceptance have passed.

## Runtime Consistency Rules

1. Runtime mode IDs must exactly match
   `artifacts/loop-architecture/package/ai-execution-mode-catalog.json`.
2. Runtime capability IDs must exactly match
   `artifacts/loop-architecture/package/runtime-capability-catalog.json`.
3. Unknown IDs and policy versions fail closed.
4. Runtime settings may narrow budgets and capabilities but never widen them.
5. Legacy behavior remains authoritative; shadow output has no routing effect.
6. Degraded or blocked decisions cannot report full completion.
7. SQLite is canonical and Markdown or JSON views are derived projections.

## Engineering Workflow

This integration applies the plan-first, scoped-task, rigorous-review, and
test-driven feedback practices described in Addy Osmani's
[Agentic Engineering](https://addyosmani.com/blog/agentic-engineering/) and
[LLM coding workflow](https://addyosmani.com/blog/ai-coding-workflow/). Parallel
agents perform bounded read-only audits with explicit output contracts; the
integration owner retains shared-file edits, conflict resolution, validation,
and final merge authority. This follows the tracked orchestration model in
[The future of agentic coding](https://addyosmani.com/blog/future-agentic-coding/)
without allowing an agent assignment or mode label to grant runtime authority.

## Validation

```sh
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
npm --prefix apps/components/core-domain/agent-runtime test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm run typecheck
npm run fitness
```
