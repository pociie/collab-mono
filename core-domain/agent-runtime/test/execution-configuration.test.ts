import { describe, expect, it } from 'vitest';
import {
  Approval,
  Boundary,
  CapabilityGrantSourceSet,
  CapabilityGrantSourceDecision,
  CapabilityGrantSourceReview,
  Configuration,
  Contract,
  DefaultApprovalRequirementPreparation,
  DefaultBoundaryPreparation,
  DefaultCapabilityGrantPreparation,
  DefaultConfigurationFactory,
  DefaultConfigurationMaterialPreparation,
  DefaultContractPreparation,
  DefaultExecutionConfigurationCompatibilityPolicy,
  Grant,
  ConfigurationMissingApprovalReasons,
  SelectedAgentCapabilityGrantPolicy,
} from '../domain/execution-configuration/index.js';

describe('Configuration', () => {
  it('allows grants that fit the configured boundary', () => {
    const configuration = Configuration.create({
      id: 'configuration-1',
      boundary: Boundary.permitKinds({
        allowedGrantKinds: ['tool', 'skill'],
      }),
    });

    configuration.allow(Grant.of({
      id: 'tool-read',
      kind: 'tool',
      name: 'read_file',
      capability: 'file.read',
    }));

    expect(configuration.snapshot().grants).toMatchObject([
      {
        id: { id: 'tool-read' },
        kind: 'tool',
        name: 'read_file',
        capability: 'file.read',
      },
    ]);
  });

  it('rejects grants outside the configured boundary', () => {
    const configuration = Configuration.create({
      id: 'configuration-1',
      boundary: Boundary.permitKinds({
        allowedGrantKinds: ['skill'],
      }),
    });

    expect(() => configuration.allow(Grant.of({
      id: 'tool-write',
      kind: 'tool',
      name: 'write_file',
      capability: 'file.write',
    }))).toThrow('Grant exceeds configured runtime boundary');
  });

  it('requires approvals to target known grants', () => {
    const configuration = Configuration.create({ id: 'configuration-1' });
    const grant = Grant.of({
      id: 'mcp-server',
      kind: 'mcp',
      name: 'filesystem',
      requiresApproval: true,
    });

    configuration.allow(grant);
    configuration.requireApproval(Approval.of({
      id: 'approval-1',
      grantRef: grant.ref(),
      reason: 'MCP descriptor requires approval.',
    }));

    expect(configuration.requiresApproval()).toBe(true);
    expect(configuration.approvalRequirement().snapshot()).toEqual({
      required: true,
      reasons: [
        'mcp-server requires approval before runtime execution.',
        'MCP descriptor requires approval.',
      ],
    });
    expect(configuration.snapshot().approvals).toMatchObject([
      {
        id: 'approval-1',
        grantRef: { id: 'mcp-server' },
        granted: false,
      },
    ]);
  });

  it('owns approvals accepted after creation', () => {
    const configuration = Configuration.create({ id: 'configuration-1' });
    const grant = Grant.of({
      id: 'mcp-server',
      kind: 'mcp',
      name: 'filesystem',
      requiresApproval: true,
    });
    const approval = Approval.of({
      id: 'approval-1',
      grantRef: grant.ref(),
      reason: 'MCP descriptor requires approval.',
    });

    configuration.allow(grant);
    configuration.requireApproval(approval);
    approval.grant();

    expect(configuration.snapshot().approvals[0]?.granted).toBe(false);
    expect(configuration.requiresApproval()).toBe(true);
  });

  it('owns approvals provided during creation', () => {
    const grant = Grant.of({
      id: 'mcp-server',
      kind: 'mcp',
      name: 'filesystem',
      requiresApproval: true,
    });
    const approval = Approval.of({
      id: 'approval-1',
      grantRef: grant.ref(),
      reason: 'MCP descriptor requires approval.',
    });
    const configuration = Configuration.create({
      id: 'configuration-1',
      grants: [grant],
      approvals: [approval],
    });

    approval.grant();

    expect(configuration.snapshot().approvals[0]?.granted).toBe(false);
    expect(configuration.requiresApproval()).toBe(true);
  });

  it('describes contract, grant, and open approval exposure as reusable value objects', () => {
    const grant = Grant.of({
      id: 'mcp-server',
      kind: 'mcp',
      name: 'filesystem',
      requiresApproval: true,
    });
    const approval = Approval.of({
      id: 'approval-1',
      grantRef: grant.ref(),
      reason: 'MCP descriptor requires approval.',
    });

    expect(Contract.workspaceEditPlan().approvalExposure().snapshot()).toEqual({
      required: true,
      reason: 'Runtime output contract requires approval.',
    });
    expect(Contract.text().approvalExposure().snapshot()).toEqual({
      required: false,
    });
    expect(grant.approvalExposure().snapshot()).toEqual({
      required: true,
      reason: 'mcp-server requires approval before runtime execution.',
    });
    expect(approval.openExposure().snapshot()).toEqual({
      required: true,
      reason: 'MCP descriptor requires approval.',
    });

    approval.grant();

    expect(approval.openExposure().snapshot()).toEqual({
      required: false,
    });
  });

  it('exposes grants and approvals as reusable read value objects', () => {
    const configuration = Configuration.create({ id: 'configuration-1' });
    const mcpGrant = Grant.of({
      id: 'mcp-server',
      kind: 'mcp',
      name: 'filesystem',
      requiresApproval: true,
    });
    const toolGrant = Grant.of({
      id: 'tool-read',
      kind: 'tool',
      name: 'read_file',
      capability: 'file.read',
    });

    configuration.allow(mcpGrant);
    configuration.allow(toolGrant);
    configuration.requireApproval(Approval.of({
      id: 'approval-1',
      grantRef: mcpGrant.ref(),
      reason: 'MCP descriptor requires approval.',
    }));

    const grants = configuration.grantReview();
    const approvals = configuration.approvalReview();

    expect(grants.grantCount()).toBe(2);
    expect(grants.approvalRequiredCount()).toBe(1);
    expect(grants.hasApprovalRequiredGrant()).toBe(true);
    expect(grants.approvalRequiredGrantRefs()).toEqual(['mcp-server']);
    expect(grants.grantRefs()).toEqual(['mcp-server', 'tool-read']);
    expect(grants.snapshot()).toMatchObject({
      grantCount: 2,
      approvalRequiredCount: 1,
      approvalRequiredGrantRefs: ['mcp-server'],
      grantRefs: ['mcp-server', 'tool-read'],
    });

    expect(approvals.approvalCount()).toBe(1);
    expect(approvals.openApprovalCount()).toBe(1);
    expect(approvals.hasOpenApprovals()).toBe(true);
    expect(approvals.openApprovalGrantRefs()).toEqual(['mcp-server']);
    expect(approvals.grantRefs()).toEqual(['mcp-server']);
    expect(approvals.snapshot()).toMatchObject({
      approvalCount: 1,
      openApprovalCount: 1,
      openApprovalGrantRefs: ['mcp-server'],
      grantRefs: ['mcp-server'],
    });

    const grantSnapshot = grants.snapshot() as ConfigurationGrantsMutableSnapshot;
    const approvalSnapshot = approvals.snapshot() as ConfigurationApprovalsMutableSnapshot;
    grantSnapshot.grants.push({
      id: { id: 'mutated' },
      kind: 'tool',
      name: 'mutated',
      requiresApproval: false,
    });
    approvalSnapshot.approvals.push({
      id: 'mutated',
      grantRef: { id: 'mutated' },
      reason: 'mutated',
      granted: false,
    });

    expect(grants.grantCount()).toBe(2);
    expect(approvals.approvalCount()).toBe(1);
    expect(configuration.grantsSnapshot()).toHaveLength(2);
    expect(configuration.approvalsSnapshot()).toHaveLength(1);
  });

  it('assembles runtime capability loads as grant source material', () => {
    const sourceSet = CapabilityGrantSourceSet.fromRuntimeLoads({
      toolLoads: [
        {
          name: 'workspace_edit',
          status: 'requires_approval',
          capability: 'workspace.edit',
        },
      ],
      skillLoads: [
        {
          name: 'refactor',
          status: 'loaded',
        },
      ],
      mcpLoads: [
        {
          name: 'filesystem',
          status: 'loaded',
          requiresApproval: true,
        },
      ],
      assistantHookLoads: [
        {
          name: 'guardrail',
          status: 'loaded',
        },
      ],
      runtimePolicyHookLoads: [
        {
          name: 'sandbox',
          status: 'loaded',
        },
      ],
    });

    const snapshot = sourceSet.snapshot() as CapabilityGrantSourceSetMutableSnapshot;
    snapshot.sources.push({
      kind: 'tool',
      name: 'mutated',
      status: 'loaded',
    });

    expect(sourceSet.sourceCount()).toBe(5);
    expect(sourceSet.sources()).toEqual([
      {
        kind: 'tool',
        name: 'workspace_edit',
        status: 'requires_approval',
        capability: 'workspace.edit',
      },
      {
        kind: 'skill',
        name: 'refactor',
        status: 'loaded',
      },
      {
        kind: 'mcp',
        name: 'filesystem',
        status: 'loaded',
        requiresApproval: true,
      },
      {
        kind: 'assistant_hook',
        name: 'guardrail',
        status: 'loaded',
      },
      {
        kind: 'runtime_policy_hook',
        name: 'sandbox',
        status: 'loaded',
      },
    ]);
  });

  it('does not allow approvals for unknown grants', () => {
    const configuration = Configuration.create({ id: 'configuration-1' });
    const grant = Grant.of({
      id: 'mcp-server',
      kind: 'mcp',
      name: 'filesystem',
    });

    expect(() => configuration.requireApproval(Approval.of({
      id: 'approval-1',
      grantRef: grant.ref(),
      reason: 'MCP descriptor requires approval.',
    }))).toThrow('Approval must target a known runtime grant');
  });

  it('does not silently constrain a boundary that invalidates existing grants', () => {
    const configuration = Configuration.create({ id: 'configuration-1' });
    configuration.allow(Grant.of({
      id: 'runtime-hook',
      kind: 'runtime_policy_hook',
      name: 'validateHandoffPackage',
    }));

    expect(() => configuration.constrainTo(Boundary.permitKinds({
      allowedGrantKinds: ['skill'],
    }))).toThrow('Boundary cannot invalidate existing grants silently');
  });

  it('answers existing grant fit for a proposed boundary as a reusable value object', () => {
    const configuration = Configuration.create({ id: 'configuration-1' });
    configuration.allow(Grant.of({
      id: 'tool-read',
      kind: 'tool',
      name: 'read_file',
      capability: 'file.read',
    }));
    configuration.allow(Grant.of({
      id: 'skill-review',
      kind: 'skill',
      name: 'review',
    }));

    const rejected = configuration.boundaryFit(Boundary.permitKinds({
      allowedGrantKinds: ['skill'],
    }));
    const accepted = configuration.boundaryFit(Boundary.permitKinds({
      allowedGrantKinds: ['tool', 'skill'],
    }));
    const snapshot = rejected.snapshot() as ConfigurationBoundaryFitMutableSnapshot;

    expect(rejected.accepted()).toBe(false);
    expect(rejected.rejectedGrantRefs()).toEqual(['tool-read']);
    expect(rejected.reasons()).toEqual([
      'tool grant is outside the configured runtime boundary.',
    ]);
    expect(rejected.snapshot()).toEqual({
      accepted: false,
      reasons: ['tool grant is outside the configured runtime boundary.'],
      rejectedGrantRefs: ['tool-read'],
      grantFits: [{
        grantRef: 'tool-read',
        fit: {
          accepted: false,
          reasons: ['tool grant is outside the configured runtime boundary.'],
          grantKind: 'tool',
        },
      }, {
        grantRef: 'skill-review',
        fit: {
          accepted: true,
          reasons: [],
          grantKind: 'skill',
        },
      }],
    });
    expect(accepted.accepted()).toBe(true);

    snapshot.reasons.push('mutated');
    snapshot.rejectedGrantRefs.push('mutated-grant');
    snapshot.grantFits[0].fit.reasons.push('mutated fit');

    expect(rejected.reasons()).toEqual([
      'tool grant is outside the configured runtime boundary.',
    ]);
    expect(rejected.rejectedGrantRefs()).toEqual(['tool-read']);
    expect(rejected.grantFits()[0].fit.reasons).toEqual([
      'tool grant is outside the configured runtime boundary.',
    ]);
  });

  it('projects provider-neutral execution configuration', () => {
    const configuration = Configuration.create({
      id: 'configuration-1',
      contract: Contract.workspaceEditPlan({
        schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      }),
    });
    configuration.allow(Grant.of({
      id: 'skill-review',
      kind: 'skill',
      name: 'review',
    }));

    const projection = configuration.projectFor('cli');

    expect(projection.snapshot()).toMatchObject({
      surface: 'cli',
      contract: {
        kind: 'workspace_edit_plan',
        requiresApproval: true,
        requiresVerification: true,
      },
      grants: [
        {
          id: { id: 'skill-review' },
          kind: 'skill',
        },
      ],
    });
  });

  it('expresses projection material as a reusable runtime capability value object', () => {
    const configuration = Configuration.create({
      id: 'configuration-1',
      boundary: Boundary.permitKinds({
        allowedGrantKinds: ['skill'],
        workspacePath: '/workspace',
      }),
      contract: Contract.structured({
        schemaName: 'RESPONSE_SCHEMA',
      }),
    });
    configuration.allow(Grant.of({
      id: 'skill-json',
      kind: 'skill',
      name: 'json-output',
    }));

    const material = configuration.projectionMaterial();
    const snapshot = material.snapshot() as ConfigurationProjectionMaterialMutableSnapshot;

    snapshot.grants.grants.push({
      id: { id: 'mutated' },
      kind: 'skill',
      name: 'mutated',
      requiresApproval: false,
    });
    snapshot.runtimeSurface.boundary.allowedGrantKinds.push('tool');
    snapshot.runtimeSurface.contract.schemaName = 'MUTATED_SCHEMA';

    expect(material.grants()).toMatchObject([
      {
        id: { id: 'skill-json' },
        kind: 'skill',
        name: 'json-output',
      },
    ]);
    expect(material.approvals()).toEqual([]);
    expect(material.boundary()).toEqual({
      allowedGrantKinds: ['skill'],
      workspacePath: '/workspace',
    });
    expect(material.contract()).toEqual({
      kind: 'structured',
      schemaName: 'RESPONSE_SCHEMA',
      requiresApproval: false,
      requiresVerification: true,
    });
    expect(configuration.projectFor('sdk').snapshot()).toMatchObject({
      surface: 'sdk',
      grants: [
        {
          id: { id: 'skill-json' },
        },
      ],
      boundary: {
        allowedGrantKinds: ['skill'],
      },
      contract: {
        schemaName: 'RESPONSE_SCHEMA',
      },
    });
  });

  it('links capability manifest evidence without owning candidate internals', () => {
    const configuration = Configuration.create({ id: 'configuration-1' });

    configuration.acceptCapabilityManifest({
      ref: () => ({ toString: () => 'manifest-1' }),
      coverageSummary: () => 'coverage ok',
    });

    expect(configuration.snapshot().capabilityLink).toEqual({
      manifestRef: 'manifest-1',
      coverageSummary: 'coverage ok',
    });
  });

  it('describes runtime surface as a reusable read value object', () => {
    const configuration = Configuration.create({
      id: 'configuration-1',
      boundary: Boundary.permitKinds({
        allowedGrantKinds: ['tool', 'mcp'],
        workspacePath: '/workspace',
        sandboxMode: 'read_write',
      }),
      contract: Contract.workspaceEditPlan({
        schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      }),
    });
    const grant = Grant.of({
      id: 'mcp-server',
      kind: 'mcp',
      name: 'filesystem',
      requiresApproval: true,
    });

    configuration.allow(grant);
    configuration.requireApproval(Approval.of({
      id: 'approval-1',
      grantRef: grant.ref(),
      reason: 'MCP descriptor requires approval.',
    }));
    configuration.acceptCapabilityManifest({
      ref: () => ({ toString: () => 'manifest-1' }),
      coverageSummary: () => 'coverage ok',
    });

    const surface = configuration.runtimeSurface();
    const snapshot = surface.snapshot() as ConfigurationRuntimeSurfaceMutableSnapshot;

    snapshot.boundary.allowedGrantKinds.push('skill');
    snapshot.approvalRequirement.reasons.push('mutated');

    expect(surface.requiresApproval()).toBe(true);
    expect(surface.approvalReasons()).toEqual([
      'Runtime output contract requires approval.',
      'mcp-server requires approval before runtime execution.',
      'MCP descriptor requires approval.',
    ]);
    expect(surface.boundary()).toEqual({
      allowedGrantKinds: ['tool', 'mcp'],
      workspacePath: '/workspace',
      sandboxMode: 'read_write',
    });
    expect(surface.contract()).toEqual({
      kind: 'workspace_edit_plan',
      schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      requiresApproval: true,
      requiresVerification: true,
    });
    expect(surface.capabilityLink()).toEqual({
      manifestRef: 'manifest-1',
      coverageSummary: 'coverage ok',
    });
    expect(configuration.snapshot()).toMatchObject({
      boundary: {
        allowedGrantKinds: ['tool', 'mcp'],
      },
      contract: {
        kind: 'workspace_edit_plan',
        requiresApproval: true,
      },
      capabilityLink: {
        manifestRef: 'manifest-1',
      },
    });
  });

  it('uses compatibility policy without mutating configuration', () => {
    const configuration = Configuration.create({ id: 'configuration-1' });
    const grant = Grant.of({
      id: 'mcp-server',
      kind: 'mcp',
      name: 'filesystem',
      requiresApproval: true,
    });
    configuration.allow(grant);
    configuration.requireApproval(Approval.of({
      id: 'approval-1',
      grantRef: grant.ref(),
      reason: 'MCP descriptor requires approval.',
    }));
    const policy = new DefaultExecutionConfigurationCompatibilityPolicy();
    const missingApprovals = ConfigurationMissingApprovalReasons.fromSnapshot(configuration.snapshot());

    const decision = policy.accept(configuration.snapshot());

    expect(missingApprovals.present()).toBe(true);
    expect(missingApprovals.reasons()).toEqual(['Approval required for mcp-server.']);
    const reasons = missingApprovals.reasons() as string[];
    reasons.push('mutated');
    expect(missingApprovals.reasons()).toEqual(['Approval required for mcp-server.']);
    expect(decision.accepted()).toBe(false);
    expect(decision.reasons()).toEqual(['Approval required for mcp-server.']);
    expect(configuration.snapshot().approvals[0]?.granted).toBe(false);
  });

  it('prepares grants from capability sources without application DTO ownership', () => {
    const preparation = new DefaultCapabilityGrantPreparation();

    const grants = preparation.prepare({
      sources: [{
        kind: 'tool',
        name: 'workspace_edit',
        status: 'requires_approval',
        capability: 'workspace.edit',
      }, {
        kind: 'skill',
        name: 'blocked-skill',
        status: 'blocked_by_policy',
      }, {
        kind: 'mcp',
        name: 'filesystem',
        status: 'selected',
        requiresApproval: true,
      }],
    });

    expect(grants.map(grant => grant.snapshot())).toMatchObject([
      {
        id: { id: 'tool:workspace_edit' },
        kind: 'tool',
        name: 'workspace_edit',
        capability: 'workspace.edit',
        requiresApproval: true,
      },
      {
        id: { id: 'mcp:filesystem' },
        kind: 'mcp',
        name: 'filesystem',
        requiresApproval: true,
      },
    ]);
  });

  it('narrows skill grant preparation to selected agent skill refs', () => {
    const preparation = new DefaultCapabilityGrantPreparation();

    const grants = preparation.prepare({
      selectedAgentSkillRefs: ['loop-operation'],
      sources: [{
        kind: 'skill',
        name: 'loop-operation',
        status: 'selected',
      }, {
        kind: 'skill',
        name: 'candidate-only',
        status: 'selected',
      }, {
        kind: 'mcp',
        name: 'filesystem',
        status: 'selected',
        requiresApproval: true,
      }],
    });

    expect(grants.map(grant => grant.snapshot())).toMatchObject([
      {
        id: { id: 'skill:loop-operation' },
        kind: 'skill',
        name: 'loop-operation',
        requiresApproval: false,
      },
      {
        id: { id: 'mcp:filesystem' },
        kind: 'mcp',
        name: 'filesystem',
        requiresApproval: true,
      },
    ]);
  });

  it('describes selected-agent grant policy decisions without widening candidate refs', () => {
    const policy = SelectedAgentCapabilityGrantPolicy.from({
      selectedAgentSkillRefs: ['loop-operation'],
    });

    const review = policy.review([{
      kind: 'skill',
      name: 'loop-operation',
      status: 'selected',
    }, {
      kind: 'skill',
      name: 'candidate-only',
      status: 'selected',
    }, {
      kind: 'tool',
      name: 'workspace_edit',
      status: 'requires_approval',
      capability: 'workspace.edit',
    }]);
    const snapshot = review.snapshot() as unknown as SelectedAgentGrantPolicyReviewMutableSnapshot;

    snapshot.deniedSourceRefs.push('mutated');
    snapshot.decisions[0].reason = 'mutated';

    expect(review.approvedSourceRefs()).toEqual([
      'skill:loop-operation',
      'tool:workspace_edit',
    ]);
    expect(review.deniedSourceRefs()).toEqual(['skill:candidate-only']);
    expect(review.snapshot().decisions).toMatchObject([
      {
        sourceRef: 'skill:loop-operation',
        decision: 'approved',
      },
      {
        sourceRef: 'skill:candidate-only',
        decision: 'denied',
      },
      {
        sourceRef: 'tool:workspace_edit',
        decision: 'approved',
      },
    ]);
  });

  it('expresses grant source admission as a reusable value object', () => {
    expect(CapabilityGrantSourceDecision.from({
      kind: 'tool',
      name: 'workspace_edit',
      status: 'requires_approval',
      capability: 'workspace.edit',
    }).snapshot()).toEqual({
      status: 'requires_approval',
      canPrepareGrant: true,
      requiresApproval: true,
    });

    expect(CapabilityGrantSourceDecision.from({
      kind: 'skill',
      name: 'blocked-skill',
      status: 'blocked_by_policy',
    }).snapshot()).toEqual({
      status: 'blocked_by_policy',
      canPrepareGrant: false,
      requiresApproval: false,
    });

    expect(CapabilityGrantSourceDecision.from({
      kind: 'mcp',
      name: 'filesystem',
      status: 'selected',
      requiresApproval: true,
    }).snapshot()).toEqual({
      status: 'selected',
      canPrepareGrant: true,
      requiresApproval: true,
    });
  });

  it('describes grant source review as collection-level capability material', () => {
    const sources = [{
      kind: 'tool' as const,
      name: 'workspace_edit',
      status: 'requires_approval',
      capability: 'workspace.edit',
    }, {
      kind: 'skill' as const,
      name: 'blocked-skill',
      status: 'blocked_by_policy',
    }, {
      kind: 'mcp' as const,
      name: 'filesystem',
      status: 'selected',
      requiresApproval: true,
    }];
    const sourceSet = CapabilityGrantSourceSet.fromRuntimeLoads({
      toolLoads: [sources[0]],
      skillLoads: [sources[1]],
      mcpLoads: [sources[2]],
      assistantHookLoads: [],
      runtimePolicyHookLoads: [],
    });
    const review = CapabilityGrantSourceReview.from(sources);
    sources.push({
      kind: 'tool',
      name: 'mutated',
      status: 'loaded',
      capability: 'mutated',
    });

    const snapshot = review.snapshot() as CapabilityGrantSourceReviewMutableSnapshot;
    snapshot.approvalRequiredSourceRefs.push('mutated');
    snapshot.blockedSourceRefs.push('mutated');

    expect(review.sourceCount()).toBe(3);
    expect(review.preparableSourceCount()).toBe(2);
    expect(review.preparableSources()).toEqual([{
      kind: 'tool',
      name: 'workspace_edit',
      status: 'requires_approval',
      capability: 'workspace.edit',
    }, {
      kind: 'mcp',
      name: 'filesystem',
      status: 'selected',
      requiresApproval: true,
    }]);
    expect(review.approvalRequiredSourceRefs()).toEqual([
      'tool:workspace_edit',
      'mcp:filesystem',
    ]);
    expect(review.blockedSourceRefs()).toEqual(['skill:blocked-skill']);
    expect(sourceSet.review().snapshot()).toEqual({
      sourceCount: 3,
      preparableSourceCount: 2,
      approvalRequiredSourceRefs: [
        'tool:workspace_edit',
        'mcp:filesystem',
      ],
      blockedSourceRefs: ['skill:blocked-skill'],
    });
  });

  it('prepares approval requirements from grants that require approval', () => {
    const grant = Grant.of({
      id: 'mcp:filesystem',
      kind: 'mcp',
      name: 'filesystem',
      requiresApproval: true,
    });
    const preparation = new DefaultApprovalRequirementPreparation();

    const approvals = preparation.prepare({ grants: [grant] });

    expect(approvals.map(approval => approval.snapshot())).toEqual([
      {
        id: 'approval:mcp:filesystem',
        grantRef: { id: 'mcp:filesystem' },
        reason: 'mcp:filesystem requires approval before runtime execution.',
        granted: false,
      },
    ]);
  });

  it('prepares contracts from runtime contract sources', () => {
    const preparation = new DefaultContractPreparation();

    expect(preparation.prepare({
      kind: 'workspace_edit_plan',
      schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
    }).snapshot()).toEqual({
      kind: 'workspace_edit_plan',
      schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      requiresApproval: true,
      requiresVerification: true,
    });
    expect(preparation.prepare({
      kind: 'structured',
      schemaName: 'STRUCTURED_SCHEMA',
      requiresVerification: false,
    }).snapshot()).toEqual({
      kind: 'structured',
      schemaName: 'STRUCTURED_SCHEMA',
      requiresApproval: false,
      requiresVerification: false,
    });
    expect(preparation.prepare({
      kind: 'text',
      requiresVerification: true,
    }).snapshot()).toEqual({
      kind: 'text',
      requiresApproval: false,
      requiresVerification: true,
    });
  });

  it('expresses output result contract fit as a reusable value object', () => {
    const contract = Contract.workspaceEditPlan({
      schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
    });

    const accepted = contract.resultFit('workspace_edit_plan');
    const rejected = contract.resultFit('text');

    expect(accepted.accepted()).toBe(true);
    expect(accepted.reasons()).toEqual([]);
    expect(accepted.summary()).toBeUndefined();
    expect(accepted.snapshot()).toEqual({
      accepted: true,
      expectedKind: 'workspace_edit_plan',
      actualKind: 'workspace_edit_plan',
      reasons: [],
    });
    expect(rejected.accepted()).toBe(false);
    expect(rejected.reasons()).toEqual([
      'Runtime output kind text does not satisfy workspace_edit_plan contract.',
    ]);
    expect(rejected.summary()).toBe('Runtime output kind text does not satisfy workspace_edit_plan contract.');
    expect(rejected.snapshot()).toEqual({
      accepted: false,
      expectedKind: 'workspace_edit_plan',
      actualKind: 'text',
      reasons: ['Runtime output kind text does not satisfy workspace_edit_plan contract.'],
    });
    expect(contract.accepts('workspace_edit_plan')).toBe(true);
    expect(contract.accepts('text')).toBe(false);
  });

  it('keeps output result contract fit snapshots isolated', () => {
    const fit = Contract.structured({
      schemaName: 'STRUCTURED_SCHEMA',
    }).resultFit('text');
    const snapshot = fit.snapshot() as unknown as {
      reasons: string[];
    };

    snapshot.reasons.push('mutated');

    expect(fit.reasons()).toEqual([
      'Runtime output kind text does not satisfy structured contract.',
    ]);
  });

  it('prepares runtime boundaries from provider-neutral sources', () => {
    const preparation = new DefaultBoundaryPreparation();

    expect(preparation.prepare({
      workspacePath: '/workspace',
      sandboxMode: 'read_write',
    }).snapshot()).toMatchObject({
      workspacePath: '/workspace',
      sandboxMode: 'read_write',
      allowedGrantKinds: ['tool', 'skill', 'mcp', 'assistant_hook', 'runtime_policy_hook'],
    });
    expect(preparation.prepare({
      workspacePath: '/workspace',
      allowedGrantKinds: ['skill'],
    }).allows(Grant.of({
      id: 'tool:web',
      kind: 'tool',
      name: 'web',
    }))).toBe(false);
  });

  it('expresses grant boundary fit as a reusable value object', () => {
    const boundary = Boundary.permitKinds({
      allowedGrantKinds: ['skill'],
    });
    const toolGrant = Grant.of({
      id: 'tool:web',
      kind: 'tool',
      name: 'web',
    });
    const skillGrant = Grant.of({
      id: 'skill:review',
      kind: 'skill',
      name: 'review',
    });

    const rejected = boundary.grantFit(toolGrant);
    const accepted = boundary.grantFit(skillGrant);

    expect(rejected.accepted()).toBe(false);
    expect(rejected.reasons()).toEqual([
      'tool grant is outside the configured runtime boundary.',
    ]);
    expect(rejected.summary()).toBe('tool grant is outside the configured runtime boundary.');
    expect(rejected.snapshot()).toEqual({
      accepted: false,
      reasons: ['tool grant is outside the configured runtime boundary.'],
      grantKind: 'tool',
    });
    expect(accepted.snapshot()).toEqual({
      accepted: true,
      reasons: [],
      grantKind: 'skill',
    });
    expect(boundary.allows(skillGrant)).toBe(true);
    expect(boundary.allows(toolGrant)).toBe(false);
  });

  it('keeps grant boundary fit snapshots isolated', () => {
    const boundary = Boundary.permitKinds({
      allowedGrantKinds: ['skill'],
    });
    const fit = boundary.grantFit(Grant.of({
      id: 'tool:web',
      kind: 'tool',
      name: 'web',
    }));
    const snapshot = fit.snapshot() as unknown as {
      reasons: string[];
    };

    snapshot.reasons.push('mutated');

    expect(fit.reasons()).toEqual([
      'tool grant is outside the configured runtime boundary.',
    ]);
  });

  it('prepares configuration creation material without creating the aggregate root', () => {
    const preparation = new DefaultConfigurationMaterialPreparation(
      new DefaultBoundaryPreparation(),
      new DefaultContractPreparation(),
      new DefaultCapabilityGrantPreparation(),
      new DefaultApprovalRequirementPreparation(),
    );

    const material = preparation.prepare({
      id: 'configuration-material',
      boundary: { workspacePath: '/workspace' },
      contract: { kind: 'workspace_edit_plan', schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA' },
      grants: [{
        kind: 'tool',
        name: 'workspace_edit',
        status: 'requires_approval',
        capability: 'workspace.edit',
      }],
    });

    expect(material.id).toBe('configuration-material');
    expect(material.boundary?.snapshot()).toMatchObject({ workspacePath: '/workspace' });
    expect(material.contract?.snapshot()).toMatchObject({
      kind: 'workspace_edit_plan',
      requiresApproval: true,
    });
    expect(material.grants?.map(grant => grant.snapshot())).toMatchObject([
      {
        id: { id: 'tool:workspace_edit' },
        requiresApproval: true,
      },
    ]);
    expect(material.approvals?.map(approval => approval.snapshot())).toMatchObject([
      {
        id: 'approval:tool:workspace_edit',
        grantRef: { id: 'tool:workspace_edit' },
      },
    ]);
  });

  it('creates and rehydrates through the factory', () => {
    const factory = new DefaultConfigurationFactory();
    const configuration = factory.create({
      id: 'configuration-1',
      contract: Contract.structured({
        schemaName: 'RESPONSE_SCHEMA',
      }),
      grants: [
        Grant.of({
          id: 'skill-json',
          kind: 'skill',
          name: 'json-output',
        }),
      ],
    });

    const restored = factory.rehydrate(configuration.snapshot());

    expect(restored.snapshot()).toEqual(configuration.snapshot());
  });
});

type ConfigurationGrantsMutableSnapshot = ReturnType<Configuration['grantReview']>['snapshot'] extends () => infer T
  ? T & { grants: Array<ReturnType<Grant['snapshot']>> }
  : never;

type ConfigurationApprovalsMutableSnapshot = ReturnType<Configuration['approvalReview']>['snapshot'] extends () => infer T
  ? T & { approvals: Array<ReturnType<Approval['snapshot']>> }
  : never;

type CapabilityGrantSourceSetMutableSnapshot = ReturnType<CapabilityGrantSourceSet['snapshot']> & {
  sources: Array<ReturnType<CapabilityGrantSourceSet['sources']>[number]>;
};

type CapabilityGrantSourceReviewMutableSnapshot = ReturnType<CapabilityGrantSourceReview['snapshot']> & {
  approvalRequiredSourceRefs: string[];
  blockedSourceRefs: string[];
};

type SelectedAgentGrantPolicyReviewMutableSnapshot = ReturnType<
  ReturnType<SelectedAgentCapabilityGrantPolicy['review']>['snapshot']
> & {
  deniedSourceRefs: string[];
  decisions: Array<{
    sourceRef: string;
    decision: string;
    reason: string;
  }>;
};

type ConfigurationBoundaryFitMutableSnapshot = ReturnType<Configuration['boundaryFit']>['snapshot'] extends () => infer T
  ? T & {
    reasons: string[];
    rejectedGrantRefs: string[];
    grantFits: Array<{
      grantRef: string;
      fit: {
        accepted: boolean;
        reasons: string[];
        grantKind: ReturnType<Grant['snapshot']>['kind'];
      };
    }>;
  }
  : never;

type ConfigurationRuntimeSurfaceMutableSnapshot = ReturnType<Configuration['runtimeSurface']>['snapshot'] extends () => infer T
  ? T & {
    boundary: T extends { boundary: infer BoundaryValue }
      ? BoundaryValue & { allowedGrantKinds: string[] }
      : never;
    approvalRequirement: T extends { approvalRequirement: infer ApprovalRequirementValue }
      ? ApprovalRequirementValue & { reasons: string[] }
      : never;
  }
  : never;

type ConfigurationProjectionMaterialMutableSnapshot = ReturnType<Configuration['projectionMaterial']>['snapshot'] extends () => infer T
  ? T & {
    grants: ConfigurationGrantsMutableSnapshot;
    runtimeSurface: ConfigurationRuntimeSurfaceMutableSnapshot & {
      contract: T extends { runtimeSurface: { contract: infer ContractValue } }
        ? ContractValue & { schemaName?: string }
        : never;
    };
  }
  : never;
