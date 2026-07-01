import { describe, expect, it } from 'vitest';
import {
  Decision,
  DefaultGateFactory,
  DefaultGateMaterialPreparation,
  DefaultGateProgressPolicy,
  Gate,
  GateGuardrailDecisionPosture,
  GateGuardrailMaterial,
  GateMaterialRef,
  PolicyHookCatalog,
  PolicyHookDispatch,
  PolicyHookDispatchEvent,
  PolicyHookDecision,
  Requirement,
  RequirementFulfillmentSet,
  RequirementRef,
  Revision,
  Score,
  Signal,
} from '../domain/decision-gate/index.js';
import {
  ExecutionConfidenceGateMaterial,
  type ExecutionConfidenceReport,
} from '../domain/confidence/index.js';

describe('Gate', () => {
  it('describes score threshold assessment as a reusable value object', () => {
    const score = Score.of({
      value: 0.42,
      threshold: 0.7,
    });

    expect(score.assessment().snapshot()).toEqual({
      value: 0.42,
      threshold: 0.7,
      thresholdDefined: true,
      belowThreshold: true,
    });
    expect(score.isBelowThreshold()).toBe(true);
  });

  it('describes decision effect as a reusable governance value object', () => {
    const requirementRef = RequirementRef.of('negotiation-1');
    const decision = Decision.needsNegotiation(requirementRef);
    const effect = decision.effect();

    expect(effect.canProceed()).toBe(false);
    expect(effect.blocks()).toBe(false);
    expect(effect.requiresApproval()).toBe(false);
    expect(effect.requiresReview()).toBe(false);
    expect(effect.requiresNegotiation()).toBe(true);
    expect(effect.requiresRevision()).toBe(false);
    expect(effect.summary()).toBe('Gate requires negotiation.');
    expect(effect.snapshot()).toEqual({
      kind: 'needs_negotiation',
      summary: 'Gate requires negotiation.',
      canProceed: false,
      blocks: false,
      requiresApproval: false,
      requiresReview: false,
      requiresNegotiation: true,
      requiresRevision: false,
    });
    expect(decision.requiresNegotiation()).toBe(true);
  });

  it('describes requirement fulfillment as a reusable value object', () => {
    const requirement = Requirement.of({
      id: 'approval-1',
      kind: 'approval',
      summary: 'Approval is required.',
    });

    expect(requirement.fulfillment().snapshot()).toEqual({
      summary: 'Approval is required.',
      blocking: true,
      satisfied: false,
      openBlocking: true,
    });
    expect(requirement.blocks()).toBe(true);
    expect(requirement.isSatisfied()).toBe(false);

    requirement.satisfy();

    expect(requirement.fulfillment().snapshot()).toEqual({
      summary: 'Approval is required.',
      blocking: true,
      satisfied: true,
      openBlocking: false,
    });
  });

  it('describes requirement fulfillment sets as reusable gate material', () => {
    const approval = Requirement.of({
      id: 'approval-1',
      kind: 'approval',
      summary: 'Approval is required.',
    });
    const review = Requirement.of({
      id: 'review-1',
      kind: 'review',
      summary: 'Review is complete.',
    });
    review.satisfy();
    const snapshots = [
      approval.snapshot(),
      review.snapshot(),
    ] as Array<ReturnType<Requirement['snapshot']>>;
    const set = RequirementFulfillmentSet.fromSnapshots(snapshots);

    snapshots[0] = {
      ...snapshots[0]!,
      summary: 'mutated',
    };

    expect(set.hasOpenBlockingRequirement()).toBe(true);
    expect(set.openBlockingCount()).toBe(1);
    expect(set.openBlockingSummaries()).toEqual(['Approval is required.']);
  });

  it('describes revision evidence as a reusable value object', () => {
    const revision = Revision.of({
      id: 'revision-1',
      summary: 'Handoff evidence must be revised.',
      evidenceRef: 'handoff-package-1',
    });

    expect(revision.evidence().snapshot()).toEqual({
      evidenceRef: 'handoff-package-1',
      hasEvidenceRef: true,
    });
    expect(revision.hasEvidenceRef()).toBe(true);
  });

  it('describes guardrail decision posture as reusable gate material', () => {
    const blocking = GateGuardrailDecisionPosture.from({
      hookName: 'validateHandoffPackage',
      decision: 'block',
    });
    const warning = GateGuardrailDecisionPosture.from({
      hookName: 'inspectContext',
      decision: 'warn',
    });
    const allowed = GateGuardrailDecisionPosture.from({
      hookName: 'beforeToolUse',
      decision: 'allow',
    });

    expect(blocking.blocksPreparation()).toBe(true);
    expect(blocking.warnsPreparation()).toBe(false);
    expect(warning.blocksPreparation()).toBe(false);
    expect(warning.warnsPreparation()).toBe(true);
    expect(allowed.blocksPreparation()).toBe(false);
    expect(allowed.warnsPreparation()).toBe(false);
    expect(blocking.snapshot()).toEqual({
      decision: 'block',
      blocksPreparation: true,
      warnsPreparation: false,
    });
  });

  it('summarizes runtime policy hook dispatch decisions as governance material', () => {
    const dispatch = PolicyHookDispatch.from({
      event: 'before_tool_use',
      durationMs: 12,
      decisions: [
        PolicyHookDecision.from({
          hookName: 'validateToolInput',
          event: 'before_tool_use',
          decision: 'allow',
          traceLabels: ['tool_input:public_url'],
        }).snapshot(),
        {
          hookName: 'inspectToolBudget',
          event: 'before_tool_use',
          decision: 'warn',
          reason: 'Tool budget is close to the limit.',
          traceLabels: ['tool_budget:near_limit'],
        },
      ],
    });
    const firstRead = dispatch.decisions();
    (firstRead[0]?.traceLabels as string[] | undefined)?.push('mutated');

    expect(dispatch.summary()).toEqual({
      event: 'before_tool_use',
      hookCount: 2,
      durationMs: 12,
      decisions: {
        allow: 1,
        block: 0,
        modify: 0,
        warn: 1,
      },
      blocked: 0,
      warnings: 1,
      modified: 0,
    });
    expect(dispatch.decisions()[0]?.traceLabels).toEqual(['tool_input:public_url']);
    expect(dispatch.snapshot()).toMatchObject({
      event: 'before_tool_use',
      decisions: [{
        hookName: 'validateToolInput',
        decision: 'allow',
      }, {
        hookName: 'inspectToolBudget',
        decision: 'warn',
      }],
    });
  });

  it('selects runtime policy hook dispatch behavior from the event value object', () => {
    const selection = {
      beforeSubagentStart: () => 'subagent',
      beforeToolUse: () => 'tool-use',
      afterToolResult: () => 'tool-result',
    };

    expect(PolicyHookDispatchEvent.from('before_subagent_start')
      .selectRuntimeDispatch(selection)).toBe('subagent');
    expect(PolicyHookDispatchEvent.from('before_tool_use')
      .selectRuntimeDispatch(selection)).toBe('tool-use');
    expect(PolicyHookDispatchEvent.from('after_tool_result')
      .selectRuntimeDispatch(selection)).toBe('tool-result');
    expect(() => PolicyHookDispatchEvent.from('before_workspace_edit')
      .selectRuntimeDispatch(selection)).toThrow(
      'Unsupported runtime policy hook event: before_workspace_edit',
    );
  });

  it('derives runtime preparation gate material ref from the preparation identity', () => {
    const gateRef = GateMaterialRef.fromRuntimePreparation({
      runtimePreparationId: 'prep-1',
    });

    expect(gateRef.id()).toBe('prep-1-gate');
    expect(gateRef.ref().snapshot()).toEqual({ id: 'prep-1-gate' });
  });

  it('derives missing gate material id from runtime preparation identity', () => {
    const material = new DefaultGateMaterialPreparation().prepare({
      runtimePreparationId: 'prep-1',
      confidence: {
        decision: 'single_agent',
        score: 0.91,
        threshold: 0.7,
      },
    });

    expect(material.id).toBe('prep-1-gate');
    expect(material.decision?.snapshot()).toMatchObject({
      kind: 'proceed',
    });
    expect(() => new DefaultGateMaterialPreparation().prepare({
      confidence: {
        decision: 'single_agent',
        score: 0.91,
        threshold: 0.7,
      },
    })).toThrow('Gate material requires an id or runtime preparation id.');
  });

  it('prepares gate material from domain material snapshot sources', () => {
    const confidence = ExecutionConfidenceGateMaterial.from({
      score: 0.42,
      threshold: 0.7,
      decision: 'request_context',
      dimensions: confidenceDimensions(),
      spawnBudget: 1,
      recommendedAgents: [],
      requiredApprovals: [],
      missingContext: ['src/App.tsx'],
      risks: [],
      traceSummary: 'Need more context.',
    });
    const guardrail = GateGuardrailMaterial.from({
      hookName: 'validateHandoffPackage',
      reason: 'Handoff package is incomplete.',
    });

    const material = new DefaultGateMaterialPreparation().prepare({
      runtimePreparationId: 'prep-1',
      confidence,
      blockingGuardrail: guardrail,
    });

    expect(material.id).toBe('prep-1-gate');
    expect(material.decision?.snapshot()).toEqual({
      kind: 'blocked',
      summary: 'Handoff package is incomplete.',
      requirementRef: undefined,
      revisionRef: undefined,
    });
    expect(material.signals?.map(signal => signal.snapshot())).toMatchObject([
      {
        kind: 'confidence',
        score: {
          value: 0.42,
          threshold: 0.7,
        },
      },
      {
        kind: 'guardrail',
        summary: 'Handoff package is incomplete.',
      },
      {
        kind: 'context',
        summary: 'Missing context: src/App.tsx',
      },
    ]);
  });

  it('records signals and passes when there are no blocking requirements', () => {
    const gate = Gate.create({ id: 'gate-1' });
    gate.record(Signal.confidence({
      decision: 'single_agent',
      score: 0.9,
      threshold: 0.75,
    }));
    gate.pass(Decision.proceed('Runtime preparation can proceed.'));

    expect(gate.canProceed()).toBe(true);
    expect(gate.progress().primaryReason()).toBeUndefined();
    expect(gate.progress().snapshot()).toEqual({
      kind: 'proceeding',
      canProceed: true,
      reasons: [],
    });
    expect(gate.snapshot()).toMatchObject({
      id: { id: 'gate-1' },
      signals: [
        {
          kind: 'confidence',
          summary: 'Runtime confidence decision is single_agent.',
          score: {
            value: 0.9,
            threshold: 0.75,
          },
        },
      ],
      decision: {
        kind: 'proceed',
        summary: 'Runtime preparation can proceed.',
      },
      progress: {
        kind: 'proceeding',
        canProceed: true,
        reasons: [],
      },
    });
  });

  it('does not pass with open blocking requirements', () => {
    const gate = Gate.create({ id: 'gate-1' });
    gate.require(Requirement.of({
      id: 'approval-1',
      kind: 'approval',
      summary: 'Workspace write approval is required.',
    }));

    expect(gate.canProceed()).toBe(false);
    expect(gate.progress().primaryReason()).toBe('Workspace write approval is required.');
    expect(gate.progress().snapshot()).toEqual({
      kind: 'waiting',
      canProceed: false,
      reasons: ['Workspace write approval is required.'],
    });
    expect(gate.snapshot().decision).toMatchObject({
      kind: 'needs_approval',
      requirementRef: { id: 'approval-1' },
    });
    expect(() => gate.pass()).toThrow('blocking requirements are open');
  });

  it('passes after satisfying blocking requirements', () => {
    const gate = Gate.create({ id: 'gate-1' });
    gate.require(Requirement.of({
      id: 'review-1',
      kind: 'review',
      summary: 'Review is required.',
    }));

    gate.satisfy(RequirementRef.of('review-1'));

    expect(gate.canProceed()).toBe(true);
    expect(gate.snapshot().decision.kind).toBe('proceed');
  });

  it('requires evidence before blocking a gate', () => {
    const gate = Gate.create({ id: 'gate-1' });

    expect(() => gate.block(Decision.blocked('Execution is blocked.')))
      .toThrow('Blocking gate decision must include signal or requirement evidence');
  });

  it('blocks when evidence has been recorded', () => {
    const gate = Gate.create({ id: 'gate-1' });
    gate.record(Signal.guardrailBlocked({
      hookName: 'validateHandoffPackage',
      reason: 'Handoff package is missing required context.',
    }));

    gate.block(Decision.blocked('Handoff package is missing required context.'));

    expect(gate.canProceed()).toBe(false);
    expect(gate.snapshot().decision).toEqual({
      kind: 'blocked',
      summary: 'Handoff package is missing required context.',
      requirementRef: undefined,
      revisionRef: undefined,
    });
  });

  it('records revision requests with evidence refs', () => {
    const gate = Gate.create({ id: 'gate-1' });

    gate.requestRevision(Revision.of({
      id: 'revision-1',
      summary: 'Handoff evidence must be revised.',
      evidenceRef: 'handoff-package-1',
    }));

    expect(gate.canProceed()).toBe(false);
    expect(gate.snapshot()).toMatchObject({
      revisions: [
        {
          id: { id: 'revision-1' },
          evidenceRef: 'handoff-package-1',
        },
      ],
      decision: {
        kind: 'needs_revision',
        revisionRef: { id: 'revision-1' },
      },
    });
  });

  it('exposes recorded signals as a reusable read value object', () => {
    const gate = Gate.create({ id: 'gate-signals' });
    gate.record(Signal.confidence({
      decision: 'request_context',
      score: 0.42,
      threshold: 0.7,
    }));
    gate.record(Signal.guardrailBlocked({
      hookName: 'validateHandoffPackage',
      reason: 'Handoff package is incomplete.',
    }));

    const signals = gate.recordedSignals();

    expect(signals.hasSignals()).toBe(true);
    expect(signals.hasBlockingSignal()).toBe(true);
    expect(signals.signalCount()).toBe(2);
    expect(signals.signalKinds()).toEqual(['confidence', 'guardrail']);
    expect(signals.snapshot()).toMatchObject({
      signalCount: 2,
      signalKinds: ['confidence', 'guardrail'],
      hasBlockingSignal: true,
      signals: [
        expect.objectContaining({ kind: 'confidence' }),
        expect.objectContaining({ kind: 'guardrail' }),
      ],
    });

    const snapshot = signals.snapshot();
    (snapshot.signals as MutableGateSnapshot['signals']).push({
      kind: 'risk',
      summary: 'mutated',
      evidenceRefs: [],
    });

    expect(signals.signalCount()).toBe(2);
    expect(gate.signalsSnapshot()).toHaveLength(2);
  });

  it('exposes requirements and revision requests as reusable read value objects', () => {
    const gate = Gate.create({ id: 'gate-reads' });
    gate.require(Requirement.of({
      id: 'approval-1',
      kind: 'approval',
      summary: 'Workspace approval is required.',
    }));
    gate.requestRevision(Revision.of({
      id: 'revision-1',
      summary: 'Handoff evidence must be revised.',
      evidenceRef: 'handoff-package-1',
    }));

    const requirements = gate.requirementReview();
    const revisions = gate.revisionRequests();

    expect(requirements.hasOpenBlockingRequirement()).toBe(true);
    expect(requirements.requirementCount()).toBe(1);
    expect(requirements.openBlockingCount()).toBe(1);
    expect(requirements.openBlockingRequirementRefs()).toEqual([{ id: 'approval-1' }]);
    expect(requirements.snapshot()).toMatchObject({
      requirementCount: 1,
      openBlockingCount: 1,
      openBlockingRequirementRefs: [{ id: 'approval-1' }],
      requirements: [expect.objectContaining({ summary: 'Workspace approval is required.' })],
    });

    expect(revisions.hasRevisionRequests()).toBe(true);
    expect(revisions.revisionCount()).toBe(1);
    expect(revisions.evidenceRefCount()).toBe(1);
    expect(revisions.evidenceBackedRevisionRefs()).toEqual([{ id: 'revision-1' }]);
    expect(revisions.snapshot()).toMatchObject({
      revisionCount: 1,
      evidenceRefCount: 1,
      evidenceBackedRevisionRefs: [{ id: 'revision-1' }],
      revisions: [expect.objectContaining({ evidenceRef: 'handoff-package-1' })],
    });

    const requirementSnapshot = requirements.snapshot();
    const revisionSnapshot = revisions.snapshot();
    (requirementSnapshot.openBlockingRequirementRefs as Array<{ id: string }>)[0].id = 'mutated-requirement';
    (revisionSnapshot.evidenceBackedRevisionRefs as Array<{ id: string }>)[0].id = 'mutated-revision';
    (requirementSnapshot.requirements as MutableGateSnapshot['requirements']).push({
      id: { id: 'mutated' },
      kind: 'evidence',
      summary: 'mutated',
      blocking: true,
      satisfied: false,
    });
    (revisionSnapshot.revisions as MutableGateSnapshot['revisions']).push({
      id: { id: 'mutated' },
      summary: 'mutated',
      evidenceRef: 'mutated',
    });

    expect(requirements.requirementCount()).toBe(1);
    expect(revisions.revisionCount()).toBe(1);
    expect(requirements.openBlockingRequirementRefs()).toEqual([{ id: 'approval-1' }]);
    expect(revisions.evidenceBackedRevisionRefs()).toEqual([{ id: 'revision-1' }]);
  });

  it('exposes governance posture as a reusable read value object', () => {
    const gate = Gate.create({ id: 'gate-posture' });
    gate.record(Signal.confidence({
      decision: 'execute_with_review',
      score: 0.68,
      threshold: 0.75,
    }));
    gate.require(Requirement.of({
      id: 'review-1',
      kind: 'review',
      summary: 'Review is required.',
    }));
    gate.requestRevision(Revision.of({
      id: 'revision-1',
      summary: 'Handoff evidence must be revised.',
      evidenceRef: 'handoff-package-1',
    }));

    const posture = gate.posture();
    const snapshot = posture.snapshot() as GatePostureMutableSnapshot;

    snapshot.progress.reasons.push('mutated');
    snapshot.decision.revisionRef = { id: 'mutated' };

    expect(posture.canProceed()).toBe(false);
    expect(posture.requiresRevision()).toBe(true);
    expect(posture.requiresReview()).toBe(false);
    expect(posture.hasOpenBlockingRequirement()).toBe(true);
    expect(posture.hasRevisionRequests()).toBe(true);
    expect(posture.primaryReason()).toBe('Review is required.');
    expect(posture.snapshot()).toEqual({
      decision: {
        kind: 'needs_revision',
        summary: 'Gate requires revision.',
        requirementRef: undefined,
        revisionRef: { id: 'revision-1' },
      },
      effect: {
        kind: 'needs_revision',
        summary: 'Gate requires revision.',
        canProceed: false,
        blocks: false,
        requiresApproval: false,
        requiresReview: false,
        requiresNegotiation: false,
        requiresRevision: true,
      },
      progress: {
        kind: 'waiting',
        canProceed: false,
        reasons: ['Review is required.'],
      },
      signalCount: 1,
      openBlockingRequirementCount: 1,
      revisionRequestCount: 1,
    });
    expect(gate.canProceed()).toBe(false);
    expect(gate.snapshot().progress?.reasons).toEqual(['Review is required.']);
  });

  it('expresses preparation clearance as a reusable governance value object', () => {
    const gate = Gate.create({ id: 'gate-clearance' });
    gate.require(Requirement.of({
      id: 'approval-1',
      kind: 'approval',
      summary: 'Workspace approval is required.',
    }));

    const clearance = gate.clearanceReview();
    const snapshot = clearance.snapshot() as GateClearanceReviewMutableSnapshot;

    snapshot.gateRef.id = 'mutated';
    snapshot.progress.reasons.push('mutated');

    expect(clearance.gateRef()).toBe('gate-clearance');
    expect(clearance.canProceed()).toBe(false);
    expect(clearance.interruptionReason()).toBe('Workspace approval is required.');
    expect(clearance.progress()).toEqual({
      kind: 'waiting',
      canProceed: false,
      reasons: ['Workspace approval is required.'],
    });
    expect(gate.progress().primaryReason()).toBe('Workspace approval is required.');
  });

  it('keeps snapshots isolated from internal collections', () => {
    const gate = Gate.create({ id: 'gate-1' });
    gate.record(Signal.contextMissing(['file-a.ts']));

    const snapshot = gate.snapshot() as MutableGateSnapshot;
    snapshot.signals.push({
      kind: 'risk',
      summary: 'mutated',
      evidenceRefs: [],
    });

    expect(gate.snapshot().signals).toHaveLength(1);
  });

  it('owns accepted entities instead of sharing caller-owned instances', () => {
    const sourceRequirement = Requirement.of({
      id: 'approval-1',
      kind: 'approval',
      summary: 'Workspace approval is required.',
    });
    const sourceRevision = Revision.of({
      id: 'revision-1',
      summary: 'Handoff evidence must be revised.',
      evidenceRef: 'handoff-package-1',
    });
    const sourceSignal = Signal.contextMissing(['file-a.ts']);
    const gate = Gate.create({
      id: 'gate-owned',
      requirements: [sourceRequirement],
      revisions: [sourceRevision],
      signals: [sourceSignal],
    });

    sourceRequirement.satisfy();

    expect(gate.progress().snapshot()).toEqual({
      kind: 'waiting',
      canProceed: false,
      reasons: ['Workspace approval is required.'],
    });
    expect(gate.snapshot().requirements[0]).toMatchObject({
      satisfied: false,
    });
  });

  it('clones entities accepted after creation before storing them', () => {
    const gate = Gate.create({ id: 'gate-accepts-owned' });
    const requirement = Requirement.of({
      id: 'review-1',
      kind: 'review',
      summary: 'Review is required.',
    });
    const revision = Revision.of({
      id: 'revision-1',
      summary: 'Handoff evidence must be revised.',
      evidenceRef: 'handoff-package-1',
    });

    gate.require(requirement);
    requirement.satisfy();

    expect(gate.snapshot().requirements[0]).toMatchObject({
      satisfied: false,
    });

    gate.requestRevision(revision);

    expect(gate.snapshot().revisions[0]).toEqual({
      id: { id: 'revision-1' },
      summary: 'Handoff evidence must be revised.',
      evidenceRef: 'handoff-package-1',
    });
  });

  it('rehydrates through the factory', () => {
    const factory = new DefaultGateFactory();
    const gate = factory.create({ id: 'gate-1' });
    gate.record(Signal.confidence({
      decision: 'execute_with_review',
      score: 0.7,
      threshold: 0.75,
    }));
    gate.pass(Decision.proceed());

    const restored = factory.rehydrate(gate.snapshot());

    expect(restored.snapshot()).toEqual(gate.snapshot());
  });

  it('uses progress policy without mutating gate state', () => {
    const gate = Gate.create({ id: 'gate-1' });
    gate.require(Requirement.of({
      id: 'evidence-1',
      kind: 'evidence',
      summary: 'Verification evidence is required.',
    }));
    const policy = new DefaultGateProgressPolicy();

    const decision = policy.accept(gate.snapshot());

    expect(decision.accepted()).toBe(false);
    expect(decision.openBlockingRequirement()).toBe(true);
    expect(decision.decisionWaiting()).toBe(false);
    expect(decision.reasons()).toEqual(['Verification evidence is required.']);
    expect(decision.snapshot()).toEqual({
      kind: 'open_blocking_requirement',
      accepted: false,
      reasons: ['Verification evidence is required.'],
    });
    expect(gate.snapshot().requirements[0]?.satisfied).toBe(false);
  });

  it('describes gate progress policy waiting reason as a reusable decision value object', () => {
    const gate = Gate.create({ id: 'gate-1' });
    gate.record(Signal.confidence({
      decision: 'request_context',
      score: 0.42,
      threshold: 0.7,
    }));
    gate.block(Decision.blocked('Missing context prevents execution.'));
    const policy = new DefaultGateProgressPolicy();

    const decision = policy.accept(gate.snapshot());

    expect(decision.accepted()).toBe(false);
    expect(decision.openBlockingRequirement()).toBe(false);
    expect(decision.decisionWaiting()).toBe(true);
    expect(decision.snapshot()).toEqual({
      kind: 'decision_waiting',
      accepted: false,
      reasons: ['Missing context prevents execution.'],
    });
  });

  it('prepares gate material from confidence and guardrail sources', () => {
    const preparation = new DefaultGateMaterialPreparation();

    expect(preparation.prepare({
      id: 'gate-material',
      confidence: {
        decision: 'single_agent',
        score: 0.91,
        threshold: 0.7,
      },
    })).toMatchObject({
      id: 'gate-material',
      signals: [
        expect.objectContaining({
          summary: expect.any(Function),
        }),
      ],
      decision: expect.objectContaining({
        canProceed: expect.any(Function),
      }),
    });

    const contextMaterial = preparation.prepare({
      id: 'gate-context',
      confidence: {
        decision: 'request_context',
        score: 0.42,
        threshold: 0.7,
        missingContext: ['src/App.tsx'],
      },
    });
    expect(contextMaterial.decision?.snapshot()).toEqual({
      kind: 'blocked',
      summary: 'Missing context: src/App.tsx',
      requirementRef: undefined,
      revisionRef: undefined,
    });
    expect(contextMaterial.signals?.map(signal => signal.snapshot())).toMatchObject([
      { kind: 'confidence' },
      { kind: 'context', evidenceRefs: ['src/App.tsx'] },
    ]);

    const guardrailMaterial = preparation.prepare({
      id: 'gate-guardrail',
      confidence: {
        decision: 'single_agent',
        score: 0.91,
        threshold: 0.7,
      },
      blockingGuardrail: {
        hookName: 'validateHandoffPackage',
        reason: 'Handoff package is incomplete.',
      },
    });
    expect(guardrailMaterial.decision?.snapshot().summary).toBe('Handoff package is incomplete.');
    expect(guardrailMaterial.signals?.map(signal => signal.snapshot())).toMatchObject([
      { kind: 'confidence' },
      { kind: 'guardrail', evidenceRefs: ['validateHandoffPackage'] },
    ]);
  });

  it('projects blocking guardrail material for gate preparation', () => {
    const source = {
      hookName: 'validateHandoffPackage',
      reason: 'Handoff package is incomplete.',
    };
    const material = GateGuardrailMaterial.from(source);

    expect(material.present()).toBe(true);
    expect(material.snapshot()).toEqual(source);

    source.reason = 'mutated reason';
    expect(material.snapshot()).toEqual({
      hookName: 'validateHandoffPackage',
      reason: 'Handoff package is incomplete.',
    });
    expect(GateGuardrailMaterial.from().present()).toBe(false);
    expect(GateGuardrailMaterial.from().snapshot()).toBeUndefined();
  });

  it('selects the first blocking guardrail source without exposing decision branching to application code', () => {
    const sources = [
      {
        hookName: 'validateContextShape',
        decision: 'warn',
        reason: 'Context should be refreshed.',
      },
      {
        hookName: 'validateHandoffPackage',
        decision: 'block',
        reason: 'Handoff package is incomplete.',
      },
      {
        hookName: 'validateWorkspaceAuthority',
        decision: 'block',
        reason: 'Workspace authority is missing.',
      },
    ];

    expect(GateGuardrailMaterial.firstBlockingSource(sources)).toEqual(sources[1]);
    expect(GateGuardrailMaterial.fromDecisionSource(sources[0]).blocksPreparation()).toBe(false);
    expect(GateGuardrailMaterial.fromDecisionSource(sources[1]).snapshot()).toEqual({
      hookName: 'validateHandoffPackage',
      reason: 'Handoff package is incomplete.',
    });
  });

  it('keeps prepared gate material isolated from mutable source evidence', () => {
    const preparation = new DefaultGateMaterialPreparation();
    const source = {
      id: 'gate-context',
      confidence: {
        decision: 'request_context',
        score: 0.42,
        threshold: 0.7,
        missingContext: ['src/App.tsx'],
        risks: ['missing-file'],
      },
      blockingGuardrail: {
        hookName: 'validateHandoffPackage',
        reason: 'Handoff package is incomplete.',
      },
    };

    const material = preparation.prepare(source);

    source.confidence.missingContext.push('mutated.ts');
    source.confidence.risks.push('mutated-risk');
    source.blockingGuardrail.reason = 'mutated reason';

    expect(material.decision?.snapshot()).toEqual({
      kind: 'blocked',
      summary: 'Handoff package is incomplete.',
      requirementRef: undefined,
      revisionRef: undefined,
    });
    expect(material.signals?.map(signal => signal.snapshot())).toEqual([
      {
        kind: 'confidence',
        summary: 'Runtime confidence decision is request_context.',
        score: {
          value: 0.42,
          threshold: 0.7,
        },
        evidenceRefs: ['request_context'],
      },
      {
        kind: 'guardrail',
        summary: 'Handoff package is incomplete.',
        score: undefined,
        evidenceRefs: ['validateHandoffPackage'],
      },
      {
        kind: 'context',
        summary: 'Missing context: src/App.tsx',
        score: undefined,
        evidenceRefs: ['src/App.tsx'],
      },
    ]);
  });

  it('selects policy hook refs through a reusable catalog material', () => {
    const catalog = PolicyHookCatalog.from([
      { id: 'hook-a', event: 'before_tool_use' as const },
      { id: 'hook-b', event: 'after_tool_result' as const },
      { id: 'hook-c', event: 'before_tool_use' as const },
    ]);
    const firstRead = catalog.forEvent('before_tool_use') as Array<{ id: string; event: string }>;

    firstRead[0] = { id: 'mutated', event: 'before_tool_use' };

    expect(catalog.forEvent('before_tool_use')).toEqual([
      { id: 'hook-a', event: 'before_tool_use' },
      { id: 'hook-c', event: 'before_tool_use' },
    ]);
    expect(catalog.refs()).toHaveLength(3);
    expect(catalog.refs({ event: 'after_tool_result' })).toEqual([
      { id: 'hook-b', event: 'after_tool_result' },
    ]);
  });
});

type MutableGateSnapshot = ReturnType<Gate['snapshot']> & {
  signals: Array<ReturnType<Signal['snapshot']>>;
  requirements: Array<ReturnType<Requirement['snapshot']>>;
  revisions: Array<ReturnType<Revision['snapshot']>>;
};

type GatePostureMutableSnapshot = ReturnType<ReturnType<Gate['posture']>['snapshot']> & {
  decision: ReturnType<ReturnType<Gate['decision']>['snapshot']> & {
    revisionRef?: { id: string };
  };
  progress: NonNullable<ReturnType<Gate['snapshot']>['progress']> & {
    reasons: string[];
  };
};

type GateClearanceReviewMutableSnapshot = ReturnType<ReturnType<Gate['clearanceReview']>['snapshot']> & {
  gateRef: {
    id: string;
  };
  progress: NonNullable<ReturnType<Gate['snapshot']>['progress']> & {
    reasons: string[];
  };
};

const confidenceDimensions = (): ExecutionConfidenceReport['dimensions'] => ({
  ambiguity: {
    id: 'ambiguity',
    score: 0.9,
    weight: 0.2,
    reasons: [],
  },
  domainComplexity: {
    id: 'domainComplexity',
    score: 0.9,
    weight: 0.15,
    reasons: [],
  },
  risk: {
    id: 'risk',
    score: 0.9,
    weight: 0.2,
    reasons: [],
  },
  contextSufficiency: {
    id: 'contextSufficiency',
    score: 0.42,
    weight: 0.25,
    reasons: ['src/App.tsx missing'],
  },
  executionReadiness: {
    id: 'executionReadiness',
    score: 0.9,
    weight: 0.1,
    reasons: [],
  },
  verifiability: {
    id: 'verifiability',
    score: 0.9,
    weight: 0.1,
    reasons: [],
  },
});
