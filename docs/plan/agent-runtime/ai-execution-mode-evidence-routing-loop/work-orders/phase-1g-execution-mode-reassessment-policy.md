# Phase 1G Execution-Mode Reassessment Policy Work Order

## Status And Authority

- Status: `candidate_awaiting_fresh_immutable_e4`
- Candidate id: `phase1g-execution-mode-reassessment-policy`
- Governing decision:
  [Six-Mode Consistent Escalation Restart](../decisions/six-mode-consistent-escalation-restart.md)
- Readiness:
  [Phase 1G Readiness](../readiness/phase-1g-readiness.md)
- Execution profile: [Private Pure-Domain Policy V1](../profiles/private-pure-domain-policy-v1.md),
  digest `sha256:c0104282b45aa802d9dbea9407de03ceeaab58e628919feaaaa776021f20ceec`,
  instance `issue42.phase1g`, overrides `none`
- Shared claim: `domain/execution-routing/index.ts` follows the released Phase
  1F claim; no parallel writer is permitted
- Semantic dependency: delivered Phase 1B operating-shape selection
- Delivery-order dependency: Phase 1F capability-owner and hard-safety policy
- Required evidence tier: `E4`
- Implementation authority: `none`

This work order freezes a private zero-effect policy only. Phase 1F precedes it
in delivery, but capability, hard-safety, budget, cancellation, and session
authority decisions are not inputs to this policy. They are composed later by
an application transition-readiness use case and cannot change its observed
mode target.

## Complete Profile Instance Resolution

- Exact instance prefixes: composition `issue42.phase1g.composition`, binding
  `issue42.phase1g.binding`, assignment `issue42.phase1g.assignment`, capsule
  `issue42.phase1g.capsule`, A2A `issue42.phase1g.a2a`, handoff
  `issue42.phase1g.handoff`, claim `issue42.phase1g.claim`, checkpoint
  `issue42.phase1g.checkpoint`, metric `issue42.phase1g.metric`, recovery
  `issue42.phase1g.recovery`, and delivery `issue42.phase1g.delivery`.
- Exact composition ref:
  `issue42.phase1g.composition.pipeline-generator-validator-v1`.
- Binding, assignment, and capsule refs use the exact role suffixes
  `context-curator`, `generator`, `validator`, and `integration-owner` under
  their respective prefixes. The role profile refs, in that order, are
  `artifacts/agents/agent-operation/agents/context-curator.yaml`,
  `artifacts/agents/engineering/agents/bounded-source-implementer.yaml`,
  `artifacts/agents/engineering/agents/quality-reviewer.yaml`, and
  `artifacts/agents/engineering/agents/bounded-integration-owner.yaml`.
- A2A refs use the profile's exact edge suffixes `curate`,
  `curator-generator`, `generator-validator`, `validator-correction`,
  `validator-integration`, `context-request`, and `delivery`; handoff refs use
  the applicable profile handoff edge suffix under the handoff prefix.
- Claims bind only `reassessment-policy`, `execution-routing-index`,
  `focused-test`, and their atomic `source-bundle`. Checkpoint, metric,
  recovery, and delivery refs use their profile-defined keys under the exact
  prefixes above; live instances are materialized only after activation.
- Unchanged baseline refs are the profile ref/digest above,
  `delivery/phase-1b-operating-shape-selection-policy-delivery.md`, the Phase
  1F readiness/delivery chain, and the accepted repository validation ladder.
  Profile overrides are exactly `none`.
- Immutable documentation publication revision, exact Phase 1F delivery
  commit/clean-child base, fresh candidate revision, and their derived live
  assignment, capsule, claim, and checkpoint refs are `pending`; none is
  guessed or pre-created in source-controlled documentation.

This narrowly exceeds the profile's default compact work-order line budget
only to close the independently required instance-resolution and unresolved
mapping fields; it does not restate shared schemas or grant authority.

## Exact Input Contract

The top-level input contains exactly:

```ts
interface ExecutionModeReassessmentInput {
  readonly checkpointKind: 'initial' | 'active_checkpoint' | 'session_resume';
  readonly currentMode?: RoutingExecutionMode;
  readonly operatingShapeSelection: OperatingShapeSelection;
  readonly checkpointRef: string;
  readonly sessionContext?: {
    readonly sessionRef: string;
    readonly expectedRevision: number;
    readonly requestedAction: SessionControlAction;
    readonly lifecycleStatus: 'active' | 'paused' | 'terminal';
    readonly suspendedPrimaryMode?: PrimaryExecutionMode;
    readonly evidenceRefs: readonly string[];
  };
}
```

- `initial` forbids `currentMode` and accepts `sessionContext` only when the
  operating-shape candidate is `session_control`; that session case requires
  session context and forbids `suspendedPrimaryMode`.
- `active_checkpoint` requires `currentMode` and forbids an implicit resume.
  Entry from a primary mode requires session context and forbids input
  `suspendedPrimaryMode`; the policy derives it from `currentMode`.
- `session_resume` requires current `session_control`, action `resume`, a
  non-terminal lifecycle, `suspendedPrimaryMode`, and a resolved
  `session_control` operating-shape selection used only as control-action
  validation evidence.
- All refs are non-empty, bounded, value-safe evidence identifiers. The policy
  rejects extra fields, accessors, symbols, custom prototypes, cycles, sparse
  arrays, replayable authority material, and over-bounds input.
- `OperatingShapeSelection` is consumed unchanged. The policy does not parse
  raw prompts or reconstruct missing selection evidence.

## Exact Decision Contract

The output is the following discriminated union. Each variant rejects every
field not shown for that variant; the implementation does not rely on
TypeScript excess-property checks alone.

```ts
interface DecisionBase<Status extends string, Code extends string> {
  readonly status: Status;
  readonly checkpointRef: string;
  readonly policyCode: Code;
  readonly selectionEvidenceRefs: readonly string[];
  readonly authorityEffect: 'none';
  readonly runtimeEffect: 'none';
}

type ExecutionModeReassessmentDecision =
  | (DecisionBase<'initial', 'initial_mode_selected'> & {
      readonly observedTargetMode: PrimaryExecutionMode;
      readonly nextMode: PrimaryExecutionMode;
    })
  | (DecisionBase<'initial', 'initial_mode_selected'> & {
      readonly observedTargetMode: 'session_control';
      readonly nextMode: 'session_control';
      readonly sessionRef: string;
      readonly expectedRevision: number;
    })
  | (DecisionBase<'stay', 'current_mode_sufficient'> & {
      readonly currentMode: PrimaryExecutionMode;
      readonly observedTargetMode: PrimaryExecutionMode;
    })
  | (DecisionBase<'stay', 'session_control_stay'> & {
      readonly currentMode: 'session_control';
      readonly observedTargetMode: 'session_control';
      readonly sessionRef: string;
      readonly expectedRevision: number;
    })
  | (DecisionBase<'promote', 'adjacent_promotion_required'> & {
      readonly currentMode: PrimaryExecutionMode;
      readonly observedTargetMode: PrimaryExecutionMode;
      readonly nextMode: PrimaryExecutionMode;
    })
  | (DecisionBase<'enter_session_control', 'session_control_entry_required'> & {
      readonly currentMode: PrimaryExecutionMode;
      readonly observedTargetMode: 'session_control';
      readonly nextMode: 'session_control';
      readonly sessionRef: string;
      readonly expectedRevision: number;
      readonly suspendedPrimaryMode: PrimaryExecutionMode;
    })
  | (DecisionBase<'resume', 'session_resume_required'> & {
      readonly currentMode: 'session_control';
      readonly resumeTargetMode: PrimaryExecutionMode;
      readonly sessionRef: string;
      readonly expectedRevision: number;
    })
  | (DecisionBase<
      'unresolved',
      | 'operating_shape_unresolved'
      | 'session_context_required'
      | 'session_terminal'
      | 'session_resume_checkpoint_required'
      | 'session_resume_target_required'
    > & {
      readonly missingContextKinds: readonly ReassessmentMissingContextKind[];
    });
```

`ReassessmentMissingContextKind` is the existing
`OperatingShapeMissingContextKind` plus exactly `session_context`,
`session_resume_checkpoint`, `session_resume_target`, and
`session_nonterminal`. Phase 1G emits no required-action refs because its input
does not contain them. The R5 application transition-readiness result adds
owner-sourced action refs without modifying this mode decision.

### Closed Unresolved Mapping And Precedence

The first applicable rule wins; kinds are sorted and duplicate-free, and kinds
from later rules are never unioned into the result.

| Precedence | Exact `policyCode`                   | Exact `missingContextKinds`                                      |
| ---------- | ------------------------------------ | ---------------------------------------------------------------- |
| 1          | `session_context_required`           | `['session_context']`                                            |
| 2          | `session_terminal`                   | `['session_nonterminal']`                                        |
| 3          | `session_resume_checkpoint_required` | `['session_resume_checkpoint']`                                  |
| 4          | `session_resume_target_required`     | `['session_resume_target']`                                      |
| 5          | `operating_shape_unresolved`         | the exact upstream `OperatingShapeSelection.missingContextKinds` |

Missing required session context is evaluated before lifecycle; once context
exists, terminal lifecycle wins over action, checkpoint, target, and upstream
unresolved state. A non-terminal session missing the explicit resume
checkpoint precedes a missing suspended resume target. Upstream unresolved is
last and preserves only upstream `OperatingShapeMissingContextKind` members.
Malformed material throws before this decision precedence and never produces
an unresolved variant.

## No Private-Reasoning Persistence Contract

Phase 1G receives normalized operating-shape facts only. Raw request content
may be classified by an upstream owner, but it is not forwarded into this
policy or copied into its decision. The exact input/output validators reject
additional properties including `reason`, `reasons`, `rationale`, `analysis`,
`thinking`, `chainOfThought`, `prompt`, `promptExcerpt`, `modelOutput`,
`rawEvidence`, and `content` at any decision boundary.

`policyCode` and `missingContextKinds` are closed enums, not bounded prose.
`selectionEvidenceRefs` are opaque, value-safe references and may not contain
source excerpts. Typed blocking errors expose only their closed error code and
never echo rejected values. Logs, traces, tests, and validation reports must
not interpolate the rejected material.

Phase 1G itself has no persistence. The later Gateway shadow adapter may store
only an exact allowlisted projection of the accepted union plus correlation and
policy-version refs. Its schema forbids raw request content, model output,
private reasoning, free-form explanation, and provider reasoning tokens. A
human-readable explanation, when needed at a UI boundary, is generated from a
localized `policyCode` mapping and is never written back as canonical evidence.

## Deterministic Rules

The primary order is `communication -> investigation -> single_task -> loop ->
orchestration`.

1. A resolved `initial` checkpoint selects its candidate directly. A
   `session_control` initial result requires session context and forbids an
   input suspended primary mode.
2. Equal or weaker primary observations preserve the current primary mode;
   the policy does not demote an active run.
3. A stronger primary observation records the final observed target but
   returns only the next adjacent primary mode.
4. A primary mode enters `session_control` only for a resolved session-control
   observation with its required session facts. Input
   `suspendedPrimaryMode` is forbidden; the output derives it from and requires
   it to equal the current primary mode.
5. `session_control -> session_control` is `stay`. At an `active_checkpoint`,
   a primary operating-shape observation while current mode is
   `session_control` is unresolved with `session_resume_checkpoint`; it never
   implies resume and uses `session_resume_checkpoint_required`.
6. Resume uses the operating-shape selection only to validate the explicit
   control action. The result forbids `observedTargetMode` and `nextMode` and
   restores only the separately named, validated `resumeTargetMode` from the
   suspended primary mode.
   Terminal lifecycle takes precedence over every action, returns unresolved
   `session_terminal`, and forbids session, target, current-mode, and next-mode
   output fields. For non-terminal current `session_control`, every non-resume
   action is `stay`; the lifecycle owner decides its effect. A missing
   suspended mode is unresolved and never becomes resume.
7. An unresolved operating-shape selection remains unresolved. The policy
   preserves its missing-context kinds and evidence and never fabricates a
   target.

`selectionEvidenceRefs` is the sorted, duplicate-free union of all candidate
evidence in `OperatingShapeSelection` and, only when used, session evidence. It
never includes `checkpointRef`, raw content, rejected values, or unsupplied
owner evidence.

Outputs are deeply frozen, deterministic, repeatable, input-preserving, and
non-mutating. Malformed material throws a typed blocking error without partial
output.

## Catalog And Compatibility Boundary

The report-only catalog v1 and existing runtime transition parity permit some
multi-rank direct transitions. Phase 1G intentionally does not claim parity
with those transition targets. The discrepancy is a retained activation
blocker until a separate catalog v2 slice distinguishes initial selection,
active adjacent promotion, and session-control transitions.

Legacy Gateway routes are not canonical effective modes. No route projection,
public runtime projection, Gateway selector, mismatch classifier, export,
provider, or composition change is allowed here.

## Exact Source And Validation Scope

Only a future accepted generator may modify:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/execution-mode-reassessment-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-execution-mode-reassessment-policy.test.ts
```

All other source, tests, public entries, catalogs, fixtures, application,
adapters, composition, persistence, schemas, Gateway, Conversation, socket,
CLI, and UI are read-only. A fourth path returns to readiness.

Focused tests cover all six direct initial selections; each primary adjacent
promotion; multi-rank targets; stay without demotion; entry, stay, valid
resume, invalid resume, terminal, cancel, and archive session cases;
`currentMode: session_control` without session context resolving to
`session_context_required`; unresolved preservation; exact field presence;
stable codes; adversarial material; determinism; deep freeze; repeatability;
and non-mutation. Negative tests inject every forbidden private-reasoning key,
verify exact-shape rejection without value echo, and prove the policy decision
contains only its allowlisted fields. Recorder snapshot proof is deferred to
R6 and cannot widen this three-file slice.

## Stop And Completion

Stop on missing fresh immutable E4, a fourth path, catalog parity claims,
non-adjacent active promotion, implicit resume, terminal resume, authority or
budget input, free-form reason, mutable output, public/runtime effect,
dependent validation, or failed accepted checks.

Completion requires immutable publication, fresh E4, explicit activation,
refactor-skilled bounded generation, independent validation, no-content-edit
integration, checks, commit, delivery, and release. None exists yet.
