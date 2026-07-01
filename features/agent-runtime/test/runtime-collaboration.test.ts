import { describe, expect, it } from 'vitest';
import {
  Checkpoint,
  Collaboration,
  CollaborationCompanionCapacity,
  CollaborationPrimaryAgentCoverage,
  CollaborationRegisteredAgentSelection,
  CollaborationWorkflowNodeTierPresence,
  CollaborationWorkflowNodes,
  type CollaborationSnapshot,
  DefaultCollaborationPlanning,
  DefaultCollaborationFactory,
  DefaultCollaborationCapabilityMatcher,
  Link,
  Participant,
  PrimaryCoveragePolicy,
  Rejection,
  RegisteredCoveragePolicy,
  SpawnBudgetPolicy,
  Step,
  StepRef,
  WorkflowStepReferences,
} from '../domain/runtime-collaboration/index.js';

describe('runtime collaboration aggregate', () => {
  it('owns participant and step assignment through the aggregate root', () => {
    const collaboration = Collaboration.open({ id: 'collab-1' });

    collaboration.assignPrimary(
      Participant.registered({
        id: 'participant-primary',
        agentId: 'primary-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-primary',
        role: 'primary',
        purpose: 'Own the user request.',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'workspace_edit_plan',
      }),
    );

    collaboration.assignDynamic(Step.assign({
      id: 'node-dynamic-test_planner',
      participantRef: 'participant-dynamic-test_planner',
      role: 'test_planner',
      purpose: 'Prepare verification plan.',
      requiredContextKinds: ['workspace_file'],
      expectedOutput: 'test_plan',
    }));

    collaboration.connect(Link.connect({
      fromNodeId: 'node-primary',
      toNodeId: 'node-dynamic-test_planner',
      handoffStrategy: 'output_summary',
      reason: 'Risky output needs verification handoff.',
    }));

    collaboration.markReady();

    const composition = collaboration.workflowComposition();
    expect(composition.snapshot()).toEqual({
      kind: 'multi_agent',
      stepCount: 2,
      hasPrimaryStep: true,
      canPrepareWorkflow: true,
      blockingReasons: [],
    });
    expect(collaboration.requiresMultipleAgents()).toBe(true);
    expect(collaboration.canPrepareWorkflow()).toBe(true);
    expect(collaboration.hasPrimaryStep()).toBe(true);
    expect(collaboration.snapshot()).toMatchObject({
      id: 'collab-1',
      state: 'ready',
      participants: [
        expect.objectContaining({ id: 'participant-primary', agentId: 'primary-agent' }),
        expect.objectContaining({ id: 'participant-dynamic-test_planner', source: 'ai-generated' }),
      ],
      steps: [
        expect.objectContaining({ id: 'node-primary', participantRef: 'participant-primary' }),
        expect.objectContaining({ id: 'node-dynamic-test_planner', participantRef: 'participant-dynamic-test_planner' }),
      ],
      links: [
        expect.objectContaining({ fromNodeId: 'node-primary', toNodeId: 'node-dynamic-test_planner' }),
      ],
    });
  });

  it('protects internal step and link invariants', () => {
    const collaboration = Collaboration.open({ id: 'collab-invariant' });

    expect(() => collaboration.markReady()).toThrow('without assigned steps');
    expect(() => collaboration.connect(Link.connect({
      fromNodeId: 'missing-a',
      toNodeId: 'missing-b',
      handoffStrategy: 'selected_context',
      reason: 'invalid',
    }))).toThrow('unknown step');

    collaboration.assignPrimary(
      Participant.registered({
        id: 'participant-primary',
        agentId: 'primary-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-primary',
        role: 'primary',
        purpose: 'Own the user request.',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'final_answer',
      }),
    );

    expect(() => collaboration.assignPrimary(
      Participant.registered({
        id: 'participant-other',
        agentId: 'other-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-other',
        role: 'primary',
        purpose: 'Duplicate step.',
        requiredContextKinds: [],
        expectedOutput: 'final_answer',
      }),
    )).toThrow('already exists');

    expect(() => collaboration.addCheckpoint(Checkpoint.forStep({
      id: 'checkpoint-missing',
      stepRef: 'node-missing',
      kind: 'review',
      reason: 'Missing step.',
    }))).toThrow('unknown step');

    expect(Collaboration.open({ id: 'collab-empty' }).workflowComposition().snapshot()).toEqual({
      kind: 'empty',
      stepCount: 0,
      hasPrimaryStep: false,
      canPrepareWorkflow: false,
      blockingReasons: ['workflow에 할당된 step이 없습니다.'],
    });
  });

  it('describes workflow step reference relationships as reusable material', () => {
    const primaryRef = StepRef.of('node-primary');
    const stepRefs = [
      primaryRef,
      StepRef.of('node-review'),
    ];
    const references = WorkflowStepReferences.from({
      stepRefs,
      primaryStepRef: primaryRef,
    });
    stepRefs.pop();

    expect(references.stepCount()).toBe(2);
    expect(references.hasPrimaryStep()).toBe(true);
    expect(references.linksTargetKnownSteps([
      Link.connect({
        fromNodeId: 'node-primary',
        toNodeId: 'node-review',
        handoffStrategy: 'output_summary',
        reason: 'Review output.',
      }),
    ])).toBe(true);
    expect(references.snapshot([
      Link.connect({
        fromNodeId: 'node-primary',
        toNodeId: 'node-missing',
        handoffStrategy: 'selected_context',
        reason: 'Invalid target.',
      }),
    ])).toEqual({
      stepCount: 2,
      hasPrimaryStep: true,
      linksTargetKnownSteps: false,
    });
  });

  it('rehydrates through a factory without exposing internal collections', () => {
    const factory = new DefaultCollaborationFactory();
    const collaboration = factory.create({ id: 'collab-factory' });
    collaboration.assignDynamic(Step.assign({
      id: 'node-dynamic-risk',
      participantRef: 'participant-dynamic-risk',
      role: 'risk_reviewer',
      purpose: 'Review risky output.',
      requiredContextKinds: ['git_diff'],
      expectedOutput: 'risk_review',
    }));
    collaboration.rejectOption(Rejection.because({
      role: 'test_planner',
      reason: 'spawn budget 1을 초과합니다.',
    }));

    const snapshot = collaboration.snapshot();
    const rehydrated = factory.rehydrate(snapshot);

    expect(rehydrated.snapshot()).toEqual(snapshot);
    expect(rehydrated.usedAgentIds()).toEqual(new Set());
  });

  it('keeps accepted collaboration entities and snapshots isolated from read mutation', () => {
    const collaboration = Collaboration.open({ id: 'collab-owned-entities' });
    collaboration.assignPrimary(
      Participant.registered({
        id: 'participant-primary',
        agentId: 'primary-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-primary',
        role: 'primary',
        purpose: 'Own the user request.',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'workspace_edit_plan',
      }),
    );
    collaboration.addCheckpoint(Checkpoint.forStep({
      id: 'checkpoint-primary',
      stepRef: 'node-primary',
      kind: 'review',
      reason: 'Review primary output.',
    }));
    collaboration.rejectOption(Rejection.because({
      role: 'test_planner',
      reason: 'spawn budget 1을 초과합니다.',
    }));

    const snapshot = collaboration.snapshot() as RuntimeWritableCollaborationSnapshot;
    snapshot.participants.push({
      id: 'participant-mutated',
      agentId: 'mutated-agent',
      tier: 'team',
      source: 'registered-agent',
    });
    snapshot.steps[0].requiredContextKinds.push('mutated_context');
    snapshot.checkpoints[0].reason = 'mutated reason';
    snapshot.rejections[0].reason = 'mutated rejection';

    expect(collaboration.agentUsage().snapshot()).toEqual({
      agentIds: ['primary-agent'],
    });
    expect(collaboration.snapshot().steps[0].requiredContextKinds).toEqual(['workspace_root']);
    expect(collaboration.snapshot().checkpoints[0].reason).toBe('Review primary output.');
    expect(collaboration.snapshot().rejections[0].reason).toBe('spawn budget 1을 초과합니다.');
  });

  it('answers used agent ids as a reusable domain value object while preserving compatibility wrapper', () => {
    const collaboration = Collaboration.open({ id: 'collab-agent-usage' });
    collaboration.assignPrimary(
      Participant.registered({
        id: 'participant-primary',
        agentId: 'primary-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-primary',
        role: 'primary',
        purpose: 'Own the user request.',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'final_answer',
      }),
    );
    collaboration.assignRegistered(
      Participant.registered({
        id: 'participant-review',
        agentId: 'review-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-review',
        participantRef: 'participant-review',
        role: 'risk_reviewer',
        purpose: 'Review risky output.',
        requiredContextKinds: ['git_diff'],
        expectedOutput: 'risk_review',
      }),
    );

    const usage = collaboration.agentUsage();
    const snapshot = usage.snapshot();

    expect(usage.includes('primary-agent')).toBe(true);
    expect(usage.includes('missing-agent')).toBe(false);
    expect(usage.usedAgentIds()).toEqual(new Set(['primary-agent', 'review-agent']));
    expect(snapshot).toEqual({
      agentIds: ['primary-agent', 'review-agent'],
    });

    (snapshot.agentIds as string[]).push('mutated-agent');

    expect(usage.snapshot()).toEqual({
      agentIds: ['primary-agent', 'review-agent'],
    });
    expect(collaboration.usedAgentIds()).toEqual(usage.usedAgentIds());
  });

  it('answers rejected collaboration options as a reusable domain value object', () => {
    const collaboration = Collaboration.open({ id: 'collab-rejected-options' });
    collaboration.rejectOption(Rejection.because({
      role: 'test_planner',
      reason: 'spawn budget 1을 초과합니다.',
    }));

    const rejectedOptions = collaboration.rejectedOptions();
    const snapshot = rejectedOptions.snapshot();
    const projected = rejectedOptions.toRejectedOptions();

    expect(rejectedOptions.count()).toBe(1);
    expect(rejectedOptions.hasRejectedOptions()).toBe(true);
    expect(projected).toEqual([{
      role: 'test_planner',
      reason: 'spawn budget 1을 초과합니다.',
    }]);
    expect(snapshot).toEqual({
      rejectedOptions: [{
        role: 'test_planner',
        reason: 'spawn budget 1을 초과합니다.',
      }],
      count: 1,
      hasRejectedOptions: true,
    });

    (snapshot.rejectedOptions as { role: string; reason: string }[])[0].reason = 'mutated';
    (projected as { role: string; reason: string }[])[0].reason = 'projected-mutated';

    expect(rejectedOptions.toRejectedOptions()).toEqual([{
      role: 'test_planner',
      reason: 'spawn budget 1을 초과합니다.',
    }]);
    expect(collaboration.snapshot().rejections).toEqual([{
      role: 'test_planner',
      reason: 'spawn budget 1을 초과합니다.',
    }]);
  });

  it('answers workflow nodes through aggregate-owned participant and step collaboration', () => {
    const collaboration = Collaboration.open({ id: 'collab-workflow-nodes' });
    collaboration.assignPrimary(
      Participant.registered({
        id: 'participant-primary',
        agentId: 'primary-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-primary',
        role: 'primary',
        purpose: 'Own the user request.',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'workspace_edit_plan',
      }),
    );
    collaboration.assignDynamic(Step.assign({
      id: 'node-dynamic-risk',
      participantRef: 'participant-dynamic-risk',
      role: 'risk_reviewer',
      purpose: 'Review risky output.',
      requiredContextKinds: ['git_diff'],
      expectedOutput: 'risk_review',
    }));

    const workflowNodes = collaboration.workflowNodes();
    const nodes = workflowNodes.nodes();
    const snapshot = workflowNodes.snapshot();

    expect(workflowNodes.count()).toBe(2);
    expect(workflowNodes.hasNodes()).toBe(true);
    expect(workflowNodes.requiresDynamicAgents()).toBe(true);
    expect(workflowNodes.tierPresence().snapshot()).toEqual({
      dynamicNodeCount: 1,
      requiresDynamicAgents: true,
    });
    expect(CollaborationWorkflowNodeTierPresence.from(nodes).dynamicNodeCount()).toBe(1);
    expect(nodes).toEqual([{
      nodeId: 'node-primary',
      agentId: 'primary-agent',
      tier: 'team',
      role: 'primary',
      purpose: 'Own the user request.',
      source: 'registered-agent',
      requiredContextKinds: ['workspace_root'],
      expectedOutput: 'workspace_edit_plan',
    }, {
      nodeId: 'node-dynamic-risk',
      agentId: undefined,
      tier: 'dynamic',
      role: 'risk_reviewer',
      purpose: 'Review risky output.',
      source: 'ai-generated',
      requiredContextKinds: ['git_diff'],
      expectedOutput: 'risk_review',
    }]);

    (nodes[0].requiredContextKinds as string[]).push('mutated');
    (snapshot.nodes[1].requiredContextKinds as string[]).push('snapshot-mutated');

    expect(workflowNodes.nodes()[0].requiredContextKinds).toEqual(['workspace_root']);
    expect(workflowNodes.snapshot().nodes[1].requiredContextKinds).toEqual(['git_diff']);
  });

  it('protects workflow node materialization when a step references an unknown participant', () => {
    expect(() => CollaborationWorkflowNodes.from({
      participants: [],
      steps: [
        Step.assign({
          id: 'node-missing-participant',
          participantRef: 'participant-missing',
          role: 'risk_reviewer',
          purpose: 'Review risky output.',
          requiredContextKinds: ['git_diff'],
          expectedOutput: 'risk_review',
        }),
      ],
    })).toThrow('references unknown participant');
  });

  it('answers handoff links and workflow checkpoints as reusable domain value objects', () => {
    const collaboration = Collaboration.open({ id: 'collab-handoff-links' });
    collaboration.assignPrimary(
      Participant.registered({
        id: 'participant-primary',
        agentId: 'primary-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-primary',
        role: 'primary',
        purpose: 'Own the user request.',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'workspace_edit_plan',
      }),
    );
    collaboration.assignDynamic(Step.assign({
      id: 'node-dynamic-risk',
      participantRef: 'participant-dynamic-risk',
      role: 'risk_reviewer',
      purpose: 'Review risky output.',
      requiredContextKinds: ['git_diff'],
      expectedOutput: 'risk_review',
    }));
    collaboration.connect(Link.connect({
      fromNodeId: 'node-primary',
      toNodeId: 'node-dynamic-risk',
      handoffStrategy: 'output_summary',
      reason: 'Risky output needs verification handoff.',
    }));
    collaboration.addCheckpoint(Checkpoint.forStep({
      id: 'checkpoint-risk',
      stepRef: 'node-dynamic-risk',
      kind: 'review',
      reason: 'Review risky output before final response.',
    }));

    const handoffLinks = collaboration.handoffLinks();
    const workflowCheckpoints = collaboration.workflowCheckpoints();
    const handoffSnapshot = handoffLinks.snapshot();
    const checkpointSnapshot = workflowCheckpoints.snapshot();
    const links = handoffLinks.toHandoffLinks() as RuntimeWritableCollaborationLinks;
    const checkpoints = workflowCheckpoints.toCheckpoints() as RuntimeWritableCollaborationCheckpoints;

    expect(handoffLinks.count()).toBe(1);
    expect(handoffLinks.hasLinks()).toBe(true);
    expect(handoffLinks.handoffStrategies()).toEqual(['output_summary']);
    expect(handoffSnapshot).toEqual({
      links: [{
        fromNodeId: 'node-primary',
        toNodeId: 'node-dynamic-risk',
        handoffStrategy: 'output_summary',
        reason: 'Risky output needs verification handoff.',
      }],
      count: 1,
      hasLinks: true,
      handoffStrategies: ['output_summary'],
    });
    expect(workflowCheckpoints.count()).toBe(1);
    expect(workflowCheckpoints.hasCheckpoints()).toBe(true);
    expect(workflowCheckpoints.kinds()).toEqual(['review']);
    expect(checkpointSnapshot).toEqual({
      checkpoints: [{
        id: 'checkpoint-risk',
        stepRef: 'node-dynamic-risk',
        kind: 'review',
        reason: 'Review risky output before final response.',
      }],
      count: 1,
      hasCheckpoints: true,
      kinds: ['review'],
    });

    links[0].reason = 'mutated link';
    checkpoints[0].reason = 'mutated checkpoint';
    (handoffSnapshot.links as RuntimeWritableCollaborationLinks)[0].reason = 'mutated snapshot link';
    (checkpointSnapshot.checkpoints as RuntimeWritableCollaborationCheckpoints)[0].reason = 'mutated snapshot checkpoint';

    expect(collaboration.linksSnapshot()).toEqual([{
      fromNodeId: 'node-primary',
      toNodeId: 'node-dynamic-risk',
      handoffStrategy: 'output_summary',
      reason: 'Risky output needs verification handoff.',
    }]);
    expect(collaboration.checkpointsSnapshot()).toEqual([{
      id: 'checkpoint-risk',
      stepRef: 'node-dynamic-risk',
      kind: 'review',
      reason: 'Review risky output before final response.',
    }]);
    expect(collaboration.snapshot()).toMatchObject({
      links: [{
        fromNodeId: 'node-primary',
        toNodeId: 'node-dynamic-risk',
        handoffStrategy: 'output_summary',
        reason: 'Risky output needs verification handoff.',
      }],
      checkpoints: [{
        id: 'checkpoint-risk',
        stepRef: 'node-dynamic-risk',
        kind: 'review',
        reason: 'Review risky output before final response.',
      }],
    });
  });

  it('answers workflow plan material without exposing scattered projection reads', () => {
    const collaboration = Collaboration.open({ id: 'collab-plan-material' });
    collaboration.assignPrimary(
      Participant.registered({
        id: 'participant-primary',
        agentId: 'primary-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-primary',
        role: 'primary',
        purpose: 'Own the user request.',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'workspace_edit_plan',
      }),
    );
    collaboration.assignDynamic(Step.assign({
      id: 'node-dynamic-risk',
      participantRef: 'participant-dynamic-risk',
      role: 'risk_reviewer',
      purpose: 'Review risky output.',
      requiredContextKinds: ['git_diff'],
      expectedOutput: 'risk_review',
    }));
    collaboration.connect(Link.connect({
      fromNodeId: 'node-primary',
      toNodeId: 'node-dynamic-risk',
      handoffStrategy: 'output_summary',
      reason: 'Risky output needs verification handoff.',
    }));
    collaboration.rejectOption(Rejection.because({
      role: 'context_scout',
      reason: 'spawn budget 2을 초과합니다.',
    }));

    const material = collaboration.workflowPlanMaterial();
    const snapshot = material.snapshot() as RuntimeWritableCollaborationPlanMaterialSnapshot;
    const nodes = material.nodes() as RuntimeWritableCollaborationNodes;
    const edges = material.edges() as RuntimeWritableCollaborationLinks;
    const rejectedOptions = material.rejectedOptionItems() as RuntimeWritableCollaborationRejections;

    expect(material.workflowNodes().count()).toBe(2);
    expect(material.handoffLinks().count()).toBe(1);
    expect(material.rejectedOptions().count()).toBe(1);
    expect(snapshot).toMatchObject({
      nodeCount: 2,
      edgeCount: 1,
      rejectedOptionCount: 1,
    });

    nodes[0].requiredContextKinds.push('mutated-node');
    edges[0].reason = 'mutated edge';
    rejectedOptions[0].reason = 'mutated rejection';
    snapshot.nodes[0].requiredContextKinds.push('mutated-snapshot-node');
    snapshot.edges[0].reason = 'mutated snapshot edge';
    snapshot.rejectedOptions[0].reason = 'mutated snapshot rejection';

    expect(material.nodes()[0]?.requiredContextKinds).toEqual(['workspace_root']);
    expect(material.edges()[0]?.reason).toBe('Risky output needs verification handoff.');
    expect(material.rejectedOptionItems()[0]?.reason).toBe('spawn budget 2을 초과합니다.');
  });

  it('connects planned handoffs through the aggregate root', () => {
    const collaboration = Collaboration.open({ id: 'collab-planned-handoffs' });
    collaboration.assignPrimary(
      Participant.registered({
        id: 'participant-primary',
        agentId: 'primary-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-primary',
        role: 'primary',
        purpose: 'Own the user request.',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'workspace_edit_plan',
      }),
    );
    collaboration.assignDynamic(Step.assign({
      id: 'node-dynamic-risk',
      participantRef: 'participant-dynamic-risk',
      role: 'risk_reviewer',
      purpose: 'Review risky output.',
      requiredContextKinds: ['git_diff'],
      expectedOutput: 'risk_review',
    }));

    collaboration.connectPlannedHandoffs([{
      fromNodeId: 'node-primary',
      toNodeId: 'node-dynamic-risk',
      handoffStrategy: 'output_summary',
      reason: 'Risky output needs verification handoff.',
    }]);

    expect(collaboration.handoffLinks().snapshot()).toEqual({
      links: [{
        fromNodeId: 'node-primary',
        toNodeId: 'node-dynamic-risk',
        handoffStrategy: 'output_summary',
        reason: 'Risky output needs verification handoff.',
      }],
      count: 1,
      hasLinks: true,
      handoffStrategies: ['output_summary'],
    });
    expect(() => collaboration.connectPlannedHandoffs([{
      fromNodeId: 'node-primary',
      toNodeId: 'node-missing',
      handoffStrategy: 'selected_context',
      reason: 'Invalid planned handoff.',
    }])).toThrow('unknown step');
  });

  it('plans handoffs through a policy while keeping the transition on the aggregate root', () => {
    const collaboration = Collaboration.open({ id: 'collab-policy-handoffs' });
    collaboration.assignPrimary(
      Participant.registered({
        id: 'participant-primary',
        agentId: 'primary-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-primary',
        role: 'primary',
        purpose: 'Own the user request.',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'workspace_edit_plan',
      }),
    );
    collaboration.assignDynamic(Step.assign({
      id: 'node-dynamic-risk',
      participantRef: 'participant-dynamic-risk',
      role: 'risk_reviewer',
      purpose: 'Review risky output.',
      requiredContextKinds: ['git_diff'],
      expectedOutput: 'risk_review',
    }));

    collaboration.planHandoffsWith({
      edgesFor(nodes) {
        const [primary, companion] = nodes;
        return primary && companion
          ? [{
              fromNodeId: primary.nodeId,
              toNodeId: companion.nodeId,
              handoffStrategy: 'output_summary',
              reason: `${companion.role} receives primary output summary.`,
            }]
          : [];
      },
    });

    expect(collaboration.handoffLinks().snapshot()).toEqual({
      links: [{
        fromNodeId: 'node-primary',
        toNodeId: 'node-dynamic-risk',
        handoffStrategy: 'output_summary',
        reason: 'risk_reviewer receives primary output summary.',
      }],
      count: 1,
      hasLinks: true,
      handoffStrategies: ['output_summary'],
    });
  });

  it('keeps workflow composition blocking reasons isolated from read mutation', () => {
    const collaboration = Collaboration.open({ id: 'collab-empty-composition' });
    const composition = collaboration.workflowComposition();
    const blockingReasons = composition.blockingReasons() as string[];

    blockingReasons.push('mutated');

    expect(composition.blockingReasons()).toEqual(['workflow에 할당된 step이 없습니다.']);
    expect(composition.snapshot()).toEqual({
      kind: 'empty',
      stepCount: 0,
      hasPrimaryStep: false,
      canPrepareWorkflow: false,
      blockingReasons: ['workflow에 할당된 step이 없습니다.'],
    });
  });

  it('keeps collaboration selection decisions in policies', () => {
    const primaryCoverage = new PrimaryCoveragePolicy();
    const primaryCoverageDecision = primaryCoverage.decisionFor({
      coverageRatio: 0.69,
      threshold: 0.7,
    });

    expect(primaryCoverageDecision.coversNeed()).toBe(false);
    expect(primaryCoverageDecision.rejectionReason())
      .toBe('primary agent coverage 0.69가 기준 0.70에 부족합니다.');
    expect(primaryCoverageDecision.snapshot()).toEqual({
      coverageRatio: 0.69,
      threshold: 0.7,
      coversNeed: false,
      rejectionReason: 'primary agent coverage 0.69가 기준 0.70에 부족합니다.',
    });
    expect(primaryCoverage.covers({
      coverageRatio: 0.7,
      threshold: 0.7,
    })).toBe(true);
    expect(primaryCoverage.covers({
      coverageRatio: 0.69,
      threshold: 0.7,
    })).toBe(false);

    const spawnBudget = new SpawnBudgetPolicy();
    const budgetedCollaboration = Collaboration.open({ id: 'collab-budget' });
    budgetedCollaboration.assignPrimary(
      Participant.registered({
        id: 'participant-primary',
        agentId: 'primary-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-primary',
        role: 'primary',
        purpose: 'Own the user request.',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'final_answer',
      }),
    );
    budgetedCollaboration.assignDynamic(Step.assign({
      id: 'node-dynamic-risk',
      participantRef: 'participant-dynamic-risk',
      role: 'risk_reviewer',
      purpose: 'Review risk.',
      requiredContextKinds: ['git_diff'],
      expectedOutput: 'risk_review',
    }));

    const decision = spawnBudget.decisionFor({
      composition: budgetedCollaboration.workflowComposition(),
      limit: 1,
      maxCompanionNodes: 1,
    });

    expect(decision.canAddCompanion()).toBe(false);
    expect(decision.rejectionReason()).toBe('spawn budget 1을 초과합니다.');
    expect(decision.snapshot()).toEqual({
      currentStepCount: 2,
      companionCount: 1,
      maxCompanionNodes: 1,
      canAddCompanion: false,
      rejectionReason: 'spawn budget 1을 초과합니다.',
    });
    expect(spawnBudget.canAddCompanion({
      currentStepCount: 1,
      hasPrimaryStep: true,
      maxCompanionNodes: 1,
    })).toBe(true);
    expect(spawnBudget.canAddCompanion({
      currentStepCount: 2,
      hasPrimaryStep: true,
      maxCompanionNodes: 1,
    })).toBe(false);
    expect(spawnBudget.rejectionReason({ limit: 2 })).toBe('spawn budget 2을 초과합니다.');

    const registeredCoverage = new RegisteredCoveragePolicy();
    const registeredSelection = registeredCoverage.decisionFor({
      threshold: 0.7,
      candidates: [
        { agentId: 'agent-low', score: 0.69 },
        {
          agentId: 'agent-fit',
          score: 0.8,
          reasons: ['matches role'],
        },
      ],
    });
    const selectedCandidate = registeredSelection.selectedCandidate() as {
      readonly agentId: string;
      readonly score: number;
      readonly reasons: string[];
    };

    expect(registeredSelection.selected()).toBe(true);
    expect(registeredSelection.selectedAgentId()).toBe('agent-fit');
    expect(selectedCandidate).toEqual({
      agentId: 'agent-fit',
      score: 0.8,
      reasons: ['matches role'],
    });
    expect(registeredSelection.snapshot()).toEqual({
      threshold: 0.7,
      candidateCount: 2,
      selectedAgentId: 'agent-fit',
      selectedScore: 0.8,
    });

    selectedCandidate.reasons.push('mutated');

    expect(registeredSelection.selectedCandidate()).toEqual({
      agentId: 'agent-fit',
      score: 0.8,
      reasons: ['matches role'],
    });
    expect(registeredCoverage.bestCandidate({
      threshold: 0.7,
      candidates: [
        { agentId: 'agent-low', score: 0.69 },
        { agentId: 'agent-fit', score: 0.8 },
      ],
    })).toEqual({ agentId: 'agent-fit', score: 0.8 });
    expect(registeredCoverage.decisionFor({
      threshold: 0.9,
      candidates: [
        { agentId: 'agent-fit', score: 0.8 },
      ],
    }).snapshot()).toEqual({
      threshold: 0.9,
      candidateCount: 1,
      rejectionReason: 'registered agent coverage가 기준 0.90에 도달하지 못했습니다.',
    });
  });

  it('expresses primary agent coverage as reusable planning material', () => {
    const policy = new PrimaryCoveragePolicy();
    const covered = CollaborationPrimaryAgentCoverage.fromDecision(policy.decisionFor({
      coverageRatio: 0.72,
      threshold: 0.7,
    }));
    const uncovered = CollaborationPrimaryAgentCoverage.fromDecision(policy.decisionFor({
      coverageRatio: 0.69,
      threshold: 0.7,
    }));

    expect(covered.coversNeed()).toBe(true);
    expect(covered.rejectionReason()).toBeUndefined();
    expect(covered.snapshot()).toEqual({
      coverageRatio: 0.72,
      threshold: 0.7,
      coversNeed: true,
      rejectionReason: undefined,
    });

    expect(uncovered.coversNeed()).toBe(false);
    expect(uncovered.rejectionReason())
      .toBe('primary agent coverage 0.69가 기준 0.70에 부족합니다.');
    expect(uncovered.snapshot()).toEqual({
      coverageRatio: 0.69,
      threshold: 0.7,
      coversNeed: false,
      rejectionReason: 'primary agent coverage 0.69가 기준 0.70에 부족합니다.',
    });
  });

  it('expresses companion capacity as reusable planning material', () => {
    const spawnBudget = new SpawnBudgetPolicy();
    const collaboration = Collaboration.open({ id: 'collab-companion-capacity' });
    collaboration.assignPrimary(
      Participant.registered({
        id: 'participant-primary',
        agentId: 'primary-agent',
        tier: 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-primary',
        role: 'primary',
        purpose: 'Own the user request.',
        requiredContextKinds: ['workspace_root'],
        expectedOutput: 'final_answer',
      }),
    );

    const openCapacity = CollaborationCompanionCapacity.fromDecision(spawnBudget.decisionFor({
      composition: collaboration.workflowComposition(),
      limit: 2,
      maxCompanionNodes: 1,
    }));

    collaboration.assignDynamic(Step.assign({
      id: 'node-dynamic-risk',
      participantRef: 'participant-dynamic-risk',
      role: 'risk_reviewer',
      purpose: 'Review risk.',
      requiredContextKinds: ['git_diff'],
      expectedOutput: 'risk_review',
    }));

    const fullCapacity = CollaborationCompanionCapacity.fromDecision(spawnBudget.decisionFor({
      composition: collaboration.workflowComposition(),
      limit: 2,
      maxCompanionNodes: 1,
    }));

    expect(openCapacity.canAcceptCompanion()).toBe(true);
    expect(openCapacity.rejectionReason()).toBeUndefined();
    expect(fullCapacity.canAcceptCompanion()).toBe(false);
    expect(fullCapacity.rejectionReason()).toBe('spawn budget 2을 초과합니다.');
  });

  it('expresses registered agent selection as reusable planning material', () => {
    const decision = new RegisteredCoveragePolicy().decisionFor({
      threshold: 0.7,
      candidates: [{
        agentId: 'risk-agent',
        score: 0.9,
        matchedCapabilities: ['risk.review'],
        matchedOutputKinds: ['risk_review'],
        matchedContextKinds: ['git_diff'],
        reasons: ['capabilities=risk.review'],
      }],
    });
    const selection = CollaborationRegisteredAgentSelection.from({
      decision,
      agents: [{
        id: 'risk-agent',
        tier: 'team',
        scope: ['risk'],
        outputKinds: ['risk_review'],
      }],
    });

    const selectedCandidate = selection.selectedCandidate();
    const selectedAgent = selection.agent();

    expect(selection.selected()).toBe(true);
    expect(selection.rejectionReason()).toBeUndefined();
    expect(selectedCandidate).toEqual({
      agentId: 'risk-agent',
      score: 0.9,
      matchedCapabilities: ['risk.review'],
      matchedOutputKinds: ['risk_review'],
      matchedContextKinds: ['git_diff'],
      reasons: ['capabilities=risk.review'],
    });
    expect(selectedAgent).toEqual({
      id: 'risk-agent',
      tier: 'team',
      scope: ['risk'],
      outputKinds: ['risk_review'],
    });

    (selectedCandidate?.reasons as string[]).push('mutated-reason');
    (selectedAgent?.scope as string[]).push('mutated-scope');

    expect(selection.selectedCandidate()?.reasons).toEqual(['capabilities=risk.review']);
    expect(selection.agent()?.scope).toEqual(['risk']);
  });

  it('rejects registered agent selection when the selected candidate is not in the agent catalog', () => {
    const decision = new RegisteredCoveragePolicy().decisionFor({
      threshold: 0.7,
      candidates: [{
        agentId: 'missing-agent',
        score: 0.9,
        matchedCapabilities: ['risk.review'],
        matchedOutputKinds: [],
        matchedContextKinds: [],
        reasons: ['coverage'],
      }],
    });
    const selection = CollaborationRegisteredAgentSelection.from({
      decision,
      agents: [],
    });

    expect(selection.selected()).toBe(false);
    expect(selection.agent()).toBeUndefined();
    expect(selection.rejectionReason()).toBe('selected registered agent missing-agent is not available.');
  });

  it('plans collaboration through coverage and policies without exposing internal entities', () => {
    const collaboration = Collaboration.open({ id: 'collab-planning' });

    const planning = new DefaultCollaborationPlanning(
      {
        match({ agents }) {
          const candidate = agents.find(agent => agent.id === 'risk-agent');
          return {
            requiredCapabilities: ['risk.review'],
            coveredCapabilities: candidate ? ['risk.review'] : [],
            missingCapabilities: candidate ? [] : ['risk.review'],
            coverageRatio: candidate ? 0.9 : 0,
            candidateScores: candidate
              ? [{
                  agentId: candidate.id,
                  score: 0.9,
                  matchedCapabilities: ['risk.review'],
                  matchedOutputKinds: [],
                  matchedContextKinds: [],
                  reasons: ['test coverage'],
                }]
              : [],
          };
        },
      },
      new PrimaryCoveragePolicy(),
      new SpawnBudgetPolicy(),
      new RegisteredCoveragePolicy(),
    );

    planning.plan({
      collaboration,
      needs: [{
        role: 'risk_reviewer',
        reason: 'risk evidence requires review.',
        evidenceIds: ['risk.low'],
        expectedOutput: 'risk_review',
        requiredCapabilities: ['risk.review'],
        requiredContextKinds: ['git_diff'],
        priority: 'required',
      }],
      availableAgents: [
        { id: 'risk-agent', tier: 'team', scope: ['risk'] },
      ],
      primaryAgent: { id: 'primary-agent', tier: 'team', scope: ['primary'] },
      primaryExpectedOutput: 'final_answer',
      spawnBudget: {
        limit: 2,
        maxCompanionNodes: 1,
      },
      policy: {
        primaryCoverageThreshold: 0.7,
        registeredCoverageThreshold: 0.7,
      },
    });

    expect(collaboration.snapshot()).toMatchObject({
      steps: [
        expect.objectContaining({ id: 'node-primary' }),
        expect.objectContaining({ id: 'node-risk_reviewer', role: 'risk_reviewer' }),
      ],
      participants: [
        expect.objectContaining({ agentId: 'primary-agent' }),
        expect.objectContaining({ agentId: 'risk-agent' }),
      ],
      rejections: [],
    });
  });

  it('matches collaboration capability coverage as a domain service', () => {
    const matcher = new DefaultCollaborationCapabilityMatcher();
    const coverage = matcher.match({
      need: {
        role: 'risk_reviewer',
        reason: 'Risk review is needed.',
        evidenceIds: ['confidence.risk.low'],
        expectedOutput: 'risk_review',
        requiredCapabilities: ['risk.review', 'quality.evaluate'],
        requiredContextKinds: ['git_diff'],
        priority: 'required',
      },
      agents: [{
        id: 'used-risk',
        tier: 'team',
        scope: ['risk'],
      }, {
        id: 'risk-agent',
        tier: 'team',
        scope: ['risk'],
        outputKinds: ['risk_review'],
        skills: ['git_diff'],
      }],
      usedAgentIds: new Set(['used-risk']),
    });

    expect(coverage.requiredCapabilities).toEqual(['risk.review', 'quality.evaluate']);
    expect(coverage.coveredCapabilities).toEqual(['risk.review', 'quality.evaluate']);
    expect(coverage.missingCapabilities).toEqual([]);
    expect(coverage.coverageRatio).toBe(1);
    expect(coverage.candidateScores).toEqual([{
      agentId: 'risk-agent',
      score: 1,
      matchedCapabilities: ['risk.review', 'quality.evaluate'],
      matchedOutputKinds: ['risk_review'],
      matchedContextKinds: ['git_diff'],
      reasons: [
        'capabilities=risk.review,quality.evaluate',
        'output=risk_review',
        'context=git_diff',
      ],
    }]);
  });
});

type RuntimeWritableCollaborationSnapshot = Omit<
  CollaborationSnapshot,
  'participants' | 'steps' | 'checkpoints' | 'rejections'
> & {
  participants: CollaborationSnapshot['participants'][number][];
  steps: Array<Omit<CollaborationSnapshot['steps'][number], 'requiredContextKinds'> & {
    requiredContextKinds: string[];
  }>;
  checkpoints: Array<{
    id: string;
    stepRef: string;
    kind: CollaborationSnapshot['checkpoints'][number]['kind'];
    reason: string;
  }>;
  rejections: Array<{
    role: string;
    reason: string;
  }>;
};

type RuntimeWritableCollaborationLinks = Array<{
  fromNodeId: string;
  toNodeId: string;
  handoffStrategy: CollaborationSnapshot['links'][number]['handoffStrategy'];
  reason: string;
}>;

type RuntimeWritableCollaborationNodes = Array<{
  nodeId: string;
  agentId?: string;
  tier: CollaborationSnapshot['participants'][number]['tier'];
  role: string;
  purpose: string;
  source: CollaborationSnapshot['participants'][number]['source'];
  requiredContextKinds: string[];
  expectedOutput: CollaborationSnapshot['steps'][number]['expectedOutput'];
}>;

type RuntimeWritableCollaborationRejections = Array<{
  role: string;
  reason: string;
}>;

type RuntimeWritableCollaborationPlanMaterialSnapshot = {
  nodes: RuntimeWritableCollaborationNodes;
  edges: RuntimeWritableCollaborationLinks;
  rejectedOptions: RuntimeWritableCollaborationRejections;
  nodeCount: number;
  edgeCount: number;
  rejectedOptionCount: number;
};

type RuntimeWritableCollaborationCheckpoints = Array<{
  id: string;
  stepRef: string;
  kind: CollaborationSnapshot['checkpoints'][number]['kind'];
  reason: string;
}>;
