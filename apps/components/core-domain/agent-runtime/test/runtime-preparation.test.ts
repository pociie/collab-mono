import { describe, expect, it } from 'vitest';
import { ExecutionConfidenceGateMaterial } from '../domain/confidence/index.js';
import { GateGuardrailMaterial } from '../domain/decision-gate/index.js';
import {
  DefaultPreparationCompletenessPolicy,
  DefaultPreparationPackagePolicy,
  DefaultRuntimePreparationMaterialPreparation,
  DefaultRuntimePreparationFactory,
  PreparationPackageAcceptanceReview,
  PreparationIssue,
  PreparationIssueReview,
  PreparationMaterial,
  type PreparationIssueSnapshot,
  type RuntimePreparationMaterialPlanSource,
  RuntimePreparation,
  RuntimePreparationReadinessCondition,
  RuntimePreparationPolicyInput,
  RuntimePreparationCapabilityManifestMaterial,
  RuntimePreparationClearance,
  RuntimePreparationClearanceMaterialRef,
  type RuntimePreparationMaterialPlan,
  type RuntimePreparationMaterialPlanInput,
  RuntimePreparationRef,
  type RuntimePreparationRefSource,
  type RuntimePreparationSnapshot,
} from '../domain/runtime-preparation/index.js';
import {
  DefaultRuntimeConfigurationPreparer,
  DefaultRuntimeGatePreparer,
  DefaultRuntimePreparationLifecyclePreparer,
  DefaultRuntimeGrantSourcePreparer,
  type RuntimeConfigurationMaterialInputAssembly,
  type RuntimeGrantSourceAssembly,
  type RuntimePreparationMaterialPlanInputAssembly,
  type RuntimeGateMaterialInputAssembly,
  type RuntimeConfigurationPreparer,
  type RuntimeGatePreparer,
} from '../application/runtime-preparation-lifecycle.js';

const refSource = (id: string): RuntimePreparationRefSource => ({
  ref: () => RuntimePreparationRef.of(id),
});

describe('RuntimePreparation', () => {
  it('admits a plan and records attached material as references', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-1',
      plan: refSource('plan-1'),
    });

    preparation.attachConfiguration(refSource('configuration-1'));
    preparation.applyGate(refSource('gate-1'));
    preparation.applyClearance(refSource('clearance-1'));

    expect(preparation.canPrepareRuntimePackage()).toBe(true);
    expect(preparation.snapshot()).toMatchObject({
      id: { id: 'prep-1' },
      state: { kind: 'ready' },
      material: {
        plan: { id: 'plan-1' },
        configuration: { id: 'configuration-1' },
        gate: { id: 'gate-1' },
        clearance: { id: 'clearance-1' },
      },
    });
  });

  it('does not allow material before a plan is admitted', () => {
    const preparation = RuntimePreparation.rehydrate({
      id: { id: 'prep-1' },
      state: { kind: 'waiting' },
      material: {},
      issues: [],
    });

    expect(() => preparation.attachConfiguration(refSource('configuration-1'))).toThrow(
      'must admit a plan',
    );
  });

  it('requires configuration before a runtime package can be prepared', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-1',
      plan: refSource('plan-1'),
    });

    preparation.applyClearance(refSource('clearance-1'));

    expect(preparation.snapshot().state.kind).toBe('ready');
    expect(preparation.canPrepareRuntimePackage()).toBe(false);
  });

  it('blocks preparation when clearance cannot proceed', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-1',
      plan: refSource('plan-1'),
    });

    preparation.attachConfiguration(refSource('configuration-1'));
    preparation.applyClearance(refSource('clearance-1'), {
      canProceed: false,
      interruptionReason: 'Approval is required before execution.',
    });

    expect(preparation.canPrepareRuntimePackage()).toBe(false);
    expect(preparation.snapshot()).toMatchObject({
      state: {
        kind: 'interrupted',
        reason: 'Approval is required before execution.',
      },
      issues: [
        {
          kind: 'blocked_clearance',
          severity: 'blocking',
          summary: 'Approval is required before execution.',
        },
      ],
    });
  });

  it('records blocking issues and prevents package preparation', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-1',
      plan: refSource('plan-1'),
    });

    preparation.attachConfiguration(refSource('configuration-1'));
    preparation.recordIssues([PreparationIssue.failedGate('Review gate failed.')]);

    expect(preparation.canPrepareRuntimePackage()).toBe(false);
    expect(preparation.snapshot().state).toEqual({
      kind: 'blocked',
      reason: 'Review gate failed.',
    });
  });

  it('exposes recorded issues as a reusable read value object', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-1',
      plan: refSource('plan-1'),
    });

    preparation.recordIssues([
      PreparationIssue.failedGate('Review gate failed.'),
      PreparationIssue.incompatibleConfiguration('Configuration is incompatible.'),
    ]);

    const issueReview = preparation.issueReview();

    expect(issueReview.hasBlockingIssue()).toBe(true);
    expect(issueReview.issueCount()).toBe(2);
    expect(issueReview.blockingIssueCount()).toBe(2);
    expect(issueReview.primaryBlockingSummary()).toBe('Review gate failed.');
    expect(issueReview.snapshot()).toMatchObject({
      issueCount: 2,
      blockingIssueCount: 2,
      primaryBlockingSummary: 'Review gate failed.',
      issues: [
        expect.objectContaining({ summary: 'Review gate failed.' }),
        expect.objectContaining({ summary: 'Configuration is incompatible.' }),
      ],
    });

    const snapshot = issueReview.snapshot() as RuntimePreparationIssuesMutableSnapshot;
    snapshot.issues.push({
      kind: 'missing_material',
      severity: 'blocking',
      summary: 'mutated',
    });

    expect(issueReview.issueCount()).toBe(2);
    expect(preparation.issuesSnapshot()).toHaveLength(2);
  });

  it('prevents replacing an attached material reference', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-1',
      plan: refSource('plan-1'),
    });

    preparation.attachConfiguration(refSource('configuration-1'));

    expect(() => preparation.attachConfiguration(refSource('configuration-2'))).toThrow(
      'configuration reference cannot be replaced',
    );
  });

  it('keeps snapshots isolated from internal collections', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-1',
      plan: refSource('plan-1'),
    });

    preparation.recordIssues([
      PreparationIssue.incompatibleConfiguration('Configuration is incompatible.'),
    ]);

    const snapshot = preparation.snapshot() as RuntimePreparationMutableSnapshot;
    snapshot.issues.push({
      kind: 'missing_material',
      severity: 'blocking',
      summary: 'mutated',
    });

    expect(preparation.snapshot().issues).toHaveLength(1);
  });

  it('uses policies to inspect completeness and package acceptance', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-1',
      plan: refSource('plan-1'),
    });
    const completeness = new DefaultPreparationCompletenessPolicy();
    const packagePolicy = new DefaultPreparationPackagePolicy();
    const issues = completeness.inspect({
      material: preparation.snapshot().material,
    });

    preparation.recordIssues(issues);

    expect(issues.map(issue => issue.snapshot().material)).toEqual(['configuration']);
    const decision = packagePolicy.accept({
      state: preparation.snapshot().state,
      material: preparation.snapshot().material,
      issues,
    });

    expect(decision.accepted()).toBe(false);
    expect(decision.missingConfiguration()).toBe(false);
    expect(decision.blockedByIssue()).toBe(true);
    expect(decision.snapshot()).toEqual({
      kind: 'blocked_by_issue',
      accepted: false,
      reasons: ['configuration is required before runtime preparation can continue.'],
    });
  });

  it('describes package rejection kind as a reusable decision value object', () => {
    const packagePolicy = new DefaultPreparationPackagePolicy();
    const stateDecision = packagePolicy.accept({
      state: { kind: 'admitted' },
      material: {
        plan: { id: 'plan-1' },
        configuration: { id: 'configuration-1' },
      },
      issues: [],
    });
    const configurationDecision = packagePolicy.accept({
      state: { kind: 'ready' },
      material: {
        plan: { id: 'plan-1' },
      },
      issues: [],
    });

    expect(stateDecision.accepted()).toBe(false);
    expect(stateDecision.stateNotReady()).toBe(true);
    expect(stateDecision.snapshot()).toEqual({
      kind: 'state_not_ready',
      accepted: false,
      reasons: ['Runtime preparation is admitted.'],
    });
    expect(configurationDecision.accepted()).toBe(false);
    expect(configurationDecision.missingConfiguration()).toBe(true);
    expect(configurationDecision.snapshot()).toEqual({
      kind: 'missing_configuration',
      accepted: false,
      reasons: ['Configuration is required before runtime package preparation.'],
    });
  });

  it('describes package acceptance material without exposing policy internals', () => {
    const issues = [
      PreparationIssue.fromSnapshot({
        kind: 'missing_material',
        severity: 'warning',
        summary: 'Optional material is missing.',
        material: 'handoffPackage',
      }),
      PreparationIssue.failedGate('Review gate failed.'),
    ];
    const review = PreparationPackageAcceptanceReview.from({
      state: {
        kind: 'blocked',
        reason: 'Review gate failed.',
      },
      material: {
        plan: { id: 'plan-1' },
      },
      issues,
    });

    const snapshot = review.snapshot() as PreparationPackageAcceptanceMutableReviewSnapshot;
    snapshot.issueSummaries.push('mutated');

    expect(review.blockedByRecordedIssue()).toBe(true);
    expect(review.stateAllowsPackagePreparation()).toBe(false);
    expect(review.stateRejectionReason()).toBe('Runtime preparation is blocked.');
    expect(review.requiredConfigurationPresent()).toBe(false);
    expect(review.issueSummaries()).toEqual([
      'Optional material is missing.',
      'Review gate failed.',
    ]);
    expect(review.snapshot()).toEqual({
      blockingIssuePresent: true,
      issueSummaries: ['Optional material is missing.', 'Review gate failed.'],
      stateAllowsPackagePreparation: false,
      stateRejectionReason: 'Runtime preparation is blocked.',
      requiredConfigurationPresent: false,
    });
  });

  it('describes attached material presence as a reusable value object', () => {
    const material = PreparationMaterial.empty();
    material.acceptPlan(RuntimePreparationRef.of('plan-1'));
    material.acceptGate(RuntimePreparationRef.of('gate-1'));

    const presence = material.presence(['plan', 'configuration', 'gate', 'clearance']);

    expect(presence.hasPlan()).toBe(true);
    expect(presence.hasConfiguration()).toBe(false);
    expect(presence.hasGate()).toBe(true);
    expect(presence.hasClearance()).toBe(false);
    expect(presence.missing()).toEqual(['configuration', 'clearance']);
    expect(presence.snapshot()).toEqual({
      present: ['plan', 'gate'],
      missing: ['configuration', 'clearance'],
      hasPlan: true,
      hasConfiguration: false,
      hasGate: true,
      hasClearance: false,
    });
  });

  it('keeps material presence required slots isolated from callers', () => {
    const material = PreparationMaterial.empty();
    material.acceptPlan(RuntimePreparationRef.of('plan-1'));
    const required: Array<'plan' | 'configuration'> = ['plan', 'configuration'];

    const presence = material.presence(required);

    required.push('configuration');

    expect(presence.missing()).toEqual(['configuration']);
    expect(presence.snapshot()).toMatchObject({
      present: ['plan'],
      missing: ['configuration'],
    });
  });

  it('exposes material presence through the preparation root', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-1',
      plan: refSource('plan-1'),
    });

    preparation.attachConfiguration(refSource('configuration-1'));
    preparation.applyGate(refSource('gate-1'));

    const presence = preparation.materialPresence(['plan', 'configuration', 'gate', 'clearance']);

    expect(presence.hasPlan()).toBe(true);
    expect(presence.hasConfiguration()).toBe(true);
    expect(presence.hasGate()).toBe(true);
    expect(presence.hasClearance()).toBe(false);
    expect(presence.missing()).toEqual(['clearance']);
    expect(preparation.materialSnapshot()).toMatchObject({
      plan: { id: 'plan-1' },
      configuration: { id: 'configuration-1' },
      gate: { id: 'gate-1' },
    });
  });

  it('expresses preparation review as a reusable root read value object', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-review',
      plan: refSource('plan-1'),
    });

    preparation.applyGate(refSource('gate-1'));
    preparation.recordIssues([PreparationIssue.failedGate('Review gate failed.')]);

    const review = preparation.preparationReview(['plan', 'configuration', 'gate', 'clearance']);
    const snapshot = review.snapshot() as RuntimePreparationReviewMutableSnapshot;

    snapshot.materialPresence.missing.push('handoffPackage');
    snapshot.issues.issues.push({
      kind: 'missing_material',
      severity: 'blocking',
      summary: 'mutated',
    });
    snapshot.runtimePackageReadiness.reasons.push('mutated');

    expect(review.canPrepareRuntimePackage()).toBe(false);
    expect(review.hasBlockingIssue()).toBe(true);
    expect(review.primaryBlockingSummary()).toBe('Review gate failed.');
    expect(review.missingMaterial()).toEqual(['configuration', 'clearance']);
    expect(review.packageReadiness().canPrepareRuntimePackage()).toBe(false);
    expect(review.packageReadiness().reasons()).toEqual(['Review gate failed.']);
    expect(review.runtimePackageReadiness()).toEqual({
      kind: 'not_ready',
      canPrepareRuntimePackage: false,
      reasons: ['Review gate failed.'],
      conditions: [],
    });
    expect(preparation.canPrepareRuntimePackage()).toBe(false);
    expect(preparation.snapshot().issues).toEqual([
      {
        kind: 'failed_gate',
        severity: 'blocking',
        summary: 'Review gate failed.',
      },
    ]);
  });

  it('creates and rehydrates through the factory', () => {
    const factory = new DefaultRuntimePreparationFactory();
    const preparation = factory.create({
      id: 'prep-1',
      plan: refSource('plan-1'),
    });
    preparation.attachConfiguration(refSource('configuration-1'));

    const restored = factory.rehydrate(preparation.snapshot());

    expect(restored.snapshot()).toEqual(preparation.snapshot());
  });

  it('prepares material refs without owning other aggregate internals', () => {
    const clearance = {
      canProceed: false,
      interruptionReason: 'Runtime gate blocked preparation.',
    };
    const material = new DefaultRuntimePreparationMaterialPreparation().prepare({
      preparationId: 'prep-material',
      planRef: 'plan-1',
      contextPackageRef: 'context-1',
      handoffPackageRef: 'handoff-1',
      configurationRef: 'configuration-1',
      capabilityManifestRef: 'capability-1',
      gateRef: 'gate-1',
      clearanceRef: 'clearance-1',
      clearance,
    });
    clearance.canProceed = true;
    clearance.interruptionReason = 'mutated';

    expect(material.preparationId()).toBe('prep-material');
    expect(material.plan().ref().snapshot()).toEqual({ id: 'plan-1' });
    expect(material.contextPackage().ref().snapshot()).toEqual({ id: 'context-1' });
    expect(material.handoffPackage()?.ref().snapshot()).toEqual({ id: 'handoff-1' });
    expect(material.configuration().ref().snapshot()).toEqual({ id: 'configuration-1' });
    expect(material.capabilityManifest()?.ref().snapshot()).toEqual({ id: 'capability-1' });
    expect(material.gate().ref().snapshot()).toEqual({ id: 'gate-1' });
    expect(material.clearance().ref().snapshot()).toEqual({ id: 'clearance-1' });
    expect(material.clearanceOutcome().canProceed()).toBe(false);
    expect(material.clearanceOutcome().interrupted()).toBe(true);
    expect(material.clearanceOutcome().interruptionReason()).toBe(
      'Runtime gate blocked preparation.',
    );
    expect(material.clearanceOutcome().snapshot()).toEqual({
      canProceed: false,
      interrupted: true,
      interruptionReason: 'Runtime gate blocked preparation.',
    });
    expect(material.clearanceInput()).toEqual({
      canProceed: false,
      interruptionReason: 'Runtime gate blocked preparation.',
    });

    const snapshot = material.snapshot() as RuntimePreparationMutableMaterialPlanSource;
    snapshot.clearance.canProceed = true;
    const clearanceSnapshot = material
      .clearanceOutcome()
      .snapshot() as RuntimePreparationMutableClearanceSnapshot;
    clearanceSnapshot.canProceed = true;
    clearanceSnapshot.interruptionReason = 'mutated snapshot';

    expect(material.clearanceOutcome().snapshot()).toEqual({
      canProceed: false,
      interrupted: true,
      interruptionReason: 'Runtime gate blocked preparation.',
    });
    expect(material.clearanceInput()).toEqual({
      canProceed: false,
      interruptionReason: 'Runtime gate blocked preparation.',
    });
  });

  it('normalizes material references from snapshots and ref sources', () => {
    const snapshotSource = (id: string) => ({
      snapshot: () => ({ id }),
    });
    const material = new DefaultRuntimePreparationMaterialPreparation().prepare({
      preparationId: refSource('prep-material'),
      planRef: { id: 'plan-1' },
      contextPackageRef: { id: 'context-1' },
      handoffPackageRef: { id: 'handoff-1' },
      configurationRef: snapshotSource('configuration-1'),
      capabilityManifestRef: { id: 'capability-1' },
      gateRef: snapshotSource('gate-1'),
      clearanceRef: { id: 'clearance-1' },
      clearance: {
        canProceed: true,
      },
    });

    expect(material.snapshot()).toEqual({
      preparationId: 'prep-material',
      planRef: 'plan-1',
      contextPackageRef: 'context-1',
      handoffPackageRef: 'handoff-1',
      configurationRef: 'configuration-1',
      capabilityManifestRef: 'capability-1',
      gateRef: 'gate-1',
      clearanceRef: 'clearance-1',
      clearance: {
        canProceed: true,
      },
    });
  });

  it('derives optional capability manifest material from preparation capability count', () => {
    const absent = RuntimePreparationCapabilityManifestMaterial.from({
      preparationId: 'prep-material',
      capabilityCount: 0,
    });
    expect(absent.required()).toBe(false);
    expect(absent.manifestRef()).toBeUndefined();

    const present = RuntimePreparationCapabilityManifestMaterial.from({
      preparationId: 'prep-material',
      capabilityCount: 2,
    });
    expect(present.required()).toBe(true);
    expect(present.capabilityCount()).toBe(2);
    expect(present.manifestRef()?.ref().snapshot()).toEqual({
      id: 'prep-material-capability-manifest',
    });

    const sourceBased = RuntimePreparationCapabilityManifestMaterial.fromCapabilitySources({
      preparationId: 'prep-material',
      capabilities: [{ id: 'front' }, { id: 'review' }],
    });

    expect(sourceBased.required()).toBe(true);
    expect(sourceBased.capabilityCount()).toBe(2);

    expect(() =>
      RuntimePreparationCapabilityManifestMaterial.from({
        preparationId: 'prep-material',
        capabilityCount: -1,
      }),
    ).toThrow('Capability count must be a finite non-negative number.');
  });

  it('normalizes capability manifest material inside the material plan', () => {
    const present = new DefaultRuntimePreparationMaterialPreparation().prepare({
      preparationId: 'prep-material',
      planRef: 'plan-1',
      contextPackageRef: 'context-1',
      configurationRef: 'configuration-1',
      capabilityManifestRef: RuntimePreparationCapabilityManifestMaterial.from({
        preparationId: 'prep-material',
        capabilityCount: 2,
      }),
      gateRef: 'gate-1',
      clearanceRef: 'clearance-1',
      clearance: {
        canProceed: true,
      },
    });
    const absent = new DefaultRuntimePreparationMaterialPreparation().prepare({
      preparationId: 'prep-material',
      planRef: 'plan-1',
      contextPackageRef: 'context-1',
      configurationRef: 'configuration-1',
      capabilityManifestRef: RuntimePreparationCapabilityManifestMaterial.from({
        preparationId: 'prep-material',
        capabilityCount: 0,
      }),
      gateRef: 'gate-1',
      clearanceRef: 'clearance-1',
      clearance: {
        canProceed: true,
      },
    });

    expect(present.capabilityManifest()?.ref().snapshot()).toEqual({
      id: 'prep-material-capability-manifest',
    });
    expect(present.snapshot().capabilityManifestRef).toBe('prep-material-capability-manifest');
    expect(absent.capabilityManifest()).toBeUndefined();
    expect(absent.snapshot().capabilityManifestRef).toBeUndefined();
  });

  it('derives capability manifest material inside the material plan from capability sources', () => {
    const sourceCapabilities = [{ id: 'front' }, { id: 'review' }];
    const present = new DefaultRuntimePreparationMaterialPreparation().prepare({
      preparationId: 'prep-material',
      planRef: 'plan-1',
      contextPackageRef: 'context-1',
      configurationRef: 'configuration-1',
      capabilityManifest: {
        capabilities: sourceCapabilities,
      },
      gateRef: 'gate-1',
      clearance: {
        canProceed: true,
      },
    });
    sourceCapabilities.push({ id: 'mutated' });

    const absent = new DefaultRuntimePreparationMaterialPreparation().prepare({
      preparationId: 'prep-material',
      planRef: 'plan-1',
      contextPackageRef: 'context-1',
      configurationRef: 'configuration-1',
      capabilityManifest: {
        capabilities: [],
      },
      gateRef: 'gate-1',
      clearance: {
        canProceed: true,
      },
    });

    expect(present.capabilityManifest()?.ref().snapshot()).toEqual({
      id: 'prep-material-capability-manifest',
    });
    expect(present.snapshot().capabilityManifestRef).toBe('prep-material-capability-manifest');
    expect(absent.capabilityManifest()).toBeUndefined();
    expect(absent.snapshot().capabilityManifestRef).toBeUndefined();
  });

  it('derives clearance material ref from the preparation identity', () => {
    const clearanceRef = RuntimePreparationClearanceMaterialRef.from({
      preparationId: 'prep-material',
    });
    const sourceBased = RuntimePreparationClearanceMaterialRef.from({
      preparationId: refSource('prep-source'),
    });

    expect(clearanceRef.id()).toBe('prep-material-clearance');
    expect(clearanceRef.ref().snapshot()).toEqual({ id: 'prep-material-clearance' });
    expect(sourceBased.ref().snapshot()).toEqual({ id: 'prep-source-clearance' });
  });

  it('derives missing material plan clearance ref inside runtime preparation material', () => {
    const material = new DefaultRuntimePreparationMaterialPreparation().prepare({
      preparationId: 'prep-material',
      planRef: 'plan-1',
      contextPackageRef: 'context-1',
      configurationRef: 'configuration-1',
      gateRef: 'gate-1',
      clearance: {
        canProceed: true,
      },
    });

    expect(material.clearance().ref().snapshot()).toEqual({
      id: 'prep-material-clearance',
    });
    expect(material.snapshot().clearanceRef).toBe('prep-material-clearance');
  });

  it('normalizes material clearance from a domain clearance source', () => {
    const source = RuntimePreparationClearance.from({
      canProceed: false,
      interruptionReason: 'Gate requires review.',
    });
    const material = new DefaultRuntimePreparationMaterialPreparation().prepare({
      preparationId: 'prep-material',
      planRef: 'plan-1',
      contextPackageRef: 'context-1',
      configurationRef: 'configuration-1',
      gateRef: 'gate-1',
      clearanceRef: 'clearance-1',
      clearance: source,
    });

    expect(material.clearanceInput()).toEqual({
      canProceed: false,
      interruptionReason: 'Gate requires review.',
    });
    expect(material.clearanceOutcome().snapshot()).toEqual({
      canProceed: false,
      interrupted: true,
      interruptionReason: 'Gate requires review.',
    });
    expect(material.snapshot().clearance).toEqual({
      canProceed: false,
      interruptionReason: 'Gate requires review.',
    });
  });

  it('accepts a prepared material plan through the aggregate root', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-material-plan',
      plan: refSource('plan-1'),
    });
    const material = new DefaultRuntimePreparationMaterialPreparation().prepare({
      preparationId: 'prep-material-plan',
      planRef: 'plan-1',
      contextPackageRef: 'context-1',
      handoffPackageRef: 'handoff-1',
      configurationRef: 'configuration-1',
      capabilityManifestRef: 'capability-1',
      gateRef: 'gate-1',
      clearanceRef: 'clearance-1',
      clearance: {
        canProceed: true,
      },
    });

    preparation.acceptMaterialPlan(material);

    expect(preparation.canPrepareRuntimePackage()).toBe(true);
    expect(preparation.runtimePackageReadiness().snapshot()).toEqual({
      kind: 'ready',
      canPrepareRuntimePackage: true,
      reasons: [],
      conditions: [],
    });
    expect(preparation.snapshot()).toMatchObject({
      state: { kind: 'ready' },
      runtimePackageReadiness: {
        kind: 'ready',
        canPrepareRuntimePackage: true,
        reasons: [],
        conditions: [],
      },
      material: {
        plan: { id: 'plan-1' },
        contextPackage: { id: 'context-1' },
        handoffPackage: { id: 'handoff-1' },
        configuration: { id: 'configuration-1' },
        capabilityManifest: { id: 'capability-1' },
        gate: { id: 'gate-1' },
        clearance: { id: 'clearance-1' },
      },
    });
  });

  it('applies runtime clearance value objects without lowering them to snapshots', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-clearance-vo',
      plan: refSource('plan-1'),
    });

    preparation.attachConfiguration(refSource('configuration-1'));
    preparation.applyClearance(
      refSource('clearance-1'),
      RuntimePreparationClearance.from({
        canProceed: false,
        interruptionReason: 'Gate evidence requires revision.',
      }),
    );

    expect(preparation.runtimePackageReadiness().snapshot()).toEqual({
      kind: 'not_ready',
      canPrepareRuntimePackage: false,
      reasons: ['Gate evidence requires revision.'],
      conditions: [],
    });
    expect(preparation.snapshot()).toMatchObject({
      state: {
        kind: 'interrupted',
        reason: 'Gate evidence requires revision.',
      },
      issues: [
        {
          kind: 'blocked_clearance',
          severity: 'blocking',
          summary: 'Gate evidence requires revision.',
        },
      ],
    });
  });

  it('rejects a material plan for a different admitted plan', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-material-plan',
      plan: refSource('plan-1'),
    });
    const material = new DefaultRuntimePreparationMaterialPreparation().prepare({
      preparationId: 'prep-material-plan',
      planRef: 'plan-2',
      contextPackageRef: 'context-1',
      configurationRef: 'configuration-1',
      gateRef: 'gate-1',
      clearanceRef: 'clearance-1',
      clearance: {
        canProceed: true,
      },
    });

    expect(() => preparation.acceptMaterialPlan(material)).toThrow(
      'material plan targets a different plan',
    );
  });

  it('rejects a material plan for a different preparation root', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-material-plan',
      plan: refSource('plan-1'),
    });
    const material = new DefaultRuntimePreparationMaterialPreparation().prepare({
      preparationId: 'other-preparation',
      planRef: 'plan-1',
      contextPackageRef: 'context-1',
      configurationRef: 'configuration-1',
      gateRef: 'gate-1',
      clearanceRef: 'clearance-1',
      clearance: {
        canProceed: true,
      },
    });

    expect(() => preparation.acceptMaterialPlan(material)).toThrow(
      'material plan targets a different preparation',
    );
  });

  it('returns runtime package readiness as a domain value object', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-readiness',
      plan: refSource('plan-1'),
    });

    const readiness = preparation.runtimePackageReadiness();

    expect(readiness.canPrepareRuntimePackage()).toBe(false);
    expect(readiness.snapshot()).toEqual({
      kind: 'not_ready',
      canPrepareRuntimePackage: false,
      reasons: ['Runtime preparation is admitted.'],
      conditions: [],
    });
  });

  it('records selected skill package readiness conditions without granting runtime permission', () => {
    const preparation = RuntimePreparation.create({
      id: 'prep-skill-package',
      plan: refSource('plan-1'),
    });

    preparation.recordReadinessConditions([
      RuntimePreparationReadinessCondition.skillPackage({
        packageRef: 'artifacts/agent-loop/work/workflow-pattern-execution/skill/loop-operation',
        name: 'loop-operation',
        required: true,
      }),
    ]);

    expect(preparation.runtimePackageReadiness().snapshot()).toEqual({
      kind: 'not_ready',
      canPrepareRuntimePackage: false,
      reasons: ['Runtime preparation is admitted.'],
      conditions: [
        {
          kind: 'skill_package',
          packageRef: 'artifacts/agent-loop/work/workflow-pattern-execution/skill/loop-operation',
          name: 'loop-operation',
          status: 'required',
          summary: 'Skill package loop-operation is required for runtime preparation.',
        },
      ],
    });
    expect(preparation.snapshot().readinessConditions).toEqual([
      {
        kind: 'skill_package',
        packageRef: 'artifacts/agent-loop/work/workflow-pattern-execution/skill/loop-operation',
        name: 'loop-operation',
        status: 'required',
        summary: 'Skill package loop-operation is required for runtime preparation.',
      },
    ]);
  });

  it('requires review for selected skill package policy input', () => {
    const packagePolicy = new DefaultPreparationPackagePolicy();
    const policyInput = RuntimePreparationPolicyInput.skillPackage({
      packageRef: 'artifacts/agent-loop/work/workflow-pattern-execution/skill/loop-operation',
      name: 'loop-operation',
    });
    const decision = packagePolicy.accept({
      state: { kind: 'ready' },
      material: {
        plan: { id: 'plan-1' },
        configuration: { id: 'configuration-1' },
      },
      issues: [],
      policyInputs: [policyInput],
    });

    expect(decision.accepted()).toBe(false);
    expect(decision.reviewRequired()).toBe(true);
    expect(decision.snapshot()).toEqual({
      kind: 'review_required',
      accepted: false,
      reasons: ['Skill package loop-operation requires runtime preparation readiness review.'],
      policyInputs: [
        {
          kind: 'skill_package',
          packageRef: 'artifacts/agent-loop/work/workflow-pattern-execution/skill/loop-operation',
          name: 'loop-operation',
          policy: 'readiness_review_required',
          summary: 'Skill package loop-operation requires runtime preparation readiness review.',
        },
      ],
    });

    const snapshot = decision.snapshot() as PreparationPackageDecisionMutableSnapshot;
    snapshot.policyInputs?.push({
      kind: 'skill_package',
      packageRef: 'mutated',
      policy: 'readiness_review_required',
      summary: 'mutated',
    });

    expect(decision.snapshot().policyInputs).toHaveLength(1);
  });

  it('keeps package policy accepted without selected policy input', () => {
    const packagePolicy = new DefaultPreparationPackagePolicy();
    const decision = packagePolicy.accept({
      state: { kind: 'ready' },
      material: {
        plan: { id: 'plan-1' },
        configuration: { id: 'configuration-1' },
      },
      issues: [],
    });

    expect(decision.accepted()).toBe(true);
    expect(decision.reviewRequired()).toBe(false);
    expect(decision.snapshot()).toEqual({
      kind: 'accepted',
      accepted: true,
      reasons: [],
    });
  });

  it('answers preparation issue review as reusable readiness material', () => {
    const issue = PreparationIssue.failedGate('Review gate failed.');
    const warning = PreparationIssue.fromSnapshot({
      kind: 'missing_material',
      severity: 'warning',
      summary: 'Optional context is missing.',
      material: 'contextPackage',
    });
    const review = PreparationIssueReview.from([issue, warning]);
    const snapshot = review.snapshot() as PreparationIssueReviewMutableSnapshot;

    expect(review.hasBlockingIssue()).toBe(true);
    expect(review.issueCount()).toBe(2);
    expect(review.blockingIssueCount()).toBe(1);
    expect(review.summaries()).toEqual(['Review gate failed.', 'Optional context is missing.']);
    expect(review.blockingSummaries()).toEqual(['Review gate failed.']);
    expect(review.primaryBlockingSummary()).toBe('Review gate failed.');

    snapshot.issues.push({
      kind: 'blocked_clearance',
      severity: 'blocking',
      summary: 'mutated',
    });
    snapshot.blockingSummaries.push('mutated');

    expect(review.issueCount()).toBe(2);
    expect(review.blockingSummaries()).toEqual(['Review gate failed.']);
  });

  it('delegates capability manifest material derivation to material planning', () => {
    const capabilityCards = [
      {
        id: 'front-end',
        name: 'Front End',
        tier: 'team' as const,
        scope: ['implementation'],
        skills: [],
        mcps: [],
        assistantHooks: [],
        preferredRoutes: [],
        outputKinds: ['text'],
      },
      {
        id: 'reviewer',
        name: 'Reviewer',
        tier: 'team' as const,
        scope: ['review'],
        skills: [],
        mcps: [],
        assistantHooks: [],
        preferredRoutes: [],
        outputKinds: ['text'],
      },
    ];
    let capturedMaterialInput: RuntimePreparationMaterialPlanInput | undefined;
    const materialPreparation = {
      prepare(source: RuntimePreparationMaterialPlanInput): RuntimePreparationMaterialPlan {
        capturedMaterialInput = source;
        return new DefaultRuntimePreparationMaterialPreparation().prepare(source);
      },
    };
    const configurationPreparer: RuntimeConfigurationPreparer = {
      prepare: () =>
        ({
          ref: () => RuntimePreparationRef.of('configuration-1'),
        }) as never,
    };
    const gatePreparer: RuntimeGatePreparer = {
      prepare: () =>
        ({
          ref: () => RuntimePreparationRef.of('gate-1'),
          clearanceReview: () => RuntimePreparationClearance.from({ canProceed: true }),
        }) as never,
    };
    const lifecycle = new DefaultRuntimePreparationLifecyclePreparer(
      new DefaultRuntimePreparationFactory(),
      configurationPreparer,
      gatePreparer,
      materialPreparation,
    );

    const preparation = lifecycle.prepare({
      request: {
        id: 'prep-material',
        requestRefId: 'plan-1',
      } as never,
      assembly: {
        assemblyPlan: {
          contextPackage: 'context-1',
        },
      } as never,
      guardrails: {
        guardrails: [],
        hookDispatchSummaries: [],
      },
      confidence: {
        runtimeTaskProfile: { taskClass: 'unknown' },
        confidence: {},
      } as never,
      dynamicWorkflow: {
        capabilityCards,
      },
    });

    expect(capturedMaterialInput).toMatchObject({
      capabilityManifest: {
        preparationId: 'prep-material',
        capabilities: capabilityCards,
      },
    });
    expect(capturedMaterialInput).not.toHaveProperty('capabilityManifestRef');
    expect(preparation.snapshot().material.capabilityManifest).toEqual({
      id: 'prep-material-capability-manifest',
    });
  });

  it('lets lifecycle preparation use an injected material plan input assembler', () => {
    const received: unknown[] = [];
    const materialPlanInputAssembler: RuntimePreparationMaterialPlanInputAssembly = {
      assemble(input) {
        received.push(input);
        return {
          preparationId: input.request.id,
          planRef: input.request.requestRefId,
          contextPackageRef: 'context-from-assembler',
          configurationRef: input.configuration.ref(),
          gateRef: input.gate.ref(),
          clearance: input.gate.clearanceReview(),
        };
      },
    };
    const lifecycle = new DefaultRuntimePreparationLifecyclePreparer(
      new DefaultRuntimePreparationFactory(),
      {
        prepare: () =>
          ({
            ref: () => RuntimePreparationRef.of('configuration-from-assembler'),
          }) as never,
      },
      {
        prepare: () =>
          ({
            ref: () => RuntimePreparationRef.of('gate-from-assembler'),
            clearanceReview: () => RuntimePreparationClearance.from({ canProceed: true }),
          }) as never,
      },
      new DefaultRuntimePreparationMaterialPreparation(),
      materialPlanInputAssembler,
    );

    const preparation = lifecycle.prepare({
      request: {
        id: 'prep-from-assembler',
        requestRefId: 'plan-from-assembler',
      } as never,
      assembly: {
        assemblyPlan: {},
      } as never,
      guardrails: {
        guardrails: [],
        hookDispatchSummaries: [],
      },
      confidence: {
        runtimeTaskProfile: { taskClass: 'unknown' },
        confidence: {},
      } as never,
      dynamicWorkflow: {
        capabilityCards: [],
      },
    });

    expect(received).toEqual([
      expect.objectContaining({
        request: expect.objectContaining({ id: 'prep-from-assembler' }),
        configuration: expect.objectContaining({ ref: expect.any(Function) }),
        gate: expect.objectContaining({ clearanceReview: expect.any(Function) }),
      }),
    ]);
    expect(preparation.snapshot().material).toMatchObject({
      plan: { id: 'plan-from-assembler' },
      contextPackage: { id: 'context-from-assembler' },
      configuration: { id: 'configuration-from-assembler' },
      gate: { id: 'gate-from-assembler' },
      clearance: { id: 'prep-from-assembler-clearance' },
    });
  });

  it('lets configuration preparation use an injected material input assembler', () => {
    const received: unknown[] = [];
    const materialInputAssembler: RuntimeConfigurationMaterialInputAssembly = {
      assemble(input) {
        received.push(input);
        return {
          id: 'configuration-from-input-assembler',
          boundary: {
            workspacePath: '/workspace/from-assembler',
          },
          contract: { kind: 'text' },
          grants: input.grants,
        };
      },
    };
    const preparer = new DefaultRuntimeConfigurationPreparer(
      {
        create: input =>
          ({
            ref: () => RuntimePreparationRef.of(input.id),
            snapshot: () => input,
          }) as never,
        rehydrate: () => {
          throw new Error('Unexpected configuration rehydrate call.');
        },
      },
      {
        prepare: source => source as never,
      },
      {
        prepare: () => [
          {
            kind: 'tool',
            name: 'read_file',
            status: 'available',
          },
        ],
      },
      materialInputAssembler,
    );

    const configuration = preparer.prepare({
      assembly: {
        assemblyPlan: {
          runtimeExecution: { id: 'ignored-runtime-execution' },
          workspacePath: '/workspace/original',
          outputContract: 'workspace_edit_plan',
        },
      } as never,
    });

    expect(received).toEqual([
      expect.objectContaining({
        assembly: expect.objectContaining({ assemblyPlan: expect.any(Object) }),
        grants: [expect.objectContaining({ name: 'read_file' })],
      }),
    ]);
    expect(configuration.ref().toString()).toBe('configuration-from-input-assembler');
  });

  it('lets gate preparation use an injected material input assembler', () => {
    const received: unknown[] = [];
    const materialInputAssembler: RuntimeGateMaterialInputAssembly = {
      assemble(input) {
        received.push(input);
        return {
          runtimePreparationId: input.request.id,
          confidence: ExecutionConfidenceGateMaterial.from({
            decision: 'single_agent',
            score: 0.92,
            threshold: 0.7,
            dimensions: {
              ambiguity: confidenceDimension('ambiguity'),
              domainComplexity: confidenceDimension('domainComplexity'),
              risk: confidenceDimension('risk'),
              contextSufficiency: confidenceDimension('contextSufficiency'),
              executionReadiness: confidenceDimension('executionReadiness'),
              verifiability: confidenceDimension('verifiability'),
            },
            spawnBudget: 0,
            recommendedAgents: [],
            requiredApprovals: [],
            missingContext: [],
            risks: [],
            traceSummary: 'Gate material is ready.',
          }),
          blockingGuardrail: GateGuardrailMaterial.from(undefined),
        };
      },
    };
    const preparer = new DefaultRuntimeGatePreparer(
      {
        create: input =>
          ({
            ref: () => RuntimePreparationRef.of(input.id),
            clearanceReview: () => RuntimePreparationClearance.from({ canProceed: true }),
          }) as never,
        rehydrate: () => {
          throw new Error('Unexpected gate rehydrate call.');
        },
      },
      {
        prepare: source =>
          ({
            id: source.runtimePreparationId,
          }) as never,
      },
      materialInputAssembler,
    );

    const gate = preparer.prepare({
      request: {
        id: 'gate-prep-from-assembler',
      } as never,
      guardrails: {
        guardrails: [],
        hookDispatchSummaries: [],
      },
      confidence: {
        runtimeTaskProfile: { taskClass: 'unknown' },
        confidence: {},
      } as never,
    });

    expect(received).toEqual([
      expect.objectContaining({
        request: expect.objectContaining({ id: 'gate-prep-from-assembler' }),
        guardrails: expect.any(Object),
        confidence: expect.any(Object),
      }),
    ]);
    expect(gate.ref().toString()).toBe('gate-prep-from-assembler');
  });

  it('lets grant source preparation use an injected grant source assembler', () => {
    const received: unknown[] = [];
    const grantSourceAssembler: RuntimeGrantSourceAssembly = {
      assemble(input) {
        received.push(input);
        return [
          {
            kind: 'skill',
            name: 'assembled.skill',
            status: 'available',
          },
        ];
      },
    };

    const sources = new DefaultRuntimeGrantSourcePreparer(grantSourceAssembler).prepare({
      assembly: {
        assemblyPlan: {
          skillLoads: [
            {
              name: 'ignored.skill',
              status: 'selected',
            },
          ],
        },
      } as never,
    });

    expect(received).toEqual([
      expect.objectContaining({
        assembly: expect.objectContaining({
          assemblyPlan: expect.objectContaining({
            skillLoads: [expect.objectContaining({ name: 'ignored.skill' })],
          }),
        }),
      }),
    ]);
    expect(sources).toEqual([
      expect.objectContaining({
        kind: 'skill',
        name: 'assembled.skill',
      }),
    ]);
  });

  it('keeps runtime grant source preparation as application DTO adaptation', () => {
    const sources = new DefaultRuntimeGrantSourcePreparer().prepare({
      assembly: {
        assemblyPlan: {
          toolLoads: [
            {
              name: 'workspace_edit',
              status: 'requires_approval',
              capability: 'workspace.edit',
            },
          ],
          skillLoads: [],
          mcpLoads: [
            {
              name: 'filesystem',
              status: 'requires_approval',
              requiresApproval: false,
            },
          ],
          assistantHookLoads: [],
          runtimePolicyHookLoads: [],
        },
      } as never,
    });

    expect(sources).toEqual([
      {
        kind: 'tool',
        name: 'workspace_edit',
        status: 'requires_approval',
        capability: 'workspace.edit',
      },
      {
        kind: 'mcp',
        name: 'filesystem',
        status: 'requires_approval',
        requiresApproval: false,
      },
    ]);
  });
});

type RuntimePreparationMutableSnapshot = RuntimePreparationSnapshot & {
  issues: PreparationIssueSnapshot[];
};

type PreparationPackageAcceptanceMutableReviewSnapshot = ReturnType<
  PreparationPackageAcceptanceReview['snapshot']
> & {
  issueSummaries: string[];
};

type PreparationPackageDecisionMutableSnapshot = ReturnType<
  ReturnType<DefaultPreparationPackagePolicy['accept']>['snapshot']
> & {
  policyInputs: NonNullable<
    ReturnType<ReturnType<DefaultPreparationPackagePolicy['accept']>['snapshot']>['policyInputs']
  > extends readonly (infer T)[]
    ? T[]
    : never;
};

type PreparationIssueReviewMutableSnapshot = ReturnType<PreparationIssueReview['snapshot']> & {
  issues: PreparationIssueSnapshot[];
  blockingSummaries: string[];
};

type RuntimePreparationIssuesMutableSnapshot = ReturnType<
  RuntimePreparation['issueReview']
>['snapshot'] extends () => infer T
  ? T & { issues: PreparationIssueSnapshot[] }
  : never;

type RuntimePreparationMutableMaterialPlanSource = RuntimePreparationMaterialPlanSource & {
  clearance: {
    canProceed: boolean;
    interruptionReason?: string;
  };
};

type RuntimePreparationMutableClearanceSnapshot = {
  canProceed: boolean;
  interrupted: boolean;
  interruptionReason?: string;
};

type RuntimePreparationReviewMutableSnapshot = ReturnType<
  ReturnType<RuntimePreparation['preparationReview']>['snapshot']
> & {
  materialPresence: ReturnType<
    ReturnType<RuntimePreparation['preparationReview']>['snapshot']
  >['materialPresence'] & {
    missing: Array<
      | 'plan'
      | 'capabilityManifest'
      | 'contextPackage'
      | 'handoffPackage'
      | 'configuration'
      | 'gate'
      | 'clearance'
    >;
  };
  issues: ReturnType<ReturnType<RuntimePreparation['issueReview']>['snapshot']> & {
    issues: PreparationIssueSnapshot[];
  };
  runtimePackageReadiness: ReturnType<
    ReturnType<RuntimePreparation['runtimePackageReadiness']>['snapshot']
  > & {
    reasons: string[];
  };
};

const confidenceDimension = (
  id:
    | 'ambiguity'
    | 'domainComplexity'
    | 'risk'
    | 'contextSufficiency'
    | 'executionReadiness'
    | 'verifiability',
) => ({
  id,
  score: 0.9,
  weight: 0.1,
  reasons: [],
});
