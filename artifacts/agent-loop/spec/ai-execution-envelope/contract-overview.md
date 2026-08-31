# AI Execution Envelope Contract

## Purpose

This contract defines the provider-neutral structured result of AI execution
selection. It connects a request purpose to mode, capabilities, evidence,
agent composition, workflow architecture, provenance, and session binding
without making any of those fields an authority grant.

## Recommended Shape

```ts
type AIExecutionMode =
  | 'communication'
  | 'investigation'
  | 'single_task'
  | 'loop'
  | 'orchestration'
  | 'session_control';

type AIWorkPurpose =
  | 'explain'
  | 'research'
  | 'diagnose'
  | 'plan'
  | 'design'
  | 'implement'
  | 'refactor'
  | 'validate'
  | 'integrate'
  | 'monitor'
  | 'recover'
  | 'deliver';

type CapabilityDecision =
  | 'allow'
  | 'allow_degraded'
  | 'require_context'
  | 'require_approval'
  | 'block';

interface EffectiveCapabilityDecision {
  readonly capabilityId: string;
  readonly decision: CapabilityDecision;
  readonly policyRef: string;
  readonly authorityRef?: string;
  readonly evidenceRequirementRefs: readonly string[];
  readonly requiredActions: readonly string[];
  readonly expiresAt?: string;
}

interface RuntimeEvidenceRequirement {
  readonly evidenceKind: string;
  readonly tierRef: string;
  readonly producerBindingRef?: string;
  readonly verifierBindingRef?: string;
  readonly acceptanceOwner: string;
  readonly classification: string;
  readonly durability: string;
  readonly freshnessPolicyRef?: string;
  readonly requiredBefore: string;
}

interface ModelExecutionPolicyDecision {
  readonly decisionRef: string;
  readonly workloadRef: string;
  readonly costEnvelopeRef: string;
  readonly providerCatalogRef: string;
  readonly pricingSnapshotRef: string;
  readonly providerId: string;
  readonly modelId: string;
  readonly qualityClass: 'economy' | 'balanced' | 'frontier';
  readonly canonicalReasoningEffort: 'none' | 'low' | 'medium' | 'high' | 'xhigh' | 'max';
  readonly surfaceReasoningPreset?: string;
  readonly surfaceCapabilitySnapshotRef?: string;
  readonly endpoint: string;
  readonly serviceClass: 'standard' | 'batch' | 'flex' | 'fast';
  readonly estimatedCost: number;
  readonly escalationPolicyRef: string;
  readonly authorityEffect: 'none';
}

interface EffectiveAIExecutionEnvelope {
  readonly schemaVersion: number;
  readonly catalogVersion: number;
  readonly envelopeId: string;
  readonly sessionId: string;
  readonly requestRef: string;
  readonly mode: AIExecutionMode;
  readonly purpose: AIWorkPurpose;
  readonly policyTier: string;
  readonly workstreams: readonly string[];
  readonly coordinatorMode: 'local_owner' | 'coordination_and_integration' | 'coordination_only';
  readonly patternStack: readonly string[];
  readonly executionSurface: 'local_coordinator_only' | 'codex_subagent' | 'orca_orchestration';
  readonly capabilityDecisions: readonly EffectiveCapabilityDecision[];
  readonly evidenceRequirements: readonly RuntimeEvidenceRequirement[];
  readonly compositionRef?: string;
  readonly assignmentRefs: readonly string[];
  readonly ownershipClaimRefs: readonly string[];
  readonly validationPolicyRef: string;
  readonly budgetPolicyRef: string;
  readonly modelExecutionDecisions: readonly ModelExecutionPolicyDecision[];
  readonly contextToolMemoryBindingRef?: string;
  readonly contextToolMemoryBindingDigest?: string;
  readonly lastLoopStepReceiptRef?: string;
  readonly humanGates: readonly string[];
  readonly selectionEvidenceRefs: readonly string[];
  readonly rejectedCandidateRefs: readonly string[];
  readonly narrowedFields: readonly string[];
  readonly degraded: boolean;
  readonly requiredActions: readonly string[];
  readonly unresolvedPolicy:
    | 'require_context'
    | 'allow_degraded'
    | 'require_approval'
    | 'rescope'
    | 'block';
  readonly resolvedAt: string;
}
```

## Invariants

- `mode` describes participation shape, not authority.
- `purpose` and `workstreams` describe outcome and specialty, not topology.
- `coordinatorMode` must agree with the resolved agent bindings and commit
  boundaries.
- `patternStack` must resolve through registered or declared delivery adapters.
- `executionSurface` records provenance and does not select the mode.
- every requested effect has one explicit capability decision;
- `authorityRef` is required only when the capability owner requires positive
  authority and must never be reconstructed from another field;
- evidence requirements are derived from the mode tier plus capability, risk,
  validation, aggregation, and delivery needs;
- every model-backed assignment has one compatible model execution decision
  whose `authorityEffect` is `none`;
- model quality, reasoning, service class, execution surface, and capability
  authority remain independent;
- a surface-specific reasoning preset requires a capability snapshot and must
  not replace the canonical effort;
- user or personal runtime selection may only add `narrowedFields`;
- every material non-communication execution must bind its selected context,
  tool policy, and memory cursor through one digest-bound
  `context-tool-memory-binding/v1` before its first material tool call;
- a binding and each `loop-step-receipt/v1` are evidence only, have
  `authorityEffect: none`, and cannot replace capability, ownership, approval,
  acceptance, or settlement decisions;
- `degraded: true` requires non-empty `requiredActions` and forbids a full
  completion claim;
- unresolved references stop or degrade execution according to
  `unresolvedPolicy`.

## Candidate And Effective State

Keep recommendation and enforcement distinct:

```text
candidate envelope
  -> deterministic policy evaluation
  -> readiness and composition resolution
  -> effective envelope
  -> runtime materialization
  -> observation and delivery evidence
```

A candidate may be produced by rules or AI reasoning. An effective envelope
exists only after owner policies, required context, composition, evidence, and
human gates have resolved. A materialized envelope additionally has session,
assignment, and claim refs.

## Context, Tool, And Memory Join

Context, tools, and memory remain separately owned mechanisms. The execution
envelope joins their current projections for one consumer and revision; it does
not create a second source of truth.

| Concern                       | Authoritative owner                                                                                                        | Binding responsibility                                                                                   | Reassessment point                                                          |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| reusable claims and omissions | knowledge projection and execution-context contracts                                                                       | bind the selected inventory, digests, budget, conflicts, unknowns, freshness, and invalidation triggers  | objective, target revision, owner fact, or context-budget change            |
| tool access and effects       | tool context, adapter manifest, operation binding, capability, authority, and effect contracts                             | bind only selected tool refs and pre/post-read, idempotency, approval, target, and fallback requirements | before each material call and after an unknown or conflicting result        |
| working and session memory    | runtime work-session ledger and checkpoint contracts                                                                       | bind the session, run, assignment, event cursor, and checkpoint/handoff/recovery policies                | after each durable event and before checkpoint, handoff, recovery, or close |
| reusable semantic memory      | artifact-knowledge publication contract                                                                                    | retain a sourced candidate until validation and owner publication accept it                              | after validation; never directly from raw model output                      |
| procedural memory             | source-managed instruction or [prompt-engineering contract](../../execution-preparation/prompt-assistance/README.md) owner | retain a sourced candidate until its owner admits and publishes it                                       | after instruction-admission review; never through the session ledger alone  |

The minimum loop cycle is:

```text
resolve objective and six-mode decision
  -> assemble knowledge projection and execution context
  -> bind tool context, capability/effect constraints, and memory cursor
  -> precheck exact operation and target
  -> execute and capture operation/post-read receipts
  -> reassemble or invalidate context from observed facts
  -> append session events and classify memory write candidates
  -> validate, checkpoint/handoff/recover, or continue
```

At every boundary, preserve conflicts and unknowns. Compression and context
editing must identify their transformations and omissions. A tool result may
update context only as a sourced observation; it becomes durable episodic
memory through the canonical session ledger and becomes reusable semantic or
procedural memory only after the destination owner's validation and admission.

The support contracts are closed, portable, report-only artifacts:

- [Context Tool Memory Binding Schema](./schemas/context-tool-memory-binding.schema.json)
- [Loop Step Receipt Schema](./schemas/loop-step-receipt.schema.json)
- [Binding Example](./examples/context-tool-memory-binding.example.json)
- [Receipt Example](./examples/loop-step-receipt.example.json)

Validate a binding and receipt together with:

```bash
python3 artifacts/agent-loop/spec/ai-execution-envelope/scripts/check_context_tool_memory_binding.py \
  --binding <binding.json> \
  --receipt <receipt.json>
```

The checker verifies claim-accounting, token budget, mutating-tool safeguards,
memory-class destinations, reusable-memory admission, context invalidation,
cross-document identity/cursor/digest joins, portable-content exclusions, and
canonical integrity. Passing the check has no authority or acceptance effect.

## Catalog References

- [AI Execution Mode Policy](../../../loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode.policy.json)
- [Runtime Capability Catalog](../../execution-preparation/tool-capability-resolution/policy/runtime-capability.policy.json)
- [Runtime Evidence Policy Catalog](../../observation/reasoning-evidence-retention/policy/runtime-evidence.policy.json)
- [Model Execution Cost Policy Contract](../../execution-preparation/tool-capability-resolution/policy/model-execution-cost.policy.md)
- [Model Execution Policy Catalog](../../execution-preparation/tool-capability-resolution/policy/model-execution.policy.json)
- [Agent Composition Binding Contract](../../../agents/spec/agent-composition-binding-contract.md)
- [Phase Workflow Composition Contract](../../../workflows/spec/phase-workflow-composition/contract.md)

## Runtime Parity

The runtime implementation must expose a versioned projection that can be
checked against this contract. Parity evidence must cover:

- every mode and allowed transition;
- every effective capability decision and hard-safety floor;
- mode, purpose, coordinator, pattern, and execution-surface separation;
- evidence tier derivation and additive capability requirements;
- degraded, blocked, approval, and context-request outcomes;
- session binding, lifecycle continuation, and control operations;
- exact context projection, tool-policy, session-cursor, and loop-step joins;
- context compression/reassembly accounting and invalidation behavior;
- observed tool-result to session-event to validated reusable-memory lineage;
- model/effort/provider independence, cost estimates, actual usage,
  escalation, and cost-per-success observations;
- value-safe observation without authority material.

Until parity is accepted, the catalog remains report-only and the current
runtime behavior remains authoritative.
