# Agent Composition Binding Contract

## Purpose

This contract defines the provider-neutral `agentComposition` section used by
loop packages. It connects framework responsibility classes, reusable project
profiles, loop-local profiles and runtime assignments.

## Recommended Shape

```ts
type AgentSourceLayer =
  | 'framework_default'
  | 'project_profile'
  | 'loop_local'
  | 'user_runtime_selection';

type AgentActivation = 'fixed' | 'conditional' | 'dynamic';

interface LoopAgentBinding {
  readonly agentId: string;
  readonly responsibilityClass:
    | 'orchestrator'
    | 'domain_lead'
    | 'builder'
    | 'validator'
    | 'integration_owner'
    | 'specialist'
    | 'qualification_issuer'
    | 'governance_steward';
  readonly sourceLayer: AgentSourceLayer;
  readonly profileRef?: string;
  readonly synthesisMode?: 'registered_profile' | 'dynamic_blueprint_required';
  readonly personaRef?: string;
  readonly instructionContractRef?: string;
  readonly knowledgeUseContractRef?: string;
  readonly decisionPolicyRef?: string;
  readonly dynamicBlueprintPolicyRef?: string;
  readonly authorityPolicyRef?: string;
  readonly authorityPolicyDigest?: string;
  readonly delegationEvidenceRef?: string;
  readonly activation: AgentActivation;
  readonly authorityMode: string;
  readonly outcomeContract: string;
  readonly outputContract: string;
  readonly parentAgentId?: string;
  readonly validatorAgentId?: string;
  readonly decisionScopes: readonly string[];
  readonly nonAuthority: readonly string[];
  readonly delegationPolicy: {
    readonly allowed: boolean;
    readonly maxDepth: number;
    readonly maxChildren: number;
    readonly selfClaim: 'forbidden' | 'ready_unclaimed_only';
  };
  readonly commitBoundary: 'none' | 'assignment' | 'subtree' | 'integration';
  readonly escalationTriggers: readonly string[];
}

interface LoopAgentComposition {
  readonly frameworkCatalogRef: string;
  readonly projectAuthorityMapRef: string;
  readonly contractMergeOrder: readonly AgentSourceLayer[];
  readonly coordinatorMode: 'local_owner' | 'coordination_and_integration' | 'coordination_only';
  readonly projectSources: readonly string[];
  readonly bindings: readonly LoopAgentBinding[];
  readonly humanGates: readonly string[];
  readonly unresolvedPolicy: 'stop_dispatch_and_return_to_pre_route_resolution';
}
```

## Binding Rules

- `fixedAgents` is a compatibility index only. Every fixed id must resolve to
  one `activation: fixed` binding.
- A `project_profile` binding references an entry in
  `artifacts/agents/agent-authority-map.json`.
- A `loop_local` binding references the current loop package's `agents/`
  directory.
- A `framework_default` binding may omit `profileRef`; the responsibility
  catalog supplies the default envelope.
- A `user_runtime_selection` is recorded only in the resolved run projection,
  never as a reusable provider binding in `loop.yaml`.
- Child delegation is disabled unless depth, child count, self-claim policy,
  output contracts and claims can be enforced.
- A validator must remain independent from the output it accepts unless the
  readiness contract explicitly records a low-risk exception.
- `canonical_lifecycle_divergence` selects only one recovery action from the
  lifecycle-ledger reconciliation contract. Resolving it does not grant source,
  commit, ownership, completion, or successor-dispatch authority.
- Local acceptance and final integration are separate transitions.
- `handoff_acceptance`, `ownership_transfer`, and `final_integration` are
  separate decision scopes. A binding that owns one does not inherit another.
- Reusable bindings contain policy refs, not run ids, event ids, live digests,
  lease state, or other runtime event values.
- Persona, instructions, knowledge use, and decision policy are independent
  bindings and never widen authority, decision scopes, claims, tools, writes,
  delegation, commit, or integration boundaries.
- `activation` controls when a binding is selected; it does not mean the profile
  was synthesized. A binding not resolved from a registered profile uses
  `synthesisMode: dynamic_blueprint_required`, a dynamic-blueprint policy ref,
  and a recorded registered-profile coverage check before assignment.
- A dynamic blueprint inherits one responsibility class and the resolved
  authority intersection. Task-local fields may narrow that intersection only.
- `qualification_issuance` requires a registered project profile, a current
  external authority-policy ref and digest, and a separate issuer assignment.
  It cannot be synthesized dynamically or granted by the coordinator.
- `bounded_risk_acceptance` requires a registered project profile and current
  external delegation evidence naming the exact subject, delegator, delegate,
  maximum envelope and expiry. It cannot be selected by user override.
- Orca Run, Task, Dispatch and `worker_done` refs are execution provenance.
  They never satisfy qualification, review, phase-acceptance or residual-risk
  decision scopes.
- An assurance assignment records its authority-policy or delegation refs and
  the exact receipt refs it consumes or emits. Missing, stale or drifted refs
  close the decision gate rather than falling back to coordinator judgment.

## Profile Formats

Existing project and loop-local profile shapes may coexist during migration:

- project profiles use the nested `role` contract defined by
  [Reusable Agent Artifact Specification](../../agents/spec/README.md);
- loop-local profiles may use `harness-agent/v1` with `roleRef`, capabilities
  and communication fields.

The loop binding normalizes both formats into one responsibility and authority
contract. Do not make format differences visible to runtime assignments.

## Runtime Projection

The resolved assignment records:

- composition and binding refs;
- selected profile chain and user runtime selection ref;
- fields narrowed at each layer;
- parent, validator and child assignment refs;
- context-capsule requirement refs and the accepted capsule revision/digest;
- communication-policy and handoff-policy refs;
- claims, published output, decision, validation, handoff acceptance,
  ownership transfer and commit refs;
- unresolved or escalated authority fields.
- authority-policy, delegation, eligibility, review and governance receipt refs
  for assurance assignments, including exact subject digests and expiry;
- resolved persona, instruction, knowledge-use, and decision-policy refs and
  revisions;
- for dynamic synthesis, the exact blueprint ref/digest, coverage-gap
  evidence, expiry, validator, and promotion disposition.

Runtime identity proves who executed the assignment. The composition proves
what that assignment was allowed and required to own.

An effective AI execution envelope may reference the resolved composition and
its assignments. The composition does not select an AI execution mode, and the
mode does not widen a binding. Add a runtime `executionEnvelopeRef` only after
the versioned envelope contract is implemented and parity-checked; until then,
the catalog relationship is report-only.
