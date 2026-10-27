# Mastra Loop Runtime Refactor Roadmap

## Purpose

Introduce Mastra as a replaceable execution mechanism for the existing `/chat`
model-step path without transferring routing, authority, validation, acceptance,
or settlement ownership away from Collab. Preserve the verified Codex CLI path,
the application-owned bounded multi-turn loop, and the final-candidate-only
Markdown publication behavior.

This roadmap is ordering context. It does not activate a phase or prove that a
Mastra Workflow, model provider, Agent, memory store, or Swarm operated.

## Bound Request

- Baseline source revision: `e275132e141090c987e49428dc4086b2f943f068`.
- Request revision: `request:mastra-loop-runtime-refactor:v2`.
- Request content digest:
  `sha256:d7fb3f73cda702b3051faf2555737870b9e57770778abcfb4025f1ff4ea3ef03`.
- Request relation: `change_execution_surface` within the active `/chat` and
  document-draft objective.
- Effective primary mode: `orchestration`.
- Output classification: sanitized, versioned source under `docs/plan/**` and
  the three named application packages; runtime prompts, transcripts,
  credentials, private reasoning, and provider handles are excluded.
- Canonical Loop Architecture revision: the baseline source revision above.
- Working-tree changes under `artifacts/loop-architecture/**` are unaccepted
  candidates and are excluded from this plan's semantics.

## Requested Outcome

1. Actual `/chat` requests continue to use the authorized Codex CLI path while
   each bounded model step is executed through a Mastra Workflow adapter.
2. `conversation` produces framework-neutral framework/team/personal-template
   scope bindings and a private runtime individual-assignment ref without
   importing Mastra or provider SDKs.
3. `agent-runtime` deterministically resolves framework, team, and personal
   template settings, then narrows them for one runtime individual assignment;
   authority, capability, model, tool-effect, retry, and retention cannot widen
   at any child boundary.
4. The explicit application-owned `while` loop remains the convergence owner;
   Mastra success is only mechanism evidence and cannot imply acceptance or
   settlement.
5. `chat-gateway` maps authenticated request, Team settings, personal runtime
   profile, selected Agent claim, and output contract into sanitized runtime
   configuration and publishes only accepted final output.
6. Conversation's unused OpenAI SDK adapter is removed so provider/framework
   execution has one owning module.
7. Existing public package surfaces and existing local CLI behavior remain
   compatible, with an explicit native execution-engine rollback option.

## Non-Scope

- Mastra Agent, AgentNetwork, Memory, provider models, tools, MCP registration,
  server ingress, Studio, storage, exporters, scorers, and durable suspend or
  resume;
- new workspace-writing effects, public Socket events, identity stores, Team
  policy ownership, or Conversation persistence;
- changes to `artifacts/loop-architecture/**`, public package names, root
  workspaces, TypeScript references, CI, deployment, Git refs, commits, pushes,
  or pull requests;
- reuse of individual identity, live handles, credentials, prompt bodies, or
  transcripts as tracked configuration;
- broad cleanup outside the three selected modules and the exact dependency,
  lockfile, environment-example, plan, and runtime-evidence files required by
  this slice.

## Module Ownership

| Module          | Owns in this refactor                                                                 | Must not own                                                     |
| --------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `conversation`  | request chronology and immutable Agent scope binding                                  | Mastra types, provider calls, tool/effect authority              |
| `agent-runtime` | scoped configuration invariants, bounded loop, execution-engine port, Mastra adapter  | transport, tenant authentication, output acceptance              |
| `chat-gateway`  | authenticated scope/settings projection, `/chat` composition, public stream filtering | route semantics, model self-acceptance, Mastra policy semantics  |
| Mastra adapter  | one-step Workflow execution and sanitized RequestContext validation                   | routing, permission, retries, acceptance, memory source of truth |

## Framework Adoption Boundary

- Pin `@mastra/core` to `1.79.0`; do not use `latest` or `*`.
- Keep Mastra imports inside `agent-runtime/adapters/**` and
  `agent-runtime/composition/**`.
- Do not wrap Codex CLI as a custom AI SDK language model. A Mastra step calls
  the existing `AgentRuntimeDriver` collaboration.
- Do not enable Mastra Memory, AgentController, Studio, server ingress,
  automatic fallback, provider-native tools, observability exporters, or model
  scorers in this phase.
- Do not place prompt bodies, replies, transcripts, credentials, or private
  reasoning in Mastra RequestContext or Workflow input/output. The adapter
  carries refs, digests, counts, status, and a process-local delegate result.

## Agent Scope And Configuration Hierarchy

```text
framework policy ceiling
  -> team configuration (same or narrower)
       -> personal template (identity-free, same or narrower)
            -> runtime individual assignment (private, same or narrower)
                 -> request-local execution instance
```

The first three layers are reusable and carry references and bounded settings.
The individual assignment and request instance carry authenticated identity and
live handles privately. Product UI and telemetry may label that runtime layer
`individual`, but source contracts must not persist it as a reusable personal
profile. Every child is a subset of its parent and cannot add capabilities,
models, effects, authority, retention, or turns. Instruction sources are
references only; their bodies remain runtime-private.

## Agent Workflow Architecture

- Implementation architecture:
  `agent-architecture:component-algorithm-research-pipeline` supplies the
  completed read-only evidence fan-out and root fan-in; the active source slice
  uses
  `agent-architecture:engineering:bounded-source-change-generator-validator`
  with the root Agent as `source-implementer` and independent agents as
  `quality-validator` bindings.
- Target runtime pattern: the `/chat` loop uses nested
  `architecture-pattern:workflow-generator-validator`; the model generates one
  candidate and deterministic application code validates it. This is not the
  implementation-workflow architecture.
- Agent Swarm decision: fixed bounded assignments only. No dynamic Swarm is
  selected because there is one source contribution and dynamic membership
  would add no independent material output.
- Execution surface: built-in collaboration agents provide read-only research
  and independent review; one root integration Agent is the only source writer.
- Coordinator/integration owner: the root Agent.
- Contribution owners:
  - Loop Architecture mapper: HEAD-only owner/contract coverage report;
  - Mastra researcher: official API/version/compatibility report;
  - three-module auditor: current call graph and migration seam report;
  - integration Agent: plan, source, dependency, and test changes.
- Independent validators: completed read-only agents are reused after source
  implementation for boundary/privacy review and focused test review.
- Non-authority: delegated reports cannot approve writes, accept the result,
  alter Git refs, or settle the worktree.
- Shared-worktree rule: no parallel source writers; tests and reviews are
  read-only with respect to tracked source. Git index/ref effects remain
  serialized and are not part of this request.
- Aggregation: the integration Agent reconciles findings, records dissent, runs
  validation, and reports residual risk; it does not infer user acceptance.

## Context Capsules And Budgets

| Capsule                 | Owned evidence                                                                         | Excluded context                             | Budget and stop                                           |
| ----------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------- |
| `loop-contract-v1`      | committed Loop Architecture owners, scope hierarchy, while-loop invariants             | working-tree Loop Architecture candidates    | read-only; stop on source-revision mismatch               |
| `mastra-api-v1`         | official Mastra Workflow, RequestContext, package metadata, Node compatibility         | community examples and provider speculation  | official sources only; stop on API/version conflict       |
| `three-module-flow-v1`  | named modules, their public surfaces, tests, and current call graph                    | unrelated packages except direct consumers   | read-only; request context before widening                |
| `source-change-v1`      | accepted plan, selected module paths, package manifests, lockfile, environment example | reusable artifacts and unrelated dirty files | one writer; stop on public-contract removal or new effect |
| `independent-review-v1` | frozen diff, requirements, validation receipts                                         | author intent not evidenced in source        | two read-only reviews; one correction cycle maximum       |

The coordinator retains cross-capsule history. No worker may silently expand a
capsule, and no read-only role may change tracked source.

## Evidence Strategy And Tool Readiness

- Canonical runtime ledger: ignored
  `.collab/memory/mastra-loop-runtime-v2/ledger.md`; tracked readiness and plan
  documents are sanitized projections, not mutable runtime state.
- Required provenance: source revision, request revision, assignment ref,
  observed tool version, command, exit status, output digest or summary,
  finding disposition, and invalidation trigger.
- Compatible toolchain preflight: Node `22.22.0` and npm `10.9.4` are available
  locally. An isolated temporary install of `@mastra/core@1.79.0` with
  `zod@4.4.3` completed, and a Workflow plus validated RequestContext returned
  `status: success` under Node `22.22.0`.
- Baseline package evidence: Conversation typecheck and 236 tests passed; Agent
  Runtime typecheck and 1,903 tests passed; Chat Gateway typecheck and 1,234
  tests passed. The implementation reruns all three under the compatible
  toolchain.
- Codex CLI observation: version `0.164.0` is present. A real model call is
  deferred to the accepted phase because it consumes an external runtime and
  must use the project external-tool context and exact `/chat` target.
- Fallback: `native` is an explicit configured engine, never an automatic
  Mastra failure fallback. A Mastra compile/runtime mismatch stops the phase.

## Correction And Retry Policy

- After a failure, classify product defect, fixture defect, runner limitation,
  baseline debt, or evidence mismatch; fix the owning layer and rerun the
  failed focused row plus directly affected neighbors.
- Escalate to package, cross-module, and root validation only when a shared
  contract, fixture, configuration, harness behavior, or final gate changed.
- Permit one source correction cycle after independent review. Do not retry an
  unchanged failure fingerprint or unresolved external effect; return to full
  readiness review instead.

## Active Phase

| Order | Phase                                                                                                             | Outcome                                                                       |
| ----- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 10    | [Mastra compatibility and deterministic loop integration](phases/10-mastra-compatibility-and-loop-integration.md) | one behavior-preserving `/chat` vertical slice across the three named modules |

There is one executable phase because dependency introduction, scope binding,
loop adaptation, and Gateway wiring form one compatibility boundary. Optional
Memory, durable suspend/resume, Mastra-native model providers, and broader
Gateway cleanup require successor plans.

## Cross-Cutting Invariants

- Six-mode routing precedes workflow or topology selection.
- Route and plan decisions have `authorityEffect: none`.
- Existing application logic owns maximum turns, typed revision, digest and
  fingerprint repetition, no-progress, cancellation, and effect settlement.
- Only a typed `revise` decision with remaining budget may produce another
  model turn.
- Mastra Workflow `success` is not output validation, user acceptance,
  integration, or resource settlement.
- Framework/team/personal-template/runtime-assignment resolution is
  deterministic and fail-closed on invalid ancestry or attempted widening.
- Conversation remains the semantic source for conversation identity;
  Mastra Memory is disabled.
- Codex CLI sandbox, credential mount, executable/argv attestation, and
  public-reasoning suppression remain unchanged.
- Rejected intermediate Markdown candidates never reach the public Socket
  stream.

## Validation And Evidence

- package-scoped tests and typechecks for Conversation, Agent Runtime, and Chat
  Gateway;
- Agent Runtime negative tests for invalid ancestry and widening;
- Mastra adapter tests for RequestContext validation, one invocation per loop
  turn, cancellation, failure, and metadata-only exposure;
- `/chat` tests for exact requestRef,
  framework/team/personal-template/runtime-assignment scope continuity, bounded
  Markdown revision, and accepted-final-only publication;
- root `npm run typecheck`, architecture fitness, and `git diff --check`;
- actual built `/chat` Codex CLI canaries for direct text and Markdown draft;
- independent diff review after focused validation.

## Stop And Replan

Stop rather than widen the phase if implementation requires a second public
ingress, API-key migration, Mastra Memory as conversation source, durable
suspend/resume without a storage owner, a custom Codex LanguageModel shim,
browser-supplied RequestContext trust, new tool effects, public contract
removal, workspace edit authority, or modification of reusable
`artifacts/loop-architecture/**` source.

Stop on an unchanged failure fingerprint, unresolved package compatibility,
existing test behavior that contradicts this contract, a need for parallel
source writers, or inability to prove final-candidate-only publication.

## Completion Criteria

- The exact dependency resolves under the compatible toolchain and the native
  rollback engine remains selectable without silent fallback.
- Framework, team, personal-template, and runtime individual-assignment tests
  prove exact ancestry and narrow-only capabilities, models, effects, turns,
  and retention.
- The existing application `while` remains the sole iteration owner with its
  `1..3` maximum, typed `revise` continuation, repeated digest/fingerprint,
  no-progress, cancellation, and unsettled-effect stops.
- Focused, package, cross-module, root, fitness, diff, independent review, and
  real `/chat` direct/Markdown canary evidence all pass or are explicitly
  attributed and contained without weakening the contract.
- Only accepted final Markdown is published; private prompt, response,
  identity, credential, reasoning, and handle data never enters Mastra state or
  tracked evidence.
- All assignments and external child processes are settled, and the explicit
  `native` rollback path remains viable.

## Plan Generation And Execution Readiness

- Plan status: `ready_with_warnings`
- Document role: roadmap
- Generation evidence refs: three independent read-only reports for Loop
  Architecture, Mastra, and current module flow
- Document-validation refs: Prettier pass; V2 readiness analyzer reports zero
  advisory findings for roadmap and phase
- Readiness analyzer ref:
  `docs/plan/agent-runtime/mastra-loop-runtime/readiness/review-v2.md`
- Review path: full
- Revision cycle: 2
- Prior readiness review ref:
  `docs/plan/agent-runtime/mastra-loop-runtime/readiness/review-v1.md`
- Latest readiness review ref:
  `docs/plan/agent-runtime/mastra-loop-runtime/readiness/review-v2.md`
- Accepted active slice: Phase 10 single `/chat` Mastra compatibility boundary
- Warning owners and containment: root integration Agent owns compatible
  toolchain enforcement, post-V2 dirty-tree fingerprint, runtime assignment and
  scoped claim, committed-order admission, and bounded real canaries
- Blocker or re-review trigger: package incompatibility, scope expansion,
  authority/storage change, or readiness `rescope`/`blocked`
