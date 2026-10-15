# Reusable Artifact Improvement Governance

## Purpose

This governance turns reusable material under `artifacts/**` into an explicit
portfolio of responsibility-bearing components. It defines how to discover,
classify, assess, operate, improve, compose, promote, migrate, and retire those
components without treating a file count, use count, favorable score, tool
connection, or model recommendation as authority.

The stable unit is a reusable responsibility, not necessarily one file. A
contract package, for example, may consist of a README, vocabulary, schema,
examples, checker, tests, and generated index while remaining one reusable
unit.

## Position In Loop Architecture

Apply this governance after the six-mode structural decision and before a new
reusable component is created or an existing component is materially changed.

```text
request and source evidence
  -> six-mode structural decision
  -> reusable responsibility inventory
  -> framework, team, or personal scope resolution
  -> existing-component fit and capability-gap analysis
  -> reuse, compose, improve, adopt, wrap, build, retain, or retire disposition
  -> bounded execution and validation
  -> post-settlement observation
  -> report-only improvement assessment
  -> separately owned source or lifecycle decision
```

Routing, assessment, metrics, and report-only checks have `authorityEffect:
none`. Material execution still requires its separately owned task, phase,
capability, effect, approval, validation, acceptance, integration, and
settlement decisions.

## Canonical Source Responsibilities

| Source surface                   | Reusable responsibility                                                                                        | Must not contain                                                                                     |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `artifacts/loop-architecture/**` | common vocabulary, lifecycle, contracts, schemas, hooks, checkers, compatibility, registries, and promotion    | live assignments, mutable phase state, provider handles, or task history                             |
| `artifacts/agent-loop/**`        | context-specific workflow topology, loop bindings, composition, validation, and convergence                    | implicit framework authority, unbounded retry, or mutable runtime state                              |
| `artifacts/agents/**`            | reusable responsibility profiles, skills, capability packages, initialization assets, and authority ceilings   | live workers, current work allocation, credentials, or inferred authority                            |
| `artifacts/knowledge/**`         | portable claims, provenance, applicability, conflicts, limitations, refresh rules, and capability knowledge    | acceptance, current execution state, private context, or replayable approvals                        |
| `.collab/artifacts/**`           | sanitized immutable inventory, assessment, execution, validation, settlement, and improvement evidence         | reusable source, mutable coordination state, raw prompts, transcripts, private reasoning, or secrets |
| `.collab/memory/**`              | current assignments, context, checkpoints, event cursors, preferences, claims, and other mutable runtime facts | source-managed reusable defaults or public cross-worktree memory                                     |

Generated Markdown views are projections of a machine-readable owner. They do
not become a second registry.

## Reusable Responsibility Families

Use the existing engineering component responsibility catalog as the base
vocabulary. Specializations may narrow a base class but must not create a
parallel meaning for the same responsibility.

### Control And Lifecycle

- `loop_architecture_component`: one cohesive high-level control decision with
  typed ports, compliance, local policy Patterns, deterministic mechanisms,
  research evidence, and explicit failure disposition;
- `loop_architecture_composition`: mode-bound ordering and compatible port
  wiring across Components plus injected Artifact refs, runtime handoff, and
  material-change reassessment;
- `workflow`: stage graph, typed handoffs, branching, fan-in, stage validation,
  and failure transitions;
- `loop`: entry, continuation, bounded iteration, checkpoint, recovery,
  convergence, acceptance ordering, and settlement;
- `hook`: lifecycle trigger, matcher, ordering, receipt, timeout, failure, and
  side-effect policy.

### Responsibility And Instruction

- `agent_profile`: one bounded purpose, responsibility, output, evidence,
  skill, stop, and reporting contract;
- `agent_architecture`: responsibility separation, independence, handoff,
  aggregation, correlation, and settlement model;
- `skill`: a repeatable bounded procedure with optional deterministic helpers;
- `prompt_contract`: instruction-layer, method, context, tool, evaluation,
  privacy, budget, and stop metadata without the prompt body.

### Knowledge, Context, And Memory

- `knowledge_reference`: portable claim, provenance, applicability, conflict,
  limitation, and refresh rule;
- `context_projection`: consumer-specific selected claims, omissions,
  conflicts, freshness, classification, and context budget;
- `memory_policy`: working, episodic, semantic, procedural, and recovery memory
  ownership, namespace, retention, sharing, deletion, and promotion rules.

### Capability And Integration

- `tool_capability_profile`: version-aware capability, limitation, effect,
  availability, cost, compatibility, and drift knowledge;
- `tool_adapter`: exact input, target, effect, approval, receipt, read-back,
  idempotency, failure, retry, and fallback contract;
- `mcp_binding`: protocol revision, server identity, trust, discovery,
  capability allowlist, authorization, disclosure, effect, read-back, drift,
  and outage policy;
- `agent_capability_package`: versioned profiles, skills, initialization assets,
  and default-deny capability declarations.

### Assurance And Materialization

- `contract_checker`: closed vocabulary, schema, invariant, decision order,
  negative fixtures, and deterministic evidence validation;
- `dynamic_blueprint`: finite residual-gap composition built from registered
  responsibilities and lifecycle semantics;
- `template`: identity-free source material whose runtime materialization is
  separately bound, validated, and stored.

## Responsibility Card

Every promoted or promotion-eligible component should have one canonical
responsibility card, embedded in its owning package or referenced from the
reusable-artifact registry. The card records:

- stable artifact id, version, status, base responsibility class, and scope;
- purpose, expected outcome, intended consumers, owner, and maintainer;
- owned and forbidden responsibilities;
- inputs, outputs, public interfaces, dependencies, and compatibility;
- agent, skill, prompt-contract, knowledge, context, memory, tool, and MCP
  bindings when applicable;
- authority non-effect and separately owned effect or acceptance decisions;
- lifecycle triggers, budgets, stop conditions, failure, recovery, and
  fallback;
- validation, evaluation, privacy, retention, provenance, and integrity;
- migration, rollback, supersession, retirement, and review triggers;
- representative reuse evidence, counterevidence, and known limitations.

Missing or conflicting material facts remain explicit as `unavailable` or
`conflicting`. Do not replace them with an inferred default.

## Inventory And Relationship Graph

The canonical inventory should discover source units and record these bounded
relationships:

- `defines`;
- `consumes`;
- `depends_on`;
- `validates`;
- `generates`;
- `binds_capability`;
- `observed_in`;
- `migrates_from`;
- `supersedes`.

Inventory collection distinguishes `exact`, `derived`, `inferred`, and
`unavailable` evidence. Generated views may report orphaned components, broken
refs, missing owners, duplicated responsibility, unresolved capability gaps,
unchecked contracts, schema/example drift, and stale external versions. A
generated graph cannot infer that a component is correct, useful, accepted, or
safe.

## Assessment Lenses

Evaluate each stable unit from all applicable lenses:

1. responsibility cohesion and overlap;
2. consumer outcome and task fit;
3. architecture and composability;
4. interface, version, compatibility, and portability;
5. framework, team, and personal scope fit;
6. authority, security, privacy, and supply-chain provenance;
7. failure, recovery, idempotency, and settlement;
8. observability, evaluation, and falsifiability;
9. latency, context, tool-call, token, financial, and coordination cost;
10. documentation, discoverability, ownership, maintenance, and retirement.

Mandatory criteria are non-compensatory. A favorable comparative score cannot
offset a missing owner, unresolved authority, privacy breach, incompatible
schema, unverified source, or absent recovery path.

## Disposition Order

Use the smallest change that closes the evidenced gap:

1. `reuse_as_is` when responsibility and lifecycle fit;
2. `compose_existing` when registered units cover the outcome together;
3. `improve_existing` when one stable owner has a bounded gap;
4. adopt an external standard, skill, tool, or MCP surface after qualification;
5. wrap an admitted external capability with a local adapter;
6. create a report-only internal candidate only for a stable residual gap;
7. `retain_task_specific` when reuse value is not demonstrated;
8. `retire_or_supersede_candidate` when maintenance and coordination cost
   exceed accepted reuse value;
9. `require_context` when a mandatory fact is missing or conflicting.

`no_candidate` is evidence that no current reusable unit fits. It is not
permission to build automatically.

## External Capability Qualification

External discovery begins with owner or official sources. Registry presence,
popularity, agent recommendation, successful installation, or one passing
example is not trust or admission evidence.

### Skill Qualification

Record source, license, version, compatibility, trigger precision, instruction
scope, scripts, references, assets, declared tools, filesystem and network
effects, secret needs, deterministic validation, rollback, and update policy.
Audit instructions and executable helpers before use. Pin or digest the exact
accepted revision. A skill remains procedural guidance and cannot grant tools,
effects, authority, acceptance, or promotion.

### Tool And Adapter Qualification

Record exact capability, target identity, effect class, authority ceiling,
pre-read, approval, invocation schema, idempotency, timeout, retry, receipt,
post-read, failure taxonomy, compatibility, fallback, cost, and drift trigger.
Prefer an existing tool adapter over embedding provider behavior in loops or
agent profiles.

### MCP Qualification

Record protocol revision, transport, server and publisher identity, package or
endpoint provenance, advertised and permitted capabilities, tool/resource/
prompt schemas, authorization, credential custody, data disclosure, user
consent, write effects, read-back, cancellation, caching, version drift,
deprecation, outage fallback, and retirement. Treat discovery and execution as
separate decisions. A connection or `tools/list` response grants no effect.

### Build Decision

Build an internal skill when a stable procedure recurs across representative
contexts and has bounded inputs, outputs, failure behavior, and validation.
Build a deterministic tool when the repeated operation is locally owned and
mechanical enough to test. Build an MCP server only when multiple independent
consumers need a stable cross-runtime capability that a CLI or adapter cannot
adequately expose, and when authorization, operation, observability, version,
fallback, and retirement owners exist.

## Scope-Aware Operation

- Framework components own common semantics, ceilings, compatibility, and
  lifecycle. They contain no team queue, user identity, or live state.
- Team components inherit one framework parent and may narrow composition,
  tool/MCP allowlists, budgets, validation, escalation, and retention.
- Personal components are identity-free templates. Actual preferences and
  personal memory remain under `.collab/memory/**`; personal scope cannot widen
  team or framework authority.

Downward inheritance carries defaults and ceilings. Upward feedback carries
only sanitized, digest-bound observations. Child completion, validation, or
preference never mutates a parent automatically.

### Agent Subject Boundary

Material inspection, composition, or change of a high-level Component or
reusable Artifact uses `reusable-artifact-operation-request/v2`. The request
intersects, but does not replace, the effective Agent Agency, six-mode route,
native owner, runtime assignment, capability/effect admission, and Loop
lifecycle. It binds one outcome and output contract, exact candidates and
discovery bounds, success evidence, protected constraints, non-goals,
validation, and terminal evidence.

The Agent retains method choice, evidence-driven adaptation, attributable
dissent, and responsibility for its result. Scope expansion is allowed only
for a named unresolved fact that can materially change routing, delivery, or
acceptance and remains inside the declared relationship and context budgets.
An adjacent improvement is reported but not executed. A change to the
objective, native owner, artifact revision, public contract, consumer, effect,
route/topology, lifecycle, or protected constraint is signaled and returned to
the structural owner rather than silently absorbed.

Success evidence plus required validation is a stop condition, not an invitation
to optimize neighboring units. The operation record retains decision basis,
evidence, limitations, unresolved facts, and optional follow-up without storing
private reasoning or inferring acceptance.

## Observation And Metrics

Observe separate families rather than one universal reuse score:

- structure: classification, owner, reference, interface, version, and
  validation coverage;
- adoption: consideration, reuse-as-is, composition, improvement, external
  adoption, residual gap, and retirement dispositions;
- outcome: task success, first-pass validation, accepted outcome, rework, and
  time to first accepted result;
- operation: recovery success, handoff acceptance, capability drift, tool
  read-back, failure class, convergence, and settlement;
- experience: time to discovery, time to first success, satisfaction, and
  cognitive load;
- efficiency: latency, waits, tool calls, context, tokens, and cost only when
  the join to an accepted outcome is complete;
- guard metrics: unauthorized effects, privacy leakage, security findings,
  false positives, and false negatives.

Aggregate by component kind, scope, version, disposition, and bounded outcome
class. Do not use person, user, raw prompt, transcript, worker, Task, Run,
worktree, branch, or commit identity as metric dimensions.

## Lifecycle And Promotion

New cards, classifications, checks, external bindings, and metrics begin
`report_only`. Promotion requires:

1. exact owner, version, scope, and parent resolution;
2. migration or explicit grandfathering with expiry;
3. representative accepted uses across more than one context;
4. failure and recovery evidence;
5. deterministic and independent validation parity;
6. false-positive, false-negative, privacy, and security review;
7. compatibility, rollback, supersession, and retirement paths;
8. runtime projection parity when runtime enforcement is proposed;
9. independent owner acceptance and a separate lifecycle transition.

Promote workflow, loop, agent, skill, tool adapter, MCP binding, context,
memory, and checker independently. Success of one does not promote its
neighbors.

## Stop Conditions

Stop assessment, adoption, implementation, or promotion when:

- ownership, scope, authority, privacy, security, or source provenance is
  unavailable or conflicting;
- a proposed component duplicates an existing stable responsibility without a
  migration or supersession decision;
- an external capability cannot be pinned, bounded, observed, or rolled back;
- a tool effect cannot be reconciled safely;
- runtime-private material would enter tracked reusable source;
- metrics are being used to infer authority or individual performance;
- the same rejected fingerprint or unchanged blocker exhausts the bounded
  retry policy;
- current worktree ownership or governing revisions are unsettled.

## Related Governance

- [Workflow, Loop, And Agent Responsibility Governance](../../../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md)
- [Agent And Loop Extraction Governance](agent-loop-extraction-governance.md)
- [Pre-Route Workflow Resolution](../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
- [Knowledge Governance](../../../knowledge/governance/knowledge-governance.md)
- [Reusable Loop Package Lifecycle](./lifecycle/loop-package-lifecycle.md)
- [Composition Improvement Review](reusable-artifact-improvement-governance.md)
- [Engineering Decision Rubric Contract](../../assessment/engineering-evaluation/decision-rubric/contract.md)
- [Prompt Engineering Contract](../../execution-preparation/prompt-assistance/README.md)
- [Tool Adapter Contract](../../execution-preparation/tool-capability-resolution/tool-adapter/contract.md)
- [Working Memory Governance](../../execution-preparation/working-memory/governance.md)
- [Reusable Artifact Assessment Contract](./assessment/contract.md)
