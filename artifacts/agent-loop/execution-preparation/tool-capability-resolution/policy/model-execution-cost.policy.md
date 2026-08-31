# Model Execution Cost Policy Contract

## Purpose

This contract defines provider-neutral inputs, decisions, observations, and
budget outcomes for model cost routing. It complements the
[AI Execution Envelope Contract](../../../spec/ai-execution-envelope/contract-overview.md) without
granting capabilities or binding one provider.

## Recommended Shape

```ts
type ModelQualityClass = 'economy' | 'balanced' | 'frontier';
type CanonicalReasoningEffort = 'none' | 'low' | 'medium' | 'high' | 'xhigh' | 'max';
type ModelServiceClass = 'standard' | 'batch' | 'flex' | 'fast';
type CostValueClassification = 'exact' | 'estimated' | 'inferred' | 'unknown';

interface ModelWorkloadFacts {
  readonly workloadRef: string;
  readonly sliceRef: string;
  readonly assignmentRef?: string;
  readonly taskClass: string;
  readonly outputContractRef: string;
  readonly riskClass: 'low' | 'medium' | 'high' | 'critical';
  readonly uncertaintyClass: 'low' | 'medium' | 'high';
  readonly reversibility: 'reversible' | 'bounded' | 'irreversible';
  readonly expectedInputTokens: number;
  readonly expectedCachedInputTokens: number;
  readonly expectedCacheWriteTokens: number;
  readonly expectedOutputTokens: number;
  readonly contextClass: 'short' | 'long';
  readonly latencyClass: 'interactive' | 'normal' | 'deferred';
  readonly endpointRequirements: readonly string[];
  readonly toolRequirements: readonly string[];
  readonly modalityRequirements: readonly string[];
  readonly validationStrength: 'deterministic' | 'model_review' | 'human';
  readonly priorAttemptFingerprintRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
}

interface ModelCostEnvelope {
  readonly envelopeRef: string;
  readonly currency: 'USD';
  readonly maxEstimatedCostPerCall: number;
  readonly maxActualCostPerAssignment: number;
  readonly maxActualCostPerPhase: number;
  readonly maxAttempts: number;
  readonly maxAutomaticEscalations: 0 | 1;
  readonly allowedQualityClasses: readonly ModelQualityClass[];
  readonly allowedReasoningEfforts: readonly CanonicalReasoningEffort[];
  readonly allowedServiceClasses: readonly ModelServiceClass[];
  readonly warningThresholdRatio: number;
  readonly budgetOwner: string;
  readonly overrideAuthorityRef?: string;
}

interface ModelExecutionPolicyDecision {
  readonly contractVersion: 'model-execution-cost-policy/v1';
  readonly decisionRef: string;
  readonly workloadRef: string;
  readonly costEnvelopeRef: string;
  readonly providerCatalogRef: string;
  readonly pricingSnapshotRef: string;
  readonly providerId: string;
  readonly modelId: string;
  readonly qualityClass: ModelQualityClass;
  readonly canonicalReasoningEffort: CanonicalReasoningEffort;
  readonly surfaceReasoningPreset?: string;
  readonly surfaceCapabilitySnapshotRef?: string;
  readonly endpoint: string;
  readonly serviceClass: ModelServiceClass;
  readonly estimatedCost: number;
  readonly estimateClassification: Exclude<CostValueClassification, 'unknown'>;
  readonly reasonCodes: readonly string[];
  readonly rejectedCandidateRefs: readonly string[];
  readonly escalationPolicyRef: string;
  readonly authorityEffect: 'none';
}

interface ModelExecutionUsageObservation {
  readonly observationRef: string;
  readonly decisionRef: string;
  readonly assignmentRef: string;
  readonly requestedModelId: string;
  readonly returnedModelId: string;
  readonly inputTokens: number;
  readonly cachedInputTokens: number;
  readonly cacheWriteTokens: number;
  readonly outputTokens: number;
  readonly reasoningTokens?: number;
  readonly toolCost: number;
  readonly containerCost: number;
  readonly actualCost: number;
  readonly costClassification: CostValueClassification;
  readonly latencyMs: number;
  readonly attempt: number;
  readonly outputContractPassed: boolean;
  readonly validationRefs: readonly string[];
  readonly pricingSnapshotRef: string;
}

interface ModelCostOutcome {
  readonly outcomeRef: string;
  readonly decisionRef: string;
  readonly action:
    | 'accept'
    | 'deescalate_next'
    | 'escalate_once'
    | 'ask_human'
    | 'allow_degraded'
    | 'stop';
  readonly costPerSuccessfulTask?: number;
  readonly repeatedFailureFingerprint: boolean;
  readonly humanDecisionRef?: string;
  readonly evidenceRefs: readonly string[];
}
```

## Invariants

- model quality, reasoning effort, service class, and execution surface are
  separate fields;
- `authorityEffect` is always `none`;
- model, mode, role, workstream, provider, or price never supplies an authority
  ref;
- a surface-only reasoning preset requires a capability-snapshot ref and never
  replaces the canonical effort;
- every estimate names the provider and pricing snapshot used;
- `actualCost` is exact only when every priced component is reconciled;
- cost-per-success requires a passed output contract and validation gate;
- a failed or rejected contribution still counts toward phase/session cost;
- the same failure fingerprint cannot repeat under an unchanged strategy;
- automatic escalation is bounded to one per phase;
- hard budget, endpoint, context, modality, tool, safety, and role constraints
  remove a candidate before ranking;
- a user override may narrow the candidate set or approve a bounded budget
  increase but cannot widen capabilities.

## Cost Calculation

Use the rate unit and bracket from the selected snapshot:

```text
token cost
  = uncached input tokens * input rate
  + cached input tokens * cached-input rate
  + cache-write tokens * cache-write rate
  + output tokens * output rate

total execution cost
  = token cost + tool cost + container cost + other metered effects
```

Convert per-million-token rates before summation. Use the provider's long-
context rule for the entire request when its threshold is crossed. Keep
estimated and actual calculations separate and preserve the raw usage values.

## Candidate Ranking

Candidate ranking is constrained optimization, not a mode lookup:

1. filter incompatible candidates;
2. filter candidates outside role and budget bounds;
3. estimate complete phase cost, including required validation and allowed
   retry;
4. use accepted evaluation evidence to estimate success probability;
5. rank by expected cost per successful task;
6. apply latency and quality tie-breakers from the workload contract;
7. retain rejected candidates and reason codes.

When success probability is not calibrated, start from the conservative role
mapping in
[Model Cost Routing Governance](../../../../loop-architecture/components/execution-routing/policies/model-cost-routing-governance.md) and
keep the selection report-only until shadow evidence exists.

## Runtime Persistence

Canonical session events store refs and value-safe numeric usage. Projections
may summarize assignment, phase, and session totals. Do not store credentials,
raw private prompts, private reasoning, replayable authority, or full provider
responses in a general cost record.

An old decision always retains the exact catalog and price revision used. A
catalog refresh does not rewrite historical cost decisions.

## Provider References

- [Model Execution Policy Catalog](./model-execution.policy.json)
- [OpenAI GPT-5.6 Provider Catalog](../../../../external/model-provider/openai-gpt-5-6/provider-catalog.json)
