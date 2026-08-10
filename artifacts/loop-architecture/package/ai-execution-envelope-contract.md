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

## Catalog References

- [AI Execution Mode Catalog](ai-execution-mode-catalog.json)
- [Runtime Capability Catalog](runtime-capability-catalog.json)
- [Runtime Evidence Policy Catalog](runtime-evidence-policy-catalog.json)
- [Model Execution Cost Policy Contract](model-execution-cost-policy-contract.md)
- [Model Execution Policy Catalog](model-execution-policy-catalog.json)
- [Agent Composition Binding Contract](agent-composition-binding-contract.md)
- [Loop Phase Workflow Candidate](loop-phase-workflow-candidate.md)

## Runtime Parity

The runtime implementation must expose a versioned projection that can be
checked against this contract. Parity evidence must cover:

- every mode and allowed transition;
- every effective capability decision and hard-safety floor;
- mode, purpose, coordinator, pattern, and execution-surface separation;
- evidence tier derivation and additive capability requirements;
- degraded, blocked, approval, and context-request outcomes;
- session binding, lifecycle continuation, and control operations;
- model/effort/provider independence, cost estimates, actual usage,
  escalation, and cost-per-success observations;
- value-safe observation without authority material.

Until parity is accepted, the catalog remains report-only and the current
runtime behavior remains authoritative.
