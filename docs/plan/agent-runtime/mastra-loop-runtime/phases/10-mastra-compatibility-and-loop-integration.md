# Phase 10 — Mastra Compatibility And Deterministic Loop Integration

## Phase Identity

- Phase ref: `phase:mastra-loop-runtime:10`.
- Request revision: `request:mastra-loop-runtime-refactor:v2`.
- Required mode: `orchestration`.
- Native semantic owners: Conversation request routing, Agent Runtime scoped
  configuration and bounded model loop, Chat Gateway prompt-run composition.
- Mechanism: Mastra `@mastra/core` Workflow adapter.
- Source writer and aggregation owner: root integration Agent.

## Outcome

An authenticated `/chat` model response is executed through a Mastra
metadata-only Workflow step while the existing Agent Runtime `while` loop,
Codex CLI driver, deterministic validator, and Gateway publication policy
retain their current semantic authority. Framework, team, and individual
configuration are represented as framework, team, identity-free personal
template, and private runtime individual assignment layers and resolved by
deterministic code.

## Active Slice

- Outcome: one authenticated `/chat` request uses a Mastra metadata-only
  Workflow for each model step while the existing Codex CLI, bounded loop,
  validation, and final-only stream behavior remain authoritative.
- Boundary owner: root integration Agent.
- Owned scope: the selected Conversation, Agent Runtime, and Chat Gateway
  packages; their tests and responsibility docs; exact package/lock and
  environment-example entries; this plan and ignored runtime evidence.
- Non-scope: Mastra Memory, Agent/provider model, tools, server, Studio,
  storage, exporter, public-event change, new effect, reusable Loop Artifact
  edit, root workspace change, broad cleanup, Git delivery, and identity
  persistence.
- Dependencies: accepted V2 readiness, compatible Node/npm, exact Mastra API
  smoke, stable current public surfaces, conflict-free root-only source claim,
  and read-only peers.
- Compatibility: additive public data only; preserve `local_cli`, Socket event
  names, Codex sandbox/credential boundaries, and existing callers.
- Artifact classes: pure domain values/resolver, application port/use case,
  outbound Mastra adapter, composition selector, additive Conversation binding,
  Gateway projection, tests, docs, manifest/lock, and environment example.
- Delivery boundary: the current worktree only; no commit, push, pull request,
  or cross-worktree transfer.
- Rollback: select `native` explicitly and revert the isolated Mastra adapter,
  dependency, and additive binding/wiring changes. Never fall back at runtime.

## Contributions And Dependencies

| Contribution                | Owner                    | Depends on                                  | Output                           | Validator                     |
| --------------------------- | ------------------------ | ------------------------------------------- | -------------------------------- | ----------------------------- |
| Loop contract map           | Loop Architecture mapper | HEAD-only canonical source                  | activated-owner/invariant report | integration Agent             |
| Mastra capability map       | framework researcher     | official docs and npm metadata              | pinned API and risk report       | integration Agent             |
| current flow map            | module auditor           | three named modules                         | call graph and seams             | integration Agent             |
| scoped configuration        | integration Agent        | accepted reports                            | pure domain resolver and tests   | independent boundary reviewer |
| Mastra execution adapter    | integration Agent        | scoped configuration and existing loop port | Workflow adapter and tests       | independent runtime reviewer  |
| Gateway/Conversation wiring | integration Agent        | public contracts and adapter                | working `/chat` vertical slice   | package tests and real canary |

No contributor other than the integration Agent owns tracked source writes.

## Scope Configuration Boundary

```text
framework policy
  -> team configuration
       -> personal template (identity-free)
            -> runtime individual assignment (private)
```

Reusable configuration ends at the personal template. The runtime assignment
expresses the user's requested `individual` Agent but stores only opaque refs
outside tracked configuration. Each layer validates exact parentage, safe refs,
allowlist subsets, non-increasing maximum turns, non-expanding effects, and
non-increasing retention. Any widening fails closed before model execution.

## Work

1. Remove the unused Conversation OpenAI adapter and its package dependency,
   proving no import consumers remain.
2. Add a framework-neutral Agent scope binding to Conversation. It names
   framework, team, personal-template, and runtime-assignment refs and has no
   authority effect or reusable identity payload.
3. Add Agent Runtime scoped configuration values and a deterministic resolver:
   exact ancestry, safe refs, subset allowlists, non-increasing turn budget,
   non-expanding effects, and non-increasing retention through the private
   runtime individual assignment.
4. Add a model-step execution-engine port. Preserve the existing direct engine
   as explicit rollback and make the application `while` loop the only retry
   owner.
5. Add an Agent Runtime Mastra adapter that executes exactly one delegated
   model step in a schema-validated Workflow. Put only sanitized refs/digests,
   step count, and status in Mastra data structures.
6. Configure Agent Runtime composition to select `mastra` or `native`
   explicitly, defaulting the `/chat` runtime to Mastra after tests pass and
   never falling back silently.
7. Project authenticated scope and effective configuration from Gateway into
   the loop input without importing Mastra in Gateway.
8. Preserve buffering and deterministic validation of Markdown draft
   candidates. Publish only the final accepted candidate.
9. Update module responsibility documentation and the example environment for
   the explicit loop-engine selector.

## Entry Gate And Preflight

- Baseline: Conversation typecheck and 236 tests, Agent Runtime typecheck and
  1,903 tests, and Chat Gateway typecheck and 1,234 tests passed before source
  implementation. The default shell mismatch is attributed to the environment,
  not accepted as the execution toolchain.
- Tool readiness: execute npm, TypeScript, Vitest, and package installation with
  Node `22.22.0`/npm `10.9.4`. The isolated `@mastra/core@1.79.0` and
  `zod@4.4.3` Workflow/RequestContext smoke passed.
- Runtime readiness: Codex CLI `0.164.0` is observable. A real call requires a
  request-local external-tool context and is run only after focused/package
  validation; unknown outcome is reread before retry.
- Resources: root Agent exclusively owns all tracked writes and package-lock
  mutation. Research/review agents are read-only. Git index/refs, ports, and
  external publication are outside the phase.
- Entry decision: source work begins only after V2 readiness is `ready` or
  `ready_with_warnings` and the ignored runtime ledger records the root
  assignment acknowledgement.

## Context Capsules And Execution Topology

| Assignment           | Capsule                           | Access          | Output                               | Stop condition                          |
| -------------------- | --------------------------------- | --------------- | ------------------------------------ | --------------------------------------- |
| `research-loop`      | committed Loop owner map          | read-only       | invariant report                     | source revision mismatch                |
| `research-mastra`    | official Mastra/version evidence  | read-only       | API/risk report                      | official API conflict                   |
| `research-flow`      | three-module call graph           | read-only       | seam report                          | needed scope crosses boundary           |
| `source-root`        | accepted plan plus selected paths | exclusive write | frozen source candidate and receipts | public removal, new effect, or widening |
| `validator-boundary` | frozen diff plus module rules     | read-only       | boundary/privacy verdict             | candidate changes during review         |
| `validator-runtime`  | frozen diff plus focused results  | read-only       | loop/Mastra/test verdict             | stale validation or unknown effect      |

- Implementation architecture: completed read-only expert contributions fan in
  to root; active source change uses
  `agent-architecture:engineering:bounded-source-change-generator-validator`.
- Target runtime architecture: nested `generator_validator` inside the explicit
  application loop. Mastra itself is not a coordinator or validator.
- Swarm: no dynamic Agent Swarm; fixed assignments are sufficient and bounded.
- Fan-in: root preserves every finding and dissent by source, resolves only
  source-supported conflicts, and hands one frozen candidate to both validators.
- Acknowledgement: each validator must acknowledge its exact frozen diff and
  criteria before review. Worker completion is not acceptance or settlement.
- Context budget: no new research dispatch; one root implementation pass, two
  concurrent read-only reviews, one correction cycle, and no retry of an
  unchanged fingerprint.

## Evidence Strategy

- Canonical mutable ledger:
  `.collab/memory/mastra-loop-runtime-v2/ledger.md` (ignored, runtime-private).
- Tracked views: V1/V2 readiness reviews and final sanitized delivery summary.
- Every validation entry binds command, compatible runtime version, exit code,
  changed-tree digest or source fingerprint, scope, and invalidation trigger.
- Raw prompts, replies, identities, credentials, private reasoning, runtime
  handles, and provider command state are excluded from both tracked documents
  and Mastra state.
- External CLI evidence records only version, request/canary ref, normalized
  outcome, timing/count metadata, and settlement; it does not retain content.

## Compatibility

- Preserve all existing `@collab/feature-conversation/inbound`,
  `@collab/feature-conversation/read-model`, and
  `@collab/feature-agent-runtime/inbound` consumer behavior.
- New contract fields are additive or have deterministic unbound defaults for
  existing callers.
- Preserve `local_cli`, OpenAI Agents, and Strands execution surface values;
  Mastra is not a new model surface in this phase.
- Preserve Codex CLI configuration, credential, sandbox, tool, and network
  admission.
- Preserve Gateway Socket event names and public payloads.

## Privacy And Effect Boundary

- Mastra RequestContext contains opaque scope/config/request refs and digests,
  not raw identities where a scoped ref suffices.
- Workflow input/output contains step metadata only. Prompt, history, reply,
  private reasoning, credential, filesystem roots, and provider handles stay in
  the existing process-local delegate.
- No Mastra storage, tracing exporter, Memory, tool, or provider model is
  configured.
- All model effects remain `reply_only`; workspace changes require their
  existing separate path and approval.

## Validation

```sh
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm run typecheck
npm run fitness
git diff --check
```

Run the existing developer-ready Gateway smoke and built `/chat` Codex CLI
canaries after package checks. Compare direct response and Markdown draft
against the existing assertions: one final reply, no error, one CLI invocation
per loop turn, no reasoning projection, exact requestRef, bounded revision, and
no intermediate candidate publication.

### Validation Ladder

| Level       | Proof                                                                                                                 | Escalation trigger                         |
| ----------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| focused     | scope resolver, Mastra one-step adapter, engine selector, Conversation binding, Gateway propagation/publication tests | changed shared port or fixture             |
| package     | typecheck and full tests for each of the three packages                                                               | cross-package contract or manifest change  |
| integration | Chat Gateway build, developer-ready smoke, native and Mastra engine paths                                             | runtime composition or CLI boundary change |
| final       | root typecheck, fitness, diff check, two independent reviews, real direct and Markdown `/chat` canaries               | any final correction or unknown effect     |

After a failed row, classify the cause, repair the owning layer, and rerun that
row and directly affected neighbors. Rerun the full final level after any shared
contract, package manifest, lockfile, configuration, harness, or integration
correction. One independent-review correction is allowed; unchanged rejection,
unknown external outcome, or a second material correction returns to replan.

## Material-Change Signals

- public surface removal or package-boundary change;
- Mastra version/API or Node compatibility mismatch;
- adding storage, Memory, provider Agent, tool, server, Studio, or exporter;
- moving retry/validation/acceptance semantics into Mastra;
- changing the Codex CLI invocation or credential boundary;
- need for parallel tracked-source writers;
- test evidence that current behavior differs from the characterization.

Any signal returns to plan generation and full readiness review before further
material changes.

## Stop Conditions

Stop on attempted configuration widening, raw sensitive data entering Mastra
state, inability to keep the explicit bounded `while`, an unowned durable
state requirement, unknown model effect, repeated fingerprint, no progress,
unsettled provider child, or failure to preserve the real Codex CLI canary.

## Completion Evidence

- exact dependency version and lockfile resolution;
- source diff confined to the selected docs and three modules plus necessary
  root lock/example-environment changes;
- scoped resolver positive and negative tests;
- Mastra adapter metadata/privacy and execution-count tests;
- package and root validation receipts;
- independent review disposition and reconciled findings;
- actual `/chat` canary result with raw prompt/reply/auth data omitted.

## Completion Criteria

The phase completes only when the diff stays inside the active-slice boundary;
scope-resolution widening cases fail closed; the application-owned
`execute-bounded-model-loop-use-case.ts` `while` remains the sole continuation
owner; `bounded-model-step-loop.ts` still enforces maximum `1..3`, typed
`revise`, repeated digest/fingerprint, no-progress, cancellation, and unsettled
effect stops; every validation-ladder level passes; both independent reviews
are reconciled; direct and Markdown `/chat` canaries receive real Codex output
without intermediate publication; child processes and assignments settle; and
the explicit `native` rollback path remains executable.

## Readiness Binding

- Readiness review:
  `docs/plan/agent-runtime/mastra-loop-runtime/readiness/review-v2.md`
- Phase state remains outside this document.
- The phase is not executable while that review is missing, `rescope`, or
  `blocked`.
