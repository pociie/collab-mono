# Worktree Multi-Session Request Coordination

## Knowledge Identity

- Knowledge ID: `knowledge:operation:worktree-multi-session-request-coordination`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `request ingress, UI projection, prompt delivery, conflict handling and objective adjustment when several user sessions can observe one engineering worktree`
- Owners: `agent-operation, runtime-session, worktree-lifecycle and loop-architecture owners`
- Tags: `worktree, multi-session, prompt-ingress, ownership, conflict, replan, objective-change, private-overlay, git-object-type, generation-baton, external-tool, event-recipient, UI, orchestration`
- Last reviewed: `2026-09-05`
- Review cadence: `90 days or on Orca, Codex, runtime-session, worktree, objective-change or prompt-contract behavior change`
- Content revision: `worktree-multi-session-request-coordination/v11`

## Summary

Parallel chats are safe only when the system distinguishes conversation,
terminal, session, assignment, writer claim, worktree, Git contribution and
workflow objective. The user interface should project these axes into one
canonical work view, while request ingress binds each new instruction to the
current objective/plan and active session set before any prompt is dispatched.

The selected model is an intent control plane above a transactional worktree
data plane. Requests enter as origin- and sequence-bound intent
advertisements. The coordinator retains received intent separately from the
selected plan and outbound assignments, propagates only the selected revision,
and explicitly replaces or withdraws stale assignments.

Multiple sessions may write one physical worktree only through atomically
acquired scoped claims. Conflict detection compares read/write sets, path
ancestry, semantic domains, mutable resources, generated-output groups, Tool
effect classes, and objective/plan dependencies. Git index/ref, integration,
workspace-global, and other shared-resource effects remain serialized. A
private candidate delta, enforced write broker, or isolated child remains
available when direct scoped mutation is unsuitable. One integration owner
composes accepted contributions and reconciles intended and observed state
until convergence.

A private-overlay preparer is not a writer of the physical checkout. It
may materialize only inside assignment-private scratch or an isolated private
Git index/object view, bound to an exact base and declared evidence. After the
current live writer settles, the overlay is re-observed and may become a no-op,
fast-forward revision, deterministic three-way rebase revision, stale record,
or conflict. Applying an eligible overlay still requires a newly acquired live
write generation and a new immutable review subject.

Git object-ID shape is not repository object semantics. A full 40- or 64-hex
identifier may be structurally valid while missing from the selected repository
or naming the wrong direct object type. Shared base/target commits, trees, paths,
and governing contracts require exact repository type and tree-membership
checks. A private desired post-image is different: it may remain outside the
shared object database, so its blob derivation and provenance stay private-
adapter evidence and cannot be inferred from its identifier shape.

External-tool use is a composition boundary, not a new ownership source.
Common contracts define capability, event, recipient, effect and authority
semantics; a provider adapter maps them; a version-matched owner guide owns the
exact procedure; a local execution envelope carries mutable attempt state; and
the effect owner produces a normalized receipt. A group/worktree notification
is ambient observation only. Only an exact session/assignment/attempt binding,
and for lifecycle delivery an exact run consumer/run binding, can make an event
actionable for one recipient.

## Scope And Applicability

Use this page when a user opens multiple Orca/Codex sessions in one worktree,
adds work to an active agent loop, asks why parallel terminals lost context, or
designs a UI/prompt router for those cases. It is also relevant when a clean
path split may still collide at a schema, plan, generated resource or final
objective.

This page is operational knowledge. The linked loop contracts, canonical
runtime ledger, accepted plan, current Git state and explicit human decision
remain authoritative.

## Knowledge Claims

| Claim ID                                       | Kind           | Statement                                                                                                                                                                                                                | Confidence  | Source refs                                                                                                                     |
| ---------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `claim:wrc:terminal-not-owner`                 | owner-decision | Terminal and chat counts are projections; a canonical session/assignment claim identifies the writer.                                                                                                                    | high        | `source:local:runtime-session`, `source:local:shared-worktree`, `source:local:baseline-2026-08-14`                              |
| `claim:wrc:intent-control-plane`               | owner-decision | Requests are versioned intent advertisements; received, selected, dispatched and observed states remain separate, and only the selected revision is propagated.                                                          | high        | `source:network:control-plane`, `source:local:request-contract`                                                                 |
| `claim:wrc:scoped-writer-admission`            | owner-decision | Multiple sessions may write one physical worktree only through conflict-free atomic claims; private candidates and brokers remain fallback surfaces, and one owner integrates accepted scopes.                           | high        | `source:network:control-plane`, `source:local:shared-worktree`                                                                  |
| `claim:wrc:conflict-dimensions`                | inference      | Safe admission compares read/write path ancestry, semantic dependencies, mutable resources, generated outputs, contracts and objectives; disjoint output paths alone are insufficient.                                   | high        | `source:network:control-plane`, `source:local:shared-worktree`, `source:local:active-impact`                                    |
| `claim:wrc:objective-before-dispatch`          | owner-decision | A request entering a dedicated-loop worktree must be classified against the current objective revision before source-writing dispatch.                                                                                   | high        | `source:local:active-impact`, `source:local:objective-change`, `source:local:request-contract`                                  |
| `claim:wrc:prompt-envelope`                    | owner-decision | Prompt transport binds an instruction digest and refs to objective, plan, target and assignment; delivery and acknowledgement are different receipts, and tracked artifacts exclude prompt bodies and private reasoning. | high        | `source:local:prompt-contract`, `source:local:objective-change`                                                                 |
| `claim:wrc:parallel-shape`                     | fact/inference | Parallel agents fit independent, context-heavy or read-heavy work; same-checkout writers require stronger controls than the worktree/branch/VM isolation used by commercial products.                                    | high        | `source:openai:subagents`, `source:openai:multi-agent`, `source:commercial:parallel-workspaces`                                 |
| `claim:wrc:propagation-freshness`              | inference      | Intent propagation binds originator, monotonic sequence, revision replacement/withdrawal and visited coordinator path; latest timestamp does not establish selection or freshness.                                       | high        | `source:network:control-plane`                                                                                                  |
| `claim:wrc:equivalent-rebase`                  | owner-decision | Automatic rebase/retry is limited to a recomputation whose intended delta and acceptance result are unchanged; other stale candidates require replan.                                                                    | high        | `source:network:control-plane`                                                                                                  |
| `claim:wrc:global-command-owner`               | owner-decision | Git index/ref operations, dependency graph mutation, generation, migration and root formatting stay with one integration owner even when edit paths are disjoint.                                                        | high        | `source:local:shared-worktree`, `source:commercial:parallel-workspaces`                                                         |
| `claim:wrc:event-fan-in`                       | inference      | A coordinator with bounded read-only fan-out and one event-driven fan-in is more observable than ad hoc terminal prompting, provided the coordinator does not become source authority.                                   | high        | `source:local:event-supervision`, `source:openai:subagents`                                                                     |
| `claim:wrc:ui-canonical-card`                  | inference      | A useful UI leads with objective revision, writer/claims, conflict decision, next authority, freshness and causal events; terminal panes are drill-down evidence.                                                        | medium-high | `source:local:baseline-2026-08-14`, `source:local:request-contract`, `source:openai:subagents`                                  |
| `claim:wrc:convergence-completion`             | owner-decision | Completion requires selected intent, dispatched assignments, promoted repository state and operational evidence to converge after obsolete assignments are withdrawn.                                                    | high        | `source:network:control-plane`, `source:local:event-supervision`                                                                |
| `claim:wrc:typed-graph-projections`            | owner-decision | Dependency, conflict, propagation, causal, capability and provenance edges remain separate revision-bound projections; graph algorithms cannot change their authority semantics.                                         | high        | `source:graph:coordination`, `source:local:request-contract`                                                                    |
| `claim:wrc:conflict-component-wave`            | owner-decision | Connected conflict components bound replan scope, while deterministic coloring may propose capacity-bounded conflict-free candidate waves that still require ordinary admission.                                         | high        | `source:graph:coordination`, `source:local:request-contract`                                                                    |
| `claim:wrc:scoped-write-baton`                 | owner-decision | One physical checkout may hold several disjoint scope-local batons; every write binds a monotonic generation, assignment revision, scope and baseline, while stale or colliding generations fail before mutation.        | high        | `source:local:shared-worktree`, `source:local:generation-baton-v1`, `source:local:writer-incident-2026-08-17`                   |
| `claim:wrc:immutable-review-subject`           | owner-decision | Scope release freezes commit/tree/scope/generation and validation evidence; review requires no active writer for that subject scope plus closed validator eligibility and binds only that exact subject.                 | high        | `source:local:shared-worktree`, `source:local:generation-baton-v1`, `source:local:writer-incident-2026-08-17`                   |
| `claim:wrc:event-driven-baton-wake`            | owner-decision | A blocked writer wakes only on a named generation, predecessor, owner, capacity, parent-settlement or target-revalidation event, then reruns admission; wake is not authority.                                           | high        | `source:local:event-supervision`, `source:local:generation-baton-v1`, `source:local:writer-incident-2026-08-17`                 |
| `claim:wrc:overlay-not-live-writer`            | owner-decision | A private-overlay preparer may mutate only assignment-private materialization; it is not an additional physical-checkout writer and cannot fall back to a shared-checkout write.                                         | high        | `source:local:shared-worktree`, `source:local:private-overlay-plan`                                                             |
| `claim:wrc:overlay-exact-binding`              | owner-decision | Overlay evidence binds exact base commit/tree, path/blob state, read/write sets, semantic domains, governing contracts and an opaque locator plus content digest; unknown or drifted evidence fails closed.              | high        | `source:local:private-overlay-plan`, `source:local:prompt-contract`                                                             |
| `claim:wrc:overlay-reobserve-promote`          | owner-decision | After live-writer settlement, deterministic re-observation chooses no-op, fast-forward, stale, three-way rebase or conflict; promotion requires a newly acquired generation, full revalidation and new immutable review. | high        | `source:local:private-overlay-plan`, `source:local:generation-baton-v1`                                                         |
| `claim:wrc:scoped-claim-current`               | owner-decision | Disjoint live writers require current settlement, full conflict dimensions, enforced preflight, an atomic scoped claim, and runtime capacity; private-overlay evidence never enables them implicitly.                    | high        | `source:local:shared-worktree`, `source:local:private-overlay-plan`                                                             |
| `claim:wrc:git-object-role-validation`         | owner-decision | Structural 40/64 lowercase-hex validity is separate from repository existence/type: declared shared commits, trees and blobs require direct-type and exact-tree validation before positive overlay reports.              | high        | `source:local:private-overlay-object-type-plan`, `source:local:private-overlay-v1`                                              |
| `claim:wrc:private-desired-provenance`         | owner-decision | A private `desiredBlob` need not exist in the shared object database; its bytes, blob derivation, object format and producer provenance remain private-adapter evidence, not an inference from OID shape.                | high        | `source:local:private-overlay-object-type-plan`, `source:local:private-overlay-plan`                                            |
| `claim:wrc:external-tool-operation-separation` | owner-decision | Common intent/authority, adapter capability mapping, provider usage procedure, local attempt state and effect receipt have different owners and are joined only by a report-only portable operation binding.             | high        | `source:local:tool-integration-governance`, `source:local:tool-operation-contract`, `source:local:external-tool-operation-plan` |
| `claim:wrc:ambient-not-instruction`            | owner-decision | A group/worktree external-tool notice is observation-only: it requests no acknowledgement, carries no task instruction, preserves assignments and cannot trigger ownership or write admission.                           | high        | `source:local:tool-operation-contract`, `source:local:request-contract`, `source:local:shared-worktree`                         |
| `claim:wrc:targeted-lifecycle-recipient`       | owner-decision | Actionable lifecycle delivery binds one exact session, assignment, attempt, run consumer and run; foreign sessions ignore it and preserve their current assignment.                                                      | high        | `source:local:tool-operation-contract`, `source:local:event-supervision`                                                        |

## Sources And Provenance

| Source ID                                       | Authority           | Locator                                                                                                                                                                    | Revision or observation                                                  | Supports                                                                                                              | Limitations                                                                          |
| ----------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `source:local:baseline-2026-08-14`              | runtime-observation | [Problem report](../../../docs/report/worktree-request-coordination/problem.md)                                                                                            | sanitized Git and Orca snapshot, refreshed 2026-08-14                    | history, terminal/owner axis separation and capability-discovery boundary                                             | Time-bound; raw handles and transcripts intentionally excluded.                      |
| `source:local:runtime-session`                  | owner-document      | [Runtime Work Session Governance](../../agent-loop/work/session-handoff-resume/runtime-work-session-governance.md)                                                         | current branch revision                                                  | canonical session and ownership facts                                                                                 | Runtime adoption may vary by environment.                                            |
| `source:local:shared-worktree`                  | owner-document      | [Shared Worktree Coordination Contract](../../agent-loop/work/shared-worktree-coordination/contract.md)                                                                    | current branch revision                                                  | scoped writer admission, shared-effect serialization, isolation and conflict domains                                  | Does not itself classify incoming request objective impact.                          |
| `source:local:active-impact`                    | owner-document      | [Active Work Change Impact Contract](../../agent-loop/work/active-work-change-impact/change-impact-contract.md)                                                            | current branch revision                                                  | owner consultation, materiality and HITL                                                                              | Existing checker starts after affected work is assembled.                            |
| `source:local:objective-change`                 | owner-document      | [Work Objective Change Contract](../../agent-loop/work/active-work-change-impact/contract.md)                                                                              | current branch revision                                                  | accepted revision delivery and acknowledgement                                                                        | Propagates an accepted revision; it does not decide intent.                          |
| `source:local:request-contract`                 | owner-document      | [Worktree Request Coordination Contract](../../agent-loop/work/shared-worktree-coordination/worktree-request-coordination-contract.md)                                     | `worktree-request-coordination/v1`                                       | composed ingress decision, UI and prompt boundary                                                                     | Report-only; no runtime effects.                                                     |
| `source:local:prompt-contract`                  | owner-document      | [Prompt Engineering Contract](../../agent-loop/execution-preparation/prompt-assistance/README.md)                                                                          | current branch revision                                                  | prompt artifact and privacy boundary                                                                                  | Does not choose project scope or runtime owner.                                      |
| `source:local:event-supervision`                | owner-document      | [Event-driven orchestration supervision](event-driven-orchestration-supervision.md)                                                                                        | current branch revision                                                  | event wait, fan-in and no-progress operation                                                                          | Provider capabilities still require live verification.                               |
| `source:local:generation-baton-v1`              | owner-document      | [Generation-fenced baton schema](../../agent-loop/work/shared-worktree-coordination/schemas/generation-fenced-write-baton.schema.json)                                     | accepted report-only baseline, 2026-08-17                                | closed packet, deterministic generation/freeze/review/wait evaluation                                                 | Report-only; does not persist a baton or intercept a mutation.                       |
| `source:local:writer-incident-2026-08-17`       | runtime-observation | [Worktree request coordination problem report](../../../docs/report/worktree-request-coordination/problem.md)                                                              | immutable Git commit/tree reconstruction and sanitized tracked narrative | same-physical-checkout writer collision, duplicated candidate history, generation-fence gap                           | Git cannot prove terminal causality; runtime-private identity is excluded.           |
| `source:local:private-overlay-plan`             | owner-document      | [Private-Overlay Preparation Plan](../../../docs/plan/agent-operation/worktree-request-coordination/private-overlay-preparation-plan.md)                                   | immutable implementation baseline, 2026-08-18                            | exact overlay binding, private materialization, re-observation, promotion, expiry and GC                              | Planning authority only; no adapter, writer authority or activation.                 |
| `source:local:private-overlay-v1`               | owner-document      | [Private-overlay preparation schema](../../agent-loop/work/shared-worktree-coordination/schemas/private-overlay-preparation.schema.json)                                   | implementation candidate, 2026-08-18                                     | closed packet and deterministic preparation/re-observation/review/promotion/GC classification                         | Report-only; no storage, lease, mutation, promotion, deletion or activation adapter. |
| `source:local:private-overlay-object-type-plan` | owner-document      | [Private-Overlay Git Object-Type Revalidation Plan](../../../docs/plan/agent-operation/worktree-request-coordination/private-overlay-git-object-type-revalidation-plan.md) | accepted report-only baseline at `782f4cc7`, 2026-08-18                  | direct Git object type, commit/tree identity, exact shared blob lookup and private desired-object provenance boundary | Runtime/private desired-object provenance and activation remain unproven.            |
| `source:local:tool-integration-governance`      | owner-document      | [Tool Capability Resolution Governance](../../agent-loop/execution-preparation/tool-capability-resolution/governance.md)                                                   | current branch revision                                                  | common capability/authority and provider adapter/guide/execution-envelope separation                                  | Does not authorize or execute a provider effect.                                     |
| `source:local:tool-operation-contract`          | owner-document      | [Tool Adapter And Procedural Extension Contract](../../agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md)                               | `external-tool-operation-binding/v1`, report-only                        | closed event, recipient, instruction, operation, authority, evidence and privacy boundary                             | Checker evaluates supplied records; runtime routing is unproven.                     |
| `source:local:external-tool-operation-plan`     | owner-document      | [External Tool Operation Separation Plan](../../../docs/plan/agent-operation/worktree-request-coordination/external-tool-operation-separation-plan.md)                     | selected additive implementation plan, 2026-08-18                        | exact write set, responsibility split, fixtures, validation and stop conditions                                       | Planning authority only; no provider or runtime effect.                              |
| `source:openai:worktrees`                       | primary-external    | [Codex Git worktrees](https://learn.chatgpt.com/docs/environments/git-worktrees)                                                                                           | official OpenAI documentation observed 2026-08-14                        | independent chats/worktrees, branch exclusivity, ignored-file boundary                                                | Codex-managed worktrees are not Orca governance.                                     |
| `source:openai:subagents`                       | primary-external    | [Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)                                                                                            | official OpenAI documentation observed 2026-08-14                        | focused contexts, UI inspection, read-heavy parallelism and write-heavy caution                                       | Does not define this repository's ownership model.                                   |
| `source:openai:multi-agent`                     | primary-external    | [Multi-agent orchestration with the Responses API](https://developers.openai.com/api/docs/guides/responses-multi-agent)                                                    | official OpenAI developer documentation observed 2026-08-14              | bounded delegation and poor fit for shared mutable state                                                              | API pattern guidance, not worktree mutation authority.                               |
| `source:commercial:parallel-workspaces`         | secondary           | [Commercial Parallel Agent Workspace Models](../sources/commercial-parallel-agent-workspace-models.md)                                                                     | official-source comparison observed 2026-08-14                           | product isolation/UI patterns, Lease and locking controls, limitations                                                | Portable synthesis; no runtime enforcement authority.                                |
| `source:network:control-plane`                  | secondary           | [Network Control-Plane Conflict And Propagation Models](../sources/network-control-plane-conflict-propagation-models.md)                                                   | official RFC/vendor comparison observed 2026-08-14                       | intent propagation, read/write conflicts, private candidates, transactions and convergence                            | Portable synthesis; no runtime enforcement authority.                                |
| `source:graph:coordination`                     | secondary           | [Work Coordination Graph Algorithms](../sources/work-coordination-graph-algorithms.md)                                                                                     | original papers, standards and owner docs observed 2026-08-14            | typed graphs, cycles, reachability, conflict components, waves, provenance and completion                             | Portable synthesis; heuristics have no execution authority.                          |

## Verification Record

- Decision: `accepted-with-limitations`
- Baton extension disposition: `accepted-report-only-baseline-preserved-byte-for-byte`
- Private-overlay disposition: `prior phase stopped after two independent rejection fingerprints; new object-type revalidation plan selected; not activated`
- Verified by: `request-coordination implementation owner for the accepted v3
material; v4 baton correction implementation and independent validation owners;
private-overlay implementation owner; object-type revalidation planning owner;
independent implementation validation remains separate`
- Method: `repository history and contract comparison, current Orca/Git
cross-check, official IETF/OpenConfig/Cisco/Juniper source review,
unsafe-analogy correction, deterministic schema/checker tests, and immutable
commit/tree comparison for the v4 incident, 47 deterministic generation-baton
fixtures for the independently rejected first candidate, and 61 focused
fixtures for correction revision 2, then 28 initial and 29 exact-length-
corrected focused adversarial overlay tests, valid/stale examples, strict
schema/package/link checks and repository fitness
for the private-overlay implementation candidates, followed by a direct tree-
as-commit reproduction and a new exact-scope revalidation plan`
- Residual uncertainty: `runtime/UI adoption, private candidate or write-broker
capability, read-set instrumentation, runtime overlay materialization,
filesystem attribution, model-assisted objective classification, generation
fencing, atomic promotion, canonical wake delivery, crash-safe GC, private
desired-object provenance, independent object-type implementation review and
activation remain unproven`

## History Pattern And Architectural Gap

The repository evolved in layers: canonical multi-session state; handoff and
shared-worktree preflight; cross-worktree conflict domains; active-work impact
and HITL replan; lifecycle/orchestration convergence; execution admission;
prompt governance; workspace memory. Each layer is useful, but a user request
could still enter through a chat or terminal before one component assembled
all layers into a single decision.

The gap is therefore composition, not absence of every primitive. Add a
request-ingress fan-in that references the existing authorities rather than a
second runtime ledger.

## Canonical UI Model

The primary UI object is one intent/control-plane work card, not a terminal
grid. It shows received intents, the selected revision, private candidate
lanes, propagation acknowledgements, transaction state and convergence. It has
eight axes:

| Axis         | Show first                                                                                                   | Do not infer                                |
| ------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| intent       | objective, revision, acceptance and request relation                                                         | latest chat text is the objective           |
| plan         | selected plan/revision, current phase and blocked successor                                                  | a plan file is mutable runtime state        |
| propagation  | originator, sequence, selected/superseded/withdrawn revision, visited path and per-recipient acknowledgement | latest chat or timestamp is selected intent |
| ownership    | candidate owner, read/write footprint, origin and checkpoint                                                 | terminal/process count is ownership         |
| source       | candidate base/delta, intended composition, running HEAD and operational dirty state                         | candidate or commit means applied           |
| coordination | conflict graph, selection decision, next authority and redistribution                                        | message delivery means acknowledgement      |
| evidence     | event cursor, digests, revision and causal history                                                           | newest timestamp wins causality             |
| fan-in       | integration owner, commit queue, combined validation and convergence delta                                   | each worker checkpoint is completion        |

Recommended top-level states are `read_only_allowed`, `serialized_ready`,
`candidate_preparing`, `candidate_prepared`, `intent_selected`,
`intent_withdrawn`, `propagation_pending`, `transaction_validating`,
`transaction_committing`, `reconciling`, `converged`, `successor_planned`,
`candidate_isolation_required`, `stale_intent`, `propagation_loop`,
`backpressure`, `replan_required`, `goal_decision_required`,
`owner_resolution_required` and `safety_blocked`. Chat transcripts, terminal
output and individual agent threads remain drill-down panels. The UI renders
explicit unknowns and suppresses source-writing actions when the selected
revision, candidate base or propagation state is stale.

The causal timeline records advertisement receipt, selection, replacement or
withdrawal, assignment propagation, acknowledgement, candidate preparation,
conflict/rebase, transaction validation, promotion, operational observation and
convergence as different events. It must not collapse these into a single
`running` or `done` timestamp.

## Prompt Ingress And Delivery

Normalize each request into a runtime-private instruction plus a tracked-safe
envelope:

```text
request digest + origin session
  + intent id/sequence and propagation path
  + objective/plan revision
  + worktree/target HEAD
  + candidate base/delta and read/write footprint
  + denied running-datastore command classes
  + classification evidence refs
  -> received intent table
  -> selected intent/plan
  -> per-lane assignment advertisement
  -> delivery acknowledgement
  -> candidate preparation and apply acknowledgement
```

The envelope stores refs and digests, not prompt bodies or reasoning. If a
model helps classify goal impact, bind its output to a versioned prompt
engineering contract and evaluation evidence. The model does not approve a
scope change. Retry does not silently change the objective, plan or target
bindings. A replacement carries the same intent identity with a higher
sequence; a cancellation emits a withdrawal. Direct broadcast from a user-
facing terminal to every writer is not an ingress route: one coordinator
creates a digest-bound assignment capsule per lane, records its visited path
and separates delivery, candidate preparation, application and convergence
acknowledgements.

External-tool delivery composes the selected assignment without copying
provider procedure into this knowledge page:

```text
current external-tool context
  -> selected adapter manifest and application port
  -> version-matched provider owner-guide reference
  -> external-tool-operation-binding/v1
       (event class + exact recipient + effect + gates + authority ceiling)
  -> retention-scoped local execution envelope
  -> provider reread and normalized effect receipt
```

The provider owner guide may describe exact public-surface procedure, while the
portable operation binding contains only refs and normalized semantics. An
ambient observer event stops before instruction/application: every receiving
session preserves its assignment. A targeted instruction binds one exact
session/assignment/attempt tuple. A lifecycle signal additionally binds the
canonical run consumer and run and is acknowledged only there. Ownership,
source mutation and write-baton transition remain separate effects and receipts.

## Generation-Fenced Scoped Writer Batons

Private candidates solve parallel preparation, but they do not by themselves
admit writes to a physical checkout. That boundary needs one current baton per
conflict scope. Several batons may coexist only when their full conflict
dimensions are disjoint; baton identity is independent of a chat, terminal,
branch label, or visible agent process:

```text
physical checkout identity
  + monotonic generation
  + assignment revision
  + exact scope digest
  + baseline commit/tree
  + preflight and semantic-predecessor digests
```

Every write-capable operation presents the expected scope generation. Acquisition,
transfer, release, supersession, containment, and owner-resolution recovery
advance the generation. A stale, missing, future, or conflicting generation is
denied before mutation. The raw ownership proof remains runtime-private; a
tracked receipt carries only opaque refs and digests. Unknown active writers,
dirty-path owners, legacy claim state, or generation continuity fail closed.
Moving a known writer to a child can isolate it, but a child cannot resolve an
unknown owner in the original checkout.

Before the writer releases or transfers the baton, it freezes an immutable
candidate with commit and tree, parent, changed-path manifest, semantic domains,
governing contracts, generation, validation receipts, and settled predecessor
set. The same generation cannot amend the frozen subject. A correction creates
a new assignment revision, generation, candidate, and review subject.

The independent validator is read-only, and exact review is denied until the
writer for the subject scope releases. Unrelated disjoint scoped writers may
continue. The review decision binds the exact freeze digest, commit, tree,
scope, criteria revision, validation receipts, and a closed validator-
eligibility digest covering reviewer, candidate-author assignment, policy,
capability, independence, correlation, and read-only mode evidence. Candidate,
criteria, contract, target, or predecessor drift invalidates that review. The
validator cannot repair, stage, commit, acquire the writer baton, or choose
integration. Self-declared independence booleans are consistency facts, not
eligibility proof.

### Admission and backpressure

Writer admission composes current worktree settlement, shared-worktree
preflight, physical checkout identity, generation, dirty ownership, semantic
predecessors, candidate and review state, governing digests, and review and
integration capacity. It is denied or deferred when:

- any writer or dirty owner is unknown;
- another assignment owns the same or an intersecting scope generation;
- a semantic predecessor is unsettled or its candidate/contract changed;
- the same scope has a frozen candidate awaiting independent review;
- the same scope has an accepted candidate waiting for integration;
- review or integration capacity is exhausted;
- the parent coordinator or target checkout has not settled and been
  revalidated.

Available terminal or worker slots do not offset those blockers. One
deduplicated waiter is retained per assignment revision. A bounded local CAS
collision may reread once within its declared attempt budget; continued
contention moves to an event wait rather than a spin or terminal poll.

### Event-driven wake

Allowed wake conditions are `baton_generation_advanced`,
`semantic_predecessor_settled`, `owner_resolution_recorded`,
`review_capacity_available`, `integration_capacity_available`,
`parent_coordinator_settled`, and `target_or_contract_revalidated`. A canonical
event must match the blocked assignment revision and evidence cursor. Duplicate,
stale, out-of-order, or unrelated events leave the waiter closed.

An unsettled semantic predecessor remains a write-admission fence but can
register one deduplicated `semantic_predecessor_settled` waiter. This makes the
wake path reachable without treating wait registration as admission.

Wake means “recompute settlement and admission.” It does not grant the baton,
approve the candidate, authorize integration, or prove convergence. A timeout
records a checkpoint and continues waiting or routes to the named stop policy;
it does not start an equivalent writer.

### Compatibility and authority

Existing `worktree-request-coordination/v1`, shared-worktree preflight v5,
worktree settlement v4, and claim-registry v1 evidence
remain readable. They are not silently upgraded. A v1 record without
generation continuity, candidate freeze, exact review, and event-wake evidence
is `legacy_unfenced`: it may support read-only investigation or explicit owner
reconciliation, but cannot admit a new writer.

The `d2bb4967` claim-registry candidate is not accepted evidence and none of its
registry ref, policy, schemas, or mutation script is imported. The current v1
checker reuses only the predecessor concepts of atomic CAS observation and
exact-path/fan-in treatment. Monotonic generations, immutable freeze and review,
one bounded CAS observation followed by an event wait, parent-drift separation,
and explicit privacy/authority closure supersede registry possession as writer
proof.

A known active peer with demonstrably disjoint, attributed drift does not block
an atomically admitted scope in the same worktree or candidate preparation in
an isolated child. Target/contract revalidation remains mandatory before
integration; one session must not consume another coordinator's Run.

Path, candidate, and parent-drift identities are canonical repository-relative
POSIX paths. Aliases fail closed rather than being normalized into comparison.
Any non-empty parent path/domain/contract evidence set is drift even when target
scalars are unchanged, and overlap is recomputed from the closed evidence.
Embedded absolute local locators, runtime handles, prompt/transcript content,
and secrets are prohibited in every packet string, not only privacy flags.

The baton model remains report-only until a separate owner accepts an exact
runtime adapter, migration, failure behavior, observation, rollback, and
promotion decision. A schema-valid packet, selected orchestration pattern,
worker completion, commit, review result, or wake event has no authority effect
by itself.

The first immutable implementation candidate,
`7f8ad8538d22ce18fed599c5cc6885a29150daf6` / tree
`5523022a3aa7292748e687c071679f0605897170`, was independently rejected and
remains preserved. Correction assignment revision 2 produced accepted
report-only baseline `68b5331e1326222f49431f671da642f9b93feb21` / tree
`624912afbe3ca1cc53b43b0b065ec57edc5b48cd`. That acceptance does not activate
the baton or authorize integration, and the pending integration disposition is
superseded by the selected private-overlay planning objective.

## Private-Overlay Preparation

An overlay packet binds one objective and assignment revision to all of the
following before private materialization starts:

- exact base commit and tree;
- canonical repository-relative path with its Git blob or explicit `absent`
  state, plus file mode where relevant;
- closed read set, write set and semantic-domain set;
- governing-contract path, blob and SHA-256 digest;
- declared generated-output policy and predecessor/path-lease snapshot; and
- a content-free opaque overlay locator plus lowercase SHA-256 content digest.

The locator cannot encode patch/source content, prompt or transcript text,
secrets, runtime handles, absolute paths or Git refs. Its runtime-private
mapping is not tracked. The digest provides integrity and equality only; it is
not encryption, an existence proof, a lease or authority.

Materialization is limited to assignment-private scratch or a private Git
index with its own writable object directory. It must not mutate the live
checkout, live Git index, `HEAD`, refs, shared Git objects, shared caches, or
undeclared generated outputs. The lifecycle separates declaration,
materialization, preparation, freeze, waiting, revalidation, promotion
candidacy, terminal disposition, GC and settlement. An absolute expiry and a
maximum lifetime are both bound, but expiry alone never authorizes deletion of
pending review, promotion, recovery or retention evidence.

### Settlement re-observation and disposition

An overlay waiting behind live writer A wakes only on an exact path-lease,
semantic-predecessor, generation, owner, capacity, target or contract event.
Wake requests admission recomputation; it grants no writer or promotion
authority. Once A settles, B rereads A's generation, candidate disposition and
release receipt; target commit/tree and raw dirty digest; active writers and
owners; every read/write path blob; semantic domains and contracts; leases,
predecessors, capacity and expiry; and forbidden-effect observations.

The deterministic decision order is:

1. `no_op` when the desired post-image is already present;
2. `fast_forward` only when every intervening target change is disjoint from
   read/write/domain/contract/effect/predecessor evidence, followed by rebinding
   and full validation of a new overlay revision;
3. `stale` when ancestry, objects, expiry, objective, criteria, lease or
   required evidence is missing or changed;
4. `three_way_rebase` only when original base, target and overlay post-image
   exist, the merge result is unique and no semantic conflict exists, followed
   by a new revision and full validation; otherwise
5. `conflict`, escalated to the semantic and integration owner for textual,
   rename/delete, read/write, domain, contract, generated-effect or intended-
   behavior conflict.

A clean textual merge or disjoint write paths alone cannot prove either
fast-forward or rebase safety. Any rebinding, rebase, correction, expiry,
criteria, target or contract drift makes prior overlay review stale.

### Promotion, review and GC

Only a separately authorized integration owner may request promotion. The
owner reruns settlement and preflight, acquires the exactly next live-write
generation through the accepted baton boundary, then revalidates the complete
overlay subject beneath that generation before any live mutation. The promoted
candidate is frozen as a new generation-baton commit/tree/scope/generation
subject and receives a new independent read-only review; an overlay review
cannot approve that different immutable subject.

GC is a separate adapter effect. It requires terminal overlay state, closed
review/promotion/recovery/retention, settled leases and predecessors, a known
locator owner and current policy. A tracked receipt retains only opaque ref,
digest, reason, policy, attempt and result. Settlement confirms private
scratch/index/object/generated-output disposition, resource and waiter release,
and unchanged live surfaces. Unknown crash outcome remains `gc_unknown`; broad
directory discovery or deletion is not recovery.

This contract is additive to generation-baton v1. Existing v1 evidence remains
readable for its accepted report-only scope but is not overlay proof. Selecting
overlay preparation without overlay evidence yields `overlay_unproven`, while
`legacy_unfenced` retains its existing meaning. Direct disjoint live writers
remain a separate future path-lease capability requiring its own contract,
runtime adapter, admission evidence, validation and activation decision.

The selected implementation shape is orchestration with an ordered pipeline
and a nested generator-validator. It allows one bounded correction for a
changed fingerprint; the same rejected fingerprint, a second rejection,
unknown forbidden effects/ownership/GC, or a material objective or scope change
stops and replans. This page and its selected plan remain report-only and have
no authority effect.

### Private-overlay v1 implementation candidate

The owner package now contains a closed input schema, deterministic Python
evaluator, one valid exact-base example, one schema-valid stale-base example,
and focused adversarial tests. The evaluator recomputes canonical sorted
path/read/write/domain/contract/generated-policy/predecessor/lease digests,
verifies base and target Git objects read-only, rejects content-bearing or
runtime-identifying evidence, and fixes every output to `authorityEffect: none`,
`acceptedAsEvidence: false`, `runtimeMutationPerformed: false`, and
`disjointLiveWritersEnabled: false`.

The evaluator reports preparation, deduplicated wake, A-settlement
re-observation, immutable review, promotion preconditions, v1 compatibility,
bounded correction, and GC settlement. A promotion candidate still performs no
promotion; a GC settlement candidate performs no deletion. Both return only
evidence to a separately authorized owner. Generation-baton v1 files are
unchanged and continue to cover the serialized physical writer only.

This is an implementation candidate awaiting independent exact commit/tree
validation. It does not establish adapter atomicity, complete filesystem/Git/
cache interception, persistent private storage, locator resolution, event
delivery, independent acceptance, integration, or runtime activation.

### Git object-role revalidation

The first private-overlay rejection fingerprint,
`6e2e64506ff04a8e8f24c05f54abbea466cd1bfc61c9f1ec9dc8d9a44acd1643`,
identified structural acceptance of a 41-hex `desiredBlob` in candidate
`cf5710619bb8b4c92ebee943e5f3634f6a1fa3bd`. Candidate `c92906a` closed that
finding by requiring exactly 40 or 64 lowercase hex characters. A second
fingerprint, `51a5a2d0a18ca14567f7c9e4fede9e3a5f14810c6c3785b6947fcaf9965d759b`,
then proved that structurally valid IDs still had no direct object-role check:
a tree object used as `subject.baseCommit` passed because
`git rev-parse <oid>^{tree}` peels a tree to itself. The old phase stopped. Both
fingerprints and P-WRC-016 remain historical evidence; a new user-authorized
single phase based on `c92906a` is not an old-phase correction 2.

Use two layers for every Git identifier:

1. Structural validation accepts only a full 40- or 64-character lowercase
   hexadecimal value. It does not infer the active repository format,
   existence, type, reachability, path membership, or provenance.
2. Repository semantics use Git to inspect the exact direct object type. A
   missing object and an existing object of the wrong type are different
   fail-closed findings. Only validated commits may resolve to their declared
   trees, and only validated trees may supply exact path entries.

`subject.baseCommit` and `reobservation.targetCommit` must exist as direct Git
`commit` objects. Their declared base/target trees must exist as direct `tree`
objects, and each commit must resolve to the exact declared tree. Present
base/target path entries and governing-contract entries must exist as direct
`blob` objects and match an exact canonical path lookup, object ID, and mode in
the validated declared tree. An absent path must be absent from that exact
tree. Do not peel a tree into itself and call it a commit, accept a commit as a
tree, fall back to `HEAD`, abbreviate an ID, or accept a subtree/submodule entry
as a blob.

Missing, wrong direct type, commit/tree mismatch, tree-entry missing, wrong
entry type, and object/mode mismatch are deterministic separate finding
families. They run before positive prepare/review results; target semantic
findings run before positive no-op/fast-forward/rebase/promotion results. The
existing privacy, binding, correction, forbidden-effect, settlement, and
known-owner precedence remains fail closed.

`desiredBlob` deliberately does not use this shared-repository lookup. It may
identify a post-image created without writing into the shared object database.
Its object-format/hash derivation, immutable bytes/digest, blob type,
materialization boundary, and producer provenance remain runtime-private
adapter evidence referenced through content-free identity. Shape alone proves
none of those facts. A shared lookup failure therefore must not reject an
otherwise valid private desired post-image, and a coincidental shared object
must not be treated as private provenance.

Test both SHA-1 and SHA-256 repositories by asking Git for each repository's
object format and object IDs. Include tree-as-commit, commit-as-tree,
blob-as-commit/tree, missing exact-length IDs, target commit/tree swaps, non-
blob or missing shared path/contract entries, and unchanged valid/private
desired-object cases. The implementation write set remains only the private-
overlay evaluator and its focused tests; schema or owner-artifact pressure
stops and replans.

That historical private-overlay correction workflow used static orchestration:
one scope writer, an immutable candidate freeze, then an independent read-only
validator in an ordered pipeline with a nested generator-validator. The phase
permitted at most one changed-
fingerprint correction. A repeated fingerprint or second rejection stops. The
task-root baseline is clean, while the parent worktree is independently dirty;
parent rebase, integration, and delivery remain prohibited until fresh parent
settlement and exact target/contract re-observation.

## Intent Control Plane And Transactional Worktree Model

The selected direct mode is `shared_disjoint_writers`; the fallback preparation
mode is `shared_candidate_writers`. “Same worktree” means one logical objective,
plan, base and operational view. It does not mean every session receives
unmediated write access to the same physical directory.

### State planes

| Plane                | Stored state                                          | Owner                    | Mutation rule                                |
| -------------------- | ----------------------------------------------------- | ------------------------ | -------------------------------------------- |
| received intent      | every current request advertisement and withdrawal    | ingress coordinator      | append/replay only; no source effect         |
| selected intent      | accepted objective/plan graph and sequence            | decision/human authority | deterministic replacement or composition     |
| outbound assignments | lane-specific prompt capsule and read/write footprint | coordinator              | only current selected revision is advertised |
| scoped live write    | atomically claimed path/domain/resource/output scope  | lane owner               | conflict-free path-scoped effects only       |
| private candidate    | session-owned patch/overlay anchored to one base      | lane owner               | does not mutate running checkout             |
| intended transaction | composed, rebased and validated candidate set         | integration owner        | immutable after validation starts            |
| running repository   | physical checkout, index, refs and commit             | integration owner        | one transactional applier                    |
| operational evidence | dirty origin, tests, sessions and external effects    | evidence owners          | observed, never inferred from intent         |

### Advertisement and propagation fields

Every intent and assignment records originator, intent id, monotonic sequence,
objective/plan revision, target/base digest, read/write footprint, semantic and
mutable-resource dependencies, current coordinator, visited propagation path,
superseded revision or withdrawal, expiry and replay cursor. A coordinator
rejects an advertisement when its own id already appears in the visited path or
the sequence is not newer than the selected sequence.

Received intent is not selected intent. Selection can compose compatible
requests, serialize dependent requests, defer successors, reject unsafe work or
require a human goal decision. Arrival time is not a selection policy.

### Candidate modes

- `private_overlay`: session writes a private delta over the selected base.
- `enforced_write_broker`: tools address the logical worktree, but a promoted
  broker routes and fences every write into the session candidate.
- `direct_shared_checkout`: allowed only as enforced `shared_disjoint_writers`
  after full conflict classification, atomic claim acquisition, and capacity
  admission; Git/shared-resource effects are still serialized.

Writer capacity is runtime backpressure policy rather than a fixed correctness
limit. Correctness comes from atomic scoped claims, current-base validation,
read/write and resource/output conflict detection, serialized shared effects,
and single-owner integration.

### Conflict graph

Conflict edges include:

- write/write path ancestry and semantic/resource ownership;
- one candidate writing a path or domain another candidate read;
- generated-output producer/output overlap, including ignored files;
- shared plan, objective, public contract, schema or validation dependency;
- stale base, target or governing-contract revision;
- insufficient review/integration capacity.

Known non-thread-safe domains become static conflict edges. Repeated observed
conflicts may become expiring scheduling evidence. They do not silently become
permanent governance rules.

### Typed graph projections and algorithms

The conflict graph is only one derived view. The same stable work/candidate ids
participate in separate projections:

| Projection                   | Decision support                                                                 | Closed condition                                                             |
| ---------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| precedence DAG               | topological ready frontier, downstream/reverse impact and critical-path evidence | SCC, self-cycle, dangling predecessor or unfinished graph with no ready node |
| conflict hypergraph/graph    | resource causes, connected replan components and candidate-wave proposal         | unknown cause, projection overflow or edge inside a proposed wave            |
| propagation/causal graph     | advertisement loop, replacement/withdrawal reachability and acknowledgement gaps | repeated coordinator, stale sequence or incoherent snapshot                  |
| capability bipartite graph   | feasible task-to-capability coverage and unmatched gaps                          | stale capability/authority/locality evidence                                 |
| provenance/convergence graph | derivation, responsibility, legal transitions and settlement                     | obsolete assignment, missing acknowledgement or intended/operational drift   |

Do not union these edges into one generic graph. SCC and topological ordering
apply to directed dependency/wait/propagation relations. Connected components
and coloring apply to the symmetric conflict projection. Matching applies only
to the task-capability bipartite projection. Transitive reduction is a UI
compression over a validated DAG and never deletes canonical evidence.

The initial request evaluator fully recomputes a bounded conflict graph. It
returns canonical typed edges, connected components and deterministic
DSATUR-style color classes split by candidate capacity. The waves are advisory:
every wave still revalidates objective, plan, target, ownership, private
candidate, dirty origin and execution admission. A conflict component is a
coordination/replan scope, not an automatic rollback instruction.

### Rebase and promotion

When the selected base changes, recompute the candidate against the new base.
Automatic retry is allowed only when normalized intended delta, acceptance
contract and validation result remain identical. A textual clean merge is not
enough. Otherwise withdraw the stale assignment, preserve its candidate,
revise the plan and redistribute.

The integration owner freezes selected candidates, rechecks read/write sets,
composes one intended transaction, validates it, promotes it atomically and
then publishes operational evidence. Partial apply, external-effect uncertainty
or failed rollback becomes an explicit recovery state rather than completion.

### Convergence state machine

```text
advertised -> selected -> propagated -> acknowledged
  -> candidate_preparing -> candidate_prepared
  -> transaction_validating -> promoted
  -> reconciling -> converged

advertised|selected|propagated|candidate_preparing
  -> replaced_or_withdrawn

candidate_prepared|transaction_validating
  -> stale_or_conflicted -> rebase_or_replan
```

`worker_done` means candidate checkpointed. Completion requires no unwithdrawn
obsolete assignment, every current recipient acknowledging the selected
revision, intended transaction promoted, operational evidence matching the
intended result and lifecycle/plan settlement.

## Conflict And Replan Procedure

1. Capture target, dirty/origin manifest, governing-contract digest, selected
   intent sequence, propagation cursor and session set once.
2. Validate originator, monotonic sequence and propagation path. Reject stale
   advertisements and loops before dispatch.
3. Classify the request against the dedicated-loop objective. Material changes
   require HITL before selection.
4. Add the request to received intent and compute write/write, read/write,
   semantic, resource, generated-output and capacity conflict edges. Derive the
   whole connected conflict component rather than stopping at direct neighbors.
5. Validate the authoritative precedence graph separately, then use graph
   coloring only to propose conflict-free, capacity-bounded candidate waves.
6. Select, compose, serialize, defer or reject through the current plan. Emit a
   replacement or withdrawal for every assignment displaced by the decision.
7. Deliver the selected sequence as lane-specific capsules and collect separate
   delivery acknowledgement. Non-acknowledged peers do not receive write
   authority.
8. Prepare each writer in a private overlay or enforced broker candidate. Raw
   direct shared-checkout writers are isolated or serialized.
9. If the base changes, rebase only when intended delta and acceptance remain
   equivalent. Otherwise preserve the candidate, withdraw the lane, revise the
   plan and redistribute.
10. Freeze prepared candidates, recheck conflict/read sets, compose and validate
    one transaction, then let the integration owner promote it.
11. Publish operational evidence and reconcile contribution, session,
    worktree, Task, delivery and objective states until the selected revision
    converges. Worker silence, commit or delivery alone is not completion.

## Operating Model Selection

Use one route-reflector-like coordinator for bounded fan-out, but retain origin
and propagation-path fields so reflection cannot loop or become source
authority. Default physical source mutation to one integration owner. Select
`shared_candidate_writers` when lanes can prepare private deltas over one
logical base; use child worktrees when toolchains cannot operate against an
overlay, contributions need independent commits or isolation is cheaper than
coordination. A dedicated-loop goal change selects a new revision through HITL,
withdraws affected old assignments and propagates replacements; it is never an
ordinary broadcast prompt.

## Architectural Characteristics And Tradeoffs

| Characteristic   | Benefit                                                                   | Cost/risk                                                       | Selected balance                                 |
| ---------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------ |
| consistency      | private candidates and transactional promotion protect running state      | overlay, read-set and composition complexity                    | parallel prepare; single apply                   |
| throughput       | candidate fan-out overlaps independent preparation                        | validation and commit queue bound gains                         | admit by integration capacity, not agent slots   |
| observability    | canonical work card and causal events make status legible                 | projection/schema maintenance                                   | keep projection derived and report-only first    |
| adaptability     | objective classification admits new requests mid-flight                   | material changes wait for HITL                                  | allow successors; gate active-slice changes      |
| recoverability   | withdrawal, candidate retention and confirmed promotion preserve evidence | rollback may not reverse external effects                       | explicit recovery and reconciliation             |
| determinism      | sequence, read sets and normalized deltas make decisions repeatable       | LLM recomputation may differ                                    | auto-rebase only on equivalent intended result   |
| privacy          | refs/digests avoid prompt and transcript retention                        | less convenient debugging context                               | keep raw content in authorized runtime only      |
| decentralization | originators advertise local intent and impact                             | reflector bottleneck and stale peers                            | one coordinator plus origin/path/replay evidence |
| isolation        | child worktrees preserve contribution identity                            | setup and later semantic merge cost                             | use children for long work or separate commits   |
| compatibility    | logical worktree preserves one user-facing objective                      | IDE, watcher, generator and test tools may not support overlays | measure tools; isolate incompatible lanes        |
| convergence      | selected/intended/operational separation exposes drift                    | more state and receipts                                         | completion waits for explicit convergence        |

## Failure Modes

- Opening another Codex chat in the same dirty worktree and assuming disjoint
  intent.
- Letting multiple sessions write the physical checkout and planning to detect
  conflicts afterward.
- Comparing only write paths and omitting paths/domains used as read inputs.
- Selecting the latest prompt by timestamp without origin sequence or explicit
  replacement/withdrawal.
- Rebroadcasting through coordinators without a visited path and creating an
  instruction loop.
- Automatically rebasing an LLM candidate because Git merged cleanly while its
  intended behavior or acceptance changed.
- Broadcasting a revised prompt before binding objective and plan revision.
- Treating agent completion, a commit or passing tests as plan completion.
- Splitting files while both lanes change one schema, registry or generated
  output.
- Letting a model classify and approve its own material goal change.
- Persisting prompt bodies or terminal transcripts in plan, knowledge or
  generated operational views.
- Polling terminals until output stops and inferring causal settlement.
- Reusing a write baton without increasing its generation after release,
  transfer, supersession, or containment.
- Reviewing a mutable branch name, latest commit, or worker summary instead of
  one frozen commit/tree/scope/generation subject.
- Waking a blocked writer from elapsed time, terminal availability, or an
  unrelated event without rerunning admission.
- Treating an overlay preparer as a live-checkout writer or falling back to
  direct writes without enforced preflight and an atomic scoped claim.
- Storing overlay content, a local path, runtime handle, prompt or transcript in
  the opaque locator, or treating its digest as encryption or authority.
- Promoting after writer A settles without rereading every bound path, contract,
  predecessor, lease, effect and target fact under a newly acquired generation.
- Treating a clean textual merge, disjoint write paths, expired overlay, or
  passed overlay review as permission to rebase, delete or promote.
- Inferring that private overlays, chat count, output paths, or provider
  placement permit disjoint live writers without native scoped admission.
- Treating exact 40/64 lowercase-hex shape or a successful peel expression as
  proof that a shared identifier exists as the declared commit, tree, or blob.
- Requiring a private `desiredBlob` to exist in the shared object database, or
  inferring its bytes, blob type, object format, or provenance from OID shape.
- Treating a worktree-wide external-tool completion or inspection notice as a
  task instruction, then rediscovering ownership and converging unrelated chats
  onto the visible assignment.
- Never embed provider commands, raw prompts/output, credentials or mutable
  runtime handles in a common contract or portable operation binding; keep
  them in the provider owner guide and retention-scoped local envelope.

## Relationships

- `knowledge:operation:agentic-workspace-runtime-memory`
- `knowledge:operation:bounded-parallel-lane-planning`
- `knowledge:operation:event-driven-orchestration`
- `knowledge:operation:ai-execution-mode-operation`
- `knowledge:ai:prompt-design-quality-engineering`
- `tooling/workspace-agent-operations`
- `knowledge:source:commercial-parallel-agent-workspace-models`
- `knowledge:source:network-control-plane-conflict-propagation-models`
- `knowledge:source:work-coordination-graph-algorithms`
- [Worktree Request Coordination Contract](../../agent-loop/work/shared-worktree-coordination/worktree-request-coordination-contract.md)
- [Shared Worktree Coordination Contract](../../agent-loop/work/shared-worktree-coordination/contract.md)
- [Generation-Fenced Write Baton Schema](../../agent-loop/work/shared-worktree-coordination/schemas/generation-fenced-write-baton.schema.json)
- [Private-Overlay Preparation Schema](../../agent-loop/work/shared-worktree-coordination/schemas/private-overlay-preparation.schema.json)
- [Private-Overlay Preparation Checker](../../agent-loop/work/shared-worktree-coordination/scripts/check_private_overlay_preparation.py)
- [Private-Overlay Preparation Plan](../../../docs/plan/agent-operation/worktree-request-coordination/private-overlay-preparation-plan.md)
- [Private-Overlay Git Object-Type Revalidation Plan](../../../docs/plan/agent-operation/worktree-request-coordination/private-overlay-git-object-type-revalidation-plan.md)
- [Tool Capability Resolution Governance](../../agent-loop/execution-preparation/tool-capability-resolution/governance.md)
- [Tool Adapter And Procedural Extension Contract](../../agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md)
- [External Tool Operation Separation Plan](../../../docs/plan/agent-operation/worktree-request-coordination/external-tool-operation-separation-plan.md)
- [Work Coordination Graph Contract](../../agent-loop/work/issue-worktree-orchestration/work-coordination-graph-contract.md)

## Retrieval Cues

`same worktree multiple chats`, `multiple terminals`, `parallel prompts`,
`context tangled`, `request ingress`, `writer conflict`, `replan and
redistribute`, `dedicated agent loop`, `objective impact`, `worktree UI`,
`prompt propagation`, `Orca Codex history`, `session ownership`.
`intent advertisement`, `read write conflict`, `private candidate`, `selected
intent`, `withdraw assignment`, `propagation loop`, `reconcile convergence`.
`typed graph projection`, `conflict component`, `candidate wave`, `SCC cycle`,
`topological frontier`, `causal snapshot`, `capability matching`, `provenance`.
`generation-fenced baton`, `immutable candidate freeze`, `exact review subject`,
`event-driven waiter`, `legacy_unfenced`, `parent integration predecessor`.
`private overlay preparer`, `opaque overlay locator`, `overlay_unproven`,
`A settlement re-observation`, `three-way rebase decision`, `overlay expiry`,
`private index object directory`, `new live-write generation`, `path lease`.
`Git object type confusion`, `tree as commit`, `commit as tree`, `missing Git
object`, `exact tree lookup`, `SHA-1 SHA-256`, `private desiredBlob provenance`.

## Unknowns And Conflicts

The current product UI is not proven to consume the packet. Orca projections,
Codex sessions, Git worktrees and the canonical runtime ledger have different
identities and freshness. Resource aliases can hide a collision. Filesystem
observation may detect a direct write only after it happens. Private overlays
or write brokers may be incompatible with editor, generator, build and watcher
behavior. Read sets can be incomplete, and model-assisted classification or
recomputation can change despite a prompt contract. These unknowns remain
explicit and cannot become execution permission. Until promoted candidate,
read-set, propagation and transactional-promotion capabilities exist, the
positive parallel decision is simulated only. The existing shared-worktree
preflight remains conservative and must consume the new receipt explicitly.

Generation persistence, crash-safe baton transfer, physical-checkout identity
across workspace-manager restart, complete mutation interception, canonical
wake-event delivery, and v1 claim migration are also unproven. Report-only
fixtures can falsify contract logic but cannot demonstrate that every editor,
tool, generator, Git operation, or runtime adapter obeys the generation fence.
The checker validates a supplied CAS observation but neither performs that CAS
nor proves that the observation was atomically persisted.

The current runtime also has no accepted adapter proving private scratch or
private index/object isolation, complete mutation interception, opaque locator
resolution, overlay lifecycle persistence, exact wake delivery, atomic
new-generation promotion or crash-safe GC. The changed terminal adapter used to
deliver the planning Task—with optional apps and OpenAI developer-document MCP
startup disabled—proves only that task delivery recovered; it is not overlay
capability evidence. Unknown support must stop rather than fall back to a live
checkout write. Disjoint live writers remain out of scope until a separate
path-lease capability is designed and activated.

The P-WRC-017 direct-type and exact-tree correction was implemented and retained
as the accepted report-only `782f4cc7` baseline. That checker still cannot prove
the bytes, blob type, or producer provenance of a private `desiredBlob` that was
intentionally not written to the shared repository; the private adapter must
supply that evidence. Report-only acceptance also does not activate the
adapter, integrate a parent, or grant source authority.

The current runtime has not been proven to target every actionable external-
tool event to the exact session/assignment/attempt/run recipient tuple or to
prevent ambient worktree notices from being interpreted by unrelated sessions.
The new binding can reject an invalid supplied record, but it neither intercepts
provider broadcast nor proves UI/router adoption. Runtime promotion requires a
separate adapter candidate, exact delivery/reconciliation evidence, duplicate
and foreign-recipient tests, rollback and independent acceptance.

The observed Orca runtime advertised `files.mutation-ownership.v1`, but a
capability name is discovery evidence only. Its selector scope, atomicity,
cross-session fencing, receipt freshness and recovery semantics were not
established by the public CLI guide. Runtime promotion must select owner
documentation or a bounded capability probe and then bind the exact evidence;
the advertised capability must not be treated as private-candidate or
transactional-promotion proof.

## Invalidation And Refresh

Refresh after Orca/Codex worktree or session behavior changes; runtime session
schema changes; objective-change or prompt-contract revision; new mutable
resource classes; repeated false-positive/false-negative conflict decisions;
or a product UI adopts different canonical state.

## Non-Authority Boundary

This page does not authorize prompt delivery, session resume, worker pause,
claim transfer, plan or Task mutation, worktree creation, Git changes,
integration, overlay materialization, live-write generation acquisition,
promotion, GC, path-lease activation, shared-object writes, parent settlement,
external effects or goal approval.

## Change History

- 2026-08-14: Added the composed request-ingress, UI, prompt-delivery,
  conflict, replan and dedicated-loop objective model.
- 2026-08-14: Added commercial source comparison and selected the bounded,
  enforced two-writer cohort model while retaining isolated worktrees as the
  default.
- 2026-08-14: Corrected the primary analogy to network intent propagation and
  transactional configuration; replaced direct shared writers with private
  candidate writers, read/write conflict detection, withdrawal and convergence.
- 2026-08-14: Added typed graph projections, connected conflict components and
  advisory capacity-bounded candidate-wave analysis.
- 2026-08-17: Added the generation-fenced one-physical-writer baton, immutable
  candidate/review binding, semantic predecessor, admission/backpressure,
  event-driven wake, fail-closed legacy and parent-integration fence guidance
  from the sanitized tracked collision reconstruction.
- 2026-08-17: Added the closed generation-baton v1 schema, deterministic
  report-only evaluator, positive/stale fixtures, and 47 focused tests. Recorded
  the unaccepted claim-registry candidate as provenance only and kept runtime
  activation and independent acceptance pending.
- 2026-08-17: Preserved the independently rejected first baton candidate and
  selected correction revision 2. Added writer-free review, closed validator
  eligibility, explicit review/integration backlog, canonical path and parent-
  evidence drift checks, reachable predecessor waiting, embedded privacy
  rejection, and 61 focused tests without runtime or authority effect.
- 2026-08-18: Recorded the accepted report-only correction baseline and the
  superseding private-overlay plan. Added exact overlay binding, private-only
  materialization, lifecycle and expiry, event wake and A-settlement
  re-observation, deterministic dispositions, new-generation promotion,
  immutable review, privacy, GC/settlement and v1 compatibility while keeping
  runtime activation and disjoint live writers out of scope.
- 2026-08-18: Added the closed private-overlay v1 schema, deterministic
  report-only evaluator, valid/stale fixtures, and 28 focused adversarial
  tests. Recorded the implementation candidate as awaiting independent exact
  commit/tree validation; no adapter, acceptance, integration, or activation
  authority was created.
- 2026-08-18: Preserved both private-overlay rejection fingerprints and stopped
  the former phase after reproducing tree-as-commit acceptance. Selected a new
  `c92906a`-based single phase that separates structural OID shape from direct
  repository commit/tree/blob semantics, preserves private desired-object
  provenance outside shared lookup, tests SHA-1/SHA-256 repositories, and uses
  one writer followed by independent read-only validation. No implementation,
  parent integration, acceptance, or activation authority was created.
- 2026-08-18: Recorded the P-WRC-017 `782f4cc7` report-only baseline and added
  external-tool use/instruction/operation separation. Added the closed portable
  operation binding, ambient versus exact-recipient lifecycle semantics,
  provider-owner-guide/local-envelope/effect-receipt boundaries, examples and
  deterministic tests. No runtime event routing or provider effect was activated.
- 2026-09-05: Replaced the physical one-writer rule with atomic conflict-free
  scoped claims, removed the fixed direct-writer capacity invariant, serialized
  shared Git/workspace effects, and retained private candidates and child
  worktrees as bounded fallback surfaces.
