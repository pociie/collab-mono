import { describe, expect, it } from 'vitest';
import {
  ContextScoutRoleNeedPolicy,
  DesignReviewRoleNeedPolicy,
  DomainSpecialistRoleNeedPolicy,
  DynamicWorkflowRoleNeedPortfolio,
  DynamicWorkflowRoleNeedPolicyThresholds,
  type DynamicWorkflowRoleNeedPortfolioSource,
  RequiredContextLoadKinds,
  RiskReviewRoleNeedPolicy,
  RoleNeedPriority,
  RuntimeActionAuthorityGrant,
  RuntimeApprovalDemandSourceSet,
  RuntimeTaskProfileDerivation,
  RuntimeTaskProfileModel,
  RuntimeRouteCapabilityRequirement,
  RuntimeToolPolicyRisk,
  RuntimeVerificationSignalCoverage,
  RuntimeWorkflowNeedEvidence,
  RuntimeWorkflowNeedEvidenceMaterial,
  VerificationRoleNeedPolicy,
  WorkspaceEditPlanningRoleNeedPolicy,
  WorkflowKnowledgeEvidenceSet,
} from './runtime-task-profile.js';
import type {
  ExecutionConfidenceReport,
} from './execution-confidence.js';

describe('RuntimeTaskProfileDerivation', () => {
  it('normalizes route capability requirements from route source and compatibility arrays', () => {
    const requirement = RuntimeRouteCapabilityRequirement.from({
      routeRequirement: {
        requiredCapabilities: () => ['workspace.edit.proposal', 'implementation.plan'],
      },
      requiredCapabilities: ['implementation.plan', 'quality.evaluate'],
    });

    expect(requirement.empty()).toBe(false);
    expect(requirement.snapshot()).toEqual({
      requiredCapabilities: [
        'workspace.edit.proposal',
        'implementation.plan',
        'quality.evaluate',
      ],
      count: 3,
    });
  });

  it('derives verification demand from output verification material', () => {
    const profile = RuntimeTaskProfileDerivation.from({
      routeKind: 'model_response',
      output: {
        kind: 'final_answer',
        hasContract: false,
        requiresVerification: false,
        verification: {
          required: () => true,
          evidenceIds: () => ['output_contract.requires_verification'],
        },
      },
      toolPolicy: {},
    }).taskProfile();

    expect(profile.snapshot().actionAuthority).toBe('plan_only');
    expect(profile.capabilityDemand().requiredCapabilities()).toEqual(['quality.evaluate']);
    expect(profile.verificationNeed().requiresVerification()).toBe(true);
  });

  it('derives runtime action authority, approval risks, and handoff context risk from assembly facts', () => {
    const derivation = RuntimeTaskProfileDerivation.from({
      routeKind: 'workspace_edit_plan',
      output: {
        kind: 'workspace_edit_plan',
        hasContract: true,
        requiresVerification: true,
      },
      routeRequiredCapabilities: ['workspace.plan'],
      toolPolicy: {
        workspaceEdit: 'proposalOnly',
        shellCommand: 'allowed',
        providerNativeTools: 'disabled',
      },
      toolLoads: [
        { capability: 'workspace.edit', status: 'requires_approval' },
        { capability: 'web.fetch', status: 'loaded' },
      ],
      mcpLoads: [{ name: 'remote-data', status: 'requires_approval' }],
      assistantHookLoads: [{ name: 'script-helper', status: 'requires_approval' }],
      contextLoads: [
        { kind: 'workspace_file', required: true },
        { kind: 'session_recall', required: false },
      ],
      handoff: { status: 'needs_context' },
      inspection: {
        status: 'warning',
        missingContextCount: 1,
        riskyContextCount: 2,
        misplacedContextCount: 0,
      },
      verificationSignals: {
        hasDiff: true,
        hasReviewCriteria: false,
      },
      knowledgeEvidence: [{
        id: 'knowledge-design',
        source: 'lightrag',
        supportsRoleNeeds: ['design_reviewer'],
        supportsCapabilities: ['design.review'],
        requiredContextKinds: ['workspace_file'],
        riskSignals: ['ui.a11y.risk'],
        verificationSignals: ['visual.review'],
        confidence: 0.82,
        summary: 'UI review is useful.',
      }],
    });
    const profileModelFromDerivation = derivation.taskProfile();
    const profile = profileModelFromDerivation.snapshot();

    expect(profile).toMatchObject({
      routeKind: 'workspace_edit_plan',
      outputKind: 'workspace_edit_plan',
      actionAuthority: 'write_after_approval',
      requiredContextKinds: ['workspace_file'],
      toolRisk: {
        workspaceWriteAllowed: false,
        workspaceProposalRequired: true,
        shellAllowed: true,
        providerNativeToolsAllowed: false,
        approvalRequiredCapabilities: [
          'workspace.edit',
          'mcp:remote-data',
          'assistant_hook:script-helper',
        ],
      },
      contextRisk: {
        inspectionStatus: 'warning',
        missingContextCount: 1,
        riskyContextCount: 2,
        misplacedContextCount: 0,
        handoffReloadRequired: true,
      },
      verification: {
        hasTests: false,
        hasDiff: true,
        hasOutputContract: true,
        hasReviewCriteria: false,
        requiresVerification: true,
      },
    });
    expect(profile.requiredCapabilities).toEqual([
      'workspace.plan',
      'quality.evaluate',
      'workspace.edit',
      'web.fetch',
    ]);
    const writeGrant = RuntimeActionAuthorityGrant.from({
      workspaceEdit: 'allowed',
      requiresVerification: true,
    });
    const approvalGrant = RuntimeActionAuthorityGrant.from({
      workspaceEdit: 'proposalOnly',
      requiresVerification: false,
    });
    const planningGrant = RuntimeActionAuthorityGrant.from({
      requiresVerification: true,
    });
    const readOnlyGrant = RuntimeActionAuthorityGrant.from({
      requiresVerification: false,
    });

    expect(writeGrant.authority()).toBe('write_granted');
    expect(writeGrant.grantsWorkspaceWrite()).toBe(true);
    expect(approvalGrant.authority()).toBe('write_after_approval');
    expect(approvalGrant.requiresWorkspaceApproval()).toBe(true);
    expect(planningGrant.authority()).toBe('plan_only');
    expect(planningGrant.limitsToPlanning()).toBe(true);
    expect(readOnlyGrant.authority()).toBe('read_only');
    expect(derivation.toProfile()).toEqual(profile);
    expect(derivation.capabilityDemand().snapshot()).toEqual({
      requiredCapabilities: [
        'workspace.plan',
        'quality.evaluate',
        'workspace.edit',
        'web.fetch',
      ],
      count: 4,
    });

    const profileModel = RuntimeTaskProfileModel.from(profile);

    expect(profileModel.capabilityDemand().snapshot()).toEqual({
      requiredCapabilities: [
        'workspace.plan',
        'quality.evaluate',
        'workspace.edit',
        'web.fetch',
      ],
      count: 4,
    });
    const specialistNeed = profileModel.specialistNeed();
    const specialistNeedSnapshot = specialistNeed.snapshot();

    expect(specialistNeedSnapshot).toEqual({
      capabilityCount: 4,
      requiredCapabilities: [
        'workspace.plan',
        'quality.evaluate',
        'workspace.edit',
        'web.fetch',
      ],
      requiredContextKinds: ['workspace_file'],
      hasSpecialistDemand: true,
    });
    (specialistNeedSnapshot.requiredCapabilities as string[]).push('mutated-capability');
    (specialistNeedSnapshot.requiredContextKinds as string[]).push('mutated-context');

    expect(specialistNeed.capabilityCount()).toBe(4);
    expect(specialistNeed.hasSpecialistDemand()).toBe(true);
    expect(specialistNeed.requiredCapabilitiesOr(['implementation.plan'])).toEqual([
      'workspace.plan',
      'quality.evaluate',
      'workspace.edit',
      'web.fetch',
    ]);
    expect(specialistNeed.requiredContextKindsOr(['mission_doc'])).toEqual(['workspace_file']);
    expect(profileModel.toolExposure().snapshot()).toMatchObject({
      workspaceProposalRequired: true,
      shellAllowed: true,
      hasApprovalRequiredCapabilities: true,
      hasRiskyToolSurface: true,
      approvalRequiredCapabilities: [
        'workspace.edit',
        'mcp:remote-data',
        'assistant_hook:script-helper',
      ],
    });
    expect(derivation.approvalDemand().snapshot()).toEqual({
      capabilityRefs: [
        'workspace.edit',
        'mcp:remote-data',
        'assistant_hook:script-helper',
      ],
      count: 3,
    });
    const approvalSourceSet = RuntimeApprovalDemandSourceSet.from({
      toolLoads: [{
        capability: 'workspace.edit',
        status: 'requires_approval',
      }, {
        capability: 'web.fetch',
        status: 'loaded',
      }],
      mcpLoads: [{
        name: 'remote-data',
        status: 'requires_approval',
      }],
      assistantHookLoads: [{
        name: 'script-helper',
        status: 'requires_approval',
      }],
    });
    const approvalSourceSnapshot = approvalSourceSet.snapshot() as RuntimeApprovalDemandSourceSetMutableSnapshot;
    approvalSourceSnapshot.toolCapabilityRefs.push('mutated-tool');
    approvalSourceSnapshot.mcpCapabilityRefs.push('mutated-mcp');
    approvalSourceSnapshot.assistantHookCapabilityRefs.push('mutated-hook');
    approvalSourceSnapshot.capabilityRefs.push('mutated-capability');

    expect(approvalSourceSet.toolCapabilityRefs()).toEqual(['workspace.edit']);
    expect(approvalSourceSet.mcpCapabilityRefs()).toEqual(['mcp:remote-data']);
    expect(approvalSourceSet.assistantHookCapabilityRefs()).toEqual(['assistant_hook:script-helper']);
    expect(approvalSourceSet.capabilityRefs()).toEqual([
      'workspace.edit',
      'mcp:remote-data',
      'assistant_hook:script-helper',
    ]);
    const toolPolicyRisk = RuntimeToolPolicyRisk.from({
      toolPolicy: {
        workspaceEdit: 'allowed',
        shellCommand: 'allowed',
        providerNativeTools: 'allowed',
      },
      approvalDemand: derivation.approvalDemand(),
    });
    const toolPolicyRiskProfile = toolPolicyRisk.profile();

    expect(toolPolicyRiskProfile).toMatchObject({
      workspaceWriteAllowed: true,
      workspaceProposalRequired: false,
      shellAllowed: true,
      providerNativeToolsAllowed: true,
      approvalRequiredCapabilities: [
        'workspace.edit',
        'mcp:remote-data',
        'assistant_hook:script-helper',
      ],
    });
    (toolPolicyRiskProfile.approvalRequiredCapabilities as string[]).push('mutated-capability');

    expect(toolPolicyRisk.allowsWorkspaceWrite()).toBe(true);
    expect(toolPolicyRisk.requiresWorkspaceProposal()).toBe(false);
    expect(toolPolicyRisk.allowsShell()).toBe(true);
    expect(toolPolicyRisk.allowsProviderNativeTools()).toBe(true);
    expect(toolPolicyRisk.profile().approvalRequiredCapabilities).toEqual([
      'workspace.edit',
      'mcp:remote-data',
      'assistant_hook:script-helper',
    ]);
    expect(derivation.contextRequirement().snapshot()).toEqual({
      requiredContextKinds: ['workspace_file'],
      count: 1,
    });
    expect(profileModel.contextNeed().snapshot()).toMatchObject({
      hasMissingContext: true,
      hasRiskyOrMisplacedContext: true,
      handoffReloadRequired: true,
    });
    expect(profileModel.contextNeed().workflowEvidence().snapshot()).toEqual({
      missingContextCount: 1,
      hasMissingContext: true,
      requiresHandoffReload: true,
      hasContextInterruption: true,
    });
    expect(profileModel.contextNeed().workflowEvidence().hasMissingContext())
      .toBe(profileModel.contextNeed().hasMissingContext());
    expect(profileModel.contextNeed().workflowEvidence().requiresHandoffReload())
      .toBe(profileModel.contextNeed().requiresHandoffReload());
    expect(derivation.handoffCarryoverNeed().snapshot()).toEqual({
      status: 'needs_context',
      requiresReload: true,
    });
    expect(profileModel.contextRequirement().snapshot()).toEqual({
      requiredContextKinds: ['workspace_file'],
      count: 1,
    });
    expect(profileModel.contextRequirement().requiredContextKindsOr(['mission_doc'])).toEqual(['workspace_file']);
    expect(profileModel.requiredContextKinds()).toEqual(['workspace_file']);
    const requiredContextLoadKinds = RequiredContextLoadKinds.from([
      { kind: 'workspace_file', required: true },
      { kind: 'workspace_file', required: true },
      { kind: 'session_recall', required: false },
      { kind: 'mission_doc' },
    ]);
    const requiredContextLoadKindsSnapshot = requiredContextLoadKinds.snapshot();

    expect(requiredContextLoadKinds.snapshot()).toEqual({
      requiredContextKinds: ['workspace_file'],
      count: 1,
    });
    expect(requiredContextLoadKinds.asRequirement().snapshot()).toEqual({
      requiredContextKinds: ['workspace_file'],
      count: 1,
    });
    (requiredContextLoadKindsSnapshot.requiredContextKinds as string[]).push('mutated-context');

    expect(requiredContextLoadKinds.requiredContextKinds()).toEqual(['workspace_file']);
    expect(RequiredContextLoadKinds.from([]).empty()).toBe(true);
    expect(profileModel.verificationNeed().snapshot()).toMatchObject({
      hasDiff: true,
      hasOutputContract: true,
      requiresVerification: true,
      hasVerificationEvidence: true,
      lacksRequiredEvidence: true,
    });
    expect(profileModel.verificationNeed().evidenceCoverage().snapshot()).toEqual({
      hasTests: false,
      hasDiff: true,
      hasOutputContract: true,
      hasReviewCriteria: false,
      lacksRequiredEvidence: true,
    });
    expect(profileModel.verificationNeed().evidenceCoverage().hasDiff())
      .toBe(profileModel.verificationNeed().hasDiff());
    expect(profileModel.verificationNeed().evidenceCoverage().lacksRequiredEvidence())
      .toBe(profileModel.verificationNeed().lacksRequiredEvidence());
    const verificationSignalCoverage = RuntimeVerificationSignalCoverage.from({
      signals: {
        hasDiff: true,
        hasOutputContract: undefined,
      },
      outputHasContract: true,
      requiresVerification: true,
    });
    const verificationSignalCoverageSnapshot = verificationSignalCoverage.snapshot();

    expect(verificationSignalCoverage.snapshot()).toEqual({
      hasTests: false,
      hasDiff: true,
      hasOutputContract: true,
      hasReviewCriteria: false,
      requiresVerification: true,
    });
    (verificationSignalCoverageSnapshot as { hasDiff: boolean }).hasDiff = false;

    expect(verificationSignalCoverage.evidence().hasDiff).toBe(true);
    expect(verificationSignalCoverage.hasOutputContract()).toBe(true);
    expect(verificationSignalCoverage.requiresVerification()).toBe(true);
    const verificationWorkflowEvidence = profileModel.verificationNeed().workflowEvidence();
    const verificationWorkflowSnapshot = verificationWorkflowEvidence.snapshot();

    expect(verificationWorkflowSnapshot).toEqual({
      requiresVerification: true,
      hasOutputContract: true,
      missingOutputContract: false,
      evidenceIds: ['runtime_profile.requires_verification'],
    });
    (verificationWorkflowSnapshot.evidenceIds as string[]).push('mutated-verification-evidence');

    expect(verificationWorkflowEvidence.evidenceIds()).toEqual(['runtime_profile.requires_verification']);
    expect(verificationWorkflowEvidence.requiresVerification()).toBe(profileModel.verificationNeed().requiresVerification());
    expect(verificationWorkflowEvidence.hasOutputContract()).toBe(profileModel.verificationNeed().hasOutputContract());
    const knowledgeSignals = profileModel.knowledgeSignals();
    const knowledgeSignalsSnapshot = knowledgeSignals.snapshot();

    expect(knowledgeSignals.snapshot()).toEqual({
      evidenceCount: 1,
      riskEvidenceIds: ['knowledge-design'],
      verificationEvidenceIds: ['knowledge-design'],
      riskSignalCount: 1,
      verificationSignalCount: 1,
      hasRiskSignals: true,
      hasVerificationSignals: true,
    });
    (knowledgeSignalsSnapshot.riskEvidenceIds as string[]).push('mutated-risk');
    (knowledgeSignalsSnapshot.verificationEvidenceIds as string[]).push('mutated-verification');

    expect(knowledgeSignals.riskEvidenceIds()).toEqual(['knowledge-design']);
    expect(knowledgeSignals.verificationEvidenceIds()).toEqual(['knowledge-design']);
    expect(profileModel.hasKnowledgeRiskSignals()).toBe(true);
    const roleSupport = profileModel.knowledgeRoleSupport({
      role: 'design_reviewer',
      minimumConfidence: 0.8,
    });
    const roleSupportSnapshot = roleSupport.snapshot();

    expect(roleSupport.snapshot()).toEqual({
      role: 'design_reviewer',
      minimumConfidence: 0.8,
      matchingEvidenceIds: ['knowledge-design'],
      matchingEvidenceCount: 1,
      supported: true,
    });
    (roleSupportSnapshot.matchingEvidenceIds as string[]).push('mutated-evidence');

    expect(roleSupport.matchingEvidenceIds()).toEqual(['knowledge-design']);
    expect(profileModel.knowledgeRoleSupport({
      role: 'design_reviewer',
      minimumConfidence: 0.9,
    }).supported()).toBe(false);
    expect(profileModel.supportsKnowledgeRole({
      role: 'design_reviewer',
      minimumConfidence: 0.8,
    })).toBe(true);
    expect(profileModel.knowledgeEvidenceForRole({
      role: 'design_reviewer',
      minimumConfidence: 0.8,
    }).map(evidence => evidence.id)).toEqual(['knowledge-design']);
  });

  it('normalizes missing workflow knowledge evidence as an empty evidence set', () => {
    const profile = RuntimeTaskProfileDerivation.from({
      routeKind: 'model_response',
      output: {
        kind: 'final_answer',
        hasContract: false,
        requiresVerification: false,
      },
      toolPolicy: {},
    }).taskProfile();

    expect(profile.knowledgeEvidence()).toEqual([]);
    expect(profile.knowledgeSignals().snapshot()).toEqual({
      evidenceCount: 0,
      riskEvidenceIds: [],
      verificationEvidenceIds: [],
      riskSignalCount: 0,
      verificationSignalCount: 0,
      hasRiskSignals: false,
      hasVerificationSignals: false,
    });
  });

  it('keeps workflow knowledge evidence as an immutable domain set', () => {
    const evidence = [{
      id: 'knowledge-risk',
      source: 'lightrag' as const,
      supportsRoleNeeds: ['risk_reviewer' as const],
      supportsCapabilities: ['risk.review'],
      requiredContextKinds: ['git_diff'],
      riskSignals: ['touches-auth'],
      verificationSignals: [],
      confidence: 0.84,
      summary: 'Auth changes need review.',
    }];
    const evidenceSet = WorkflowKnowledgeEvidenceSet.from(evidence);
    evidence[0] = {
      ...evidence[0],
      id: 'mutated',
      riskSignals: [],
    };
    const firstRead = evidenceSet.evidence();
    (firstRead[0].riskSignals as string[]).push('mutated-read');
    const preparationRead = evidenceSet.preparationEvidence();
    (preparationRead[0].riskSignals as string[]).push('mutated-preparation-read');

    expect(evidenceSet.empty()).toBe(false);
    expect(evidenceSet.evidence()).toEqual([{
      id: 'knowledge-risk',
      source: 'lightrag',
      supportsRoleNeeds: ['risk_reviewer'],
      supportsCapabilities: ['risk.review'],
      requiredContextKinds: ['git_diff'],
      riskSignals: ['touches-auth'],
      verificationSignals: [],
      confidence: 0.84,
      summary: 'Auth changes need review.',
    }]);
    expect(evidenceSet.preparationEvidence()).toEqual(evidenceSet.evidence());
    expect(WorkflowKnowledgeEvidenceSet.from().empty()).toBe(true);
  });

  it('keeps one role need per role and prefers required priority', () => {
    const portfolio = DynamicWorkflowRoleNeedPortfolio.from([{
      role: 'risk_reviewer',
      reason: 'recommended risk check',
      evidenceIds: ['risk.recommended'],
      expectedOutput: 'risk_review',
      requiredCapabilities: ['risk.review'],
      requiredContextKinds: ['git_diff'],
      priority: 'recommended',
    }, {
      role: 'risk_reviewer',
      reason: 'required risk check',
      evidenceIds: ['risk.required'],
      expectedOutput: 'risk_review',
      requiredCapabilities: ['risk.review'],
      requiredContextKinds: ['workspace_file'],
      priority: 'required',
    }, {
      role: 'test_planner',
      reason: 'test plan is useful',
      evidenceIds: ['verification.recommended'],
      expectedOutput: 'test_plan',
      requiredCapabilities: ['test.plan'],
      requiredContextKinds: ['workspace_file'],
      priority: 'recommended',
    }]);

    const snapshot = portfolio.snapshot() as DynamicWorkflowRoleNeedPortfolioMutableSnapshot;

    expect(portfolio.roleCount()).toBe(2);
    expect(portfolio.requiredCount()).toBe(1);
    expect(portfolio.needs()).toEqual([
      expect.objectContaining({
        role: 'risk_reviewer',
        reason: 'required risk check',
        evidenceIds: ['risk.required'],
        priority: 'required',
      }),
      expect.objectContaining({
        role: 'test_planner',
        priority: 'recommended',
      }),
    ]);

    snapshot.needs[0]?.evidenceIds.push('mutated');
    snapshot.needs[0]?.requiredContextKinds.push('mutated');

    expect(portfolio.needs()[0]?.evidenceIds).toEqual(['risk.required']);
    expect(portfolio.needs()[0]?.requiredContextKinds).toEqual(['workspace_file']);
  });

  it('answers role need priority replacement as a domain value object', () => {
    const recommended = {
      role: 'risk_reviewer',
      reason: 'recommended risk check',
      evidenceIds: ['risk.recommended'],
      expectedOutput: 'risk_review',
      requiredCapabilities: ['risk.review'],
      requiredContextKinds: ['git_diff'],
      priority: 'recommended',
    } as const;
    const required = {
      ...recommended,
      reason: 'required risk check',
      evidenceIds: ['risk.required'],
      priority: 'required',
    } as const;

    expect(RoleNeedPriority.from(recommended).required()).toBe(false);
    expect(RoleNeedPriority.from(recommended).outranks(undefined)).toBe(true);
    expect(RoleNeedPriority.from(recommended).outranks(required)).toBe(false);
    expect(RoleNeedPriority.from(required).required()).toBe(true);
    expect(RoleNeedPriority.from(required).outranks(recommended)).toBe(true);
  });

  it('merges role need sources through portfolio collaboration', () => {
    const firstSource = {
      needs: [{
        role: 'risk_reviewer',
        reason: 'recommended risk check',
        evidenceIds: ['risk.recommended'],
        expectedOutput: 'risk_review',
        requiredCapabilities: ['risk.review'],
        requiredContextKinds: ['git_diff'],
        priority: 'recommended',
      }, {
        role: 'test_planner',
        reason: 'test plan is useful',
        evidenceIds: ['verification.recommended'],
        expectedOutput: 'test_plan',
        requiredCapabilities: ['test.plan'],
        requiredContextKinds: ['workspace_file'],
        priority: 'recommended',
      }],
    } satisfies DynamicWorkflowRoleNeedPortfolioSource;
    const secondSource = {
      needs: [{
        role: 'risk_reviewer',
        reason: 'required risk check',
        evidenceIds: ['risk.required'],
        expectedOutput: 'risk_review',
        requiredCapabilities: ['risk.review'],
        requiredContextKinds: ['workspace_file'],
        priority: 'required',
      }],
    } satisfies DynamicWorkflowRoleNeedPortfolioSource;

    const portfolio = DynamicWorkflowRoleNeedPortfolio.fromSources([
      firstSource,
      secondSource,
    ]);
    const sourceRead = portfolio.asSource() as DynamicWorkflowRoleNeedPortfolioMutableSource;
    sourceRead.needs[0]!.evidenceIds.push('mutated');

    expect(portfolio.snapshot()).toEqual({
      needs: [
        {
          role: 'risk_reviewer',
          reason: 'required risk check',
          evidenceIds: ['risk.required'],
          expectedOutput: 'risk_review',
          requiredCapabilities: ['risk.review'],
          requiredContextKinds: ['workspace_file'],
          priority: 'required',
        },
        {
          role: 'test_planner',
          reason: 'test plan is useful',
          evidenceIds: ['verification.recommended'],
          expectedOutput: 'test_plan',
          requiredCapabilities: ['test.plan'],
          requiredContextKinds: ['workspace_file'],
          priority: 'recommended',
        },
      ],
      roleCount: 2,
      requiredCount: 1,
    });
  });

  it('owns dynamic workflow role need threshold defaults and overrides', () => {
    expect(DynamicWorkflowRoleNeedPolicyThresholds.defaults().snapshot()).toEqual({
      knowledgeRoleConfidence: 0.6,
      riskReviewScore: 0.62,
      requiredRiskReviewScore: 0.45,
      verificationScore: 0.6,
      requiredVerificationScore: 0.45,
      contextSufficiencyScore: 0.68,
      domainComplexityScore: 0.72,
      requiredDomainComplexityScore: 0.55,
    });

    expect(DynamicWorkflowRoleNeedPolicyThresholds.from({
      riskReviewScore: 0.7,
      contextSufficiencyScore: 0.5,
    }).snapshot()).toEqual({
      knowledgeRoleConfidence: 0.6,
      riskReviewScore: 0.7,
      requiredRiskReviewScore: 0.45,
      verificationScore: 0.6,
      requiredVerificationScore: 0.45,
      contextSufficiencyScore: 0.5,
      domainComplexityScore: 0.72,
      requiredDomainComplexityScore: 0.55,
    });
  });

  it('combines confidence and runtime profile reads as workflow need evidence', () => {
    const derivation = RuntimeTaskProfileDerivation.from({
      routeKind: 'workspace_edit_plan',
      output: {
        kind: 'workspace_edit_plan',
        hasContract: true,
        requiresVerification: true,
      },
      routeRequiredCapabilities: ['workspace.plan'],
      toolPolicy: {
        workspaceEdit: 'proposalOnly',
        shellCommand: 'allowed',
      },
      toolLoads: [{ capability: 'workspace.edit', status: 'requires_approval' }],
      contextLoads: [{ kind: 'workspace_file', required: true }],
      handoff: { status: 'needs_context' },
      verificationSignals: {
        hasOutputContract: true,
      },
      knowledgeEvidence: [{
        id: 'knowledge-risk',
        source: 'lightrag',
        supportsRoleNeeds: ['risk_reviewer'],
        supportsCapabilities: ['risk.review'],
        requiredContextKinds: ['git_diff'],
        riskSignals: ['runtime-risk'],
        verificationSignals: [],
        confidence: 0.9,
        summary: 'Risk review is useful.',
      }],
    });
    const evidence = RuntimeWorkflowNeedEvidence.from({
      confidence: {
        score: 0.62,
        threshold: 0.75,
        decision: 'request_context',
        dimensions: {
          ambiguity: { id: 'ambiguity', score: 0.9, weight: 1, reasons: [] },
          domainComplexity: { id: 'domainComplexity', score: 0.4, weight: 1, reasons: [] },
          risk: { id: 'risk', score: 0.3, weight: 1, reasons: [] },
          contextSufficiency: { id: 'contextSufficiency', score: 0.2, weight: 1, reasons: [] },
          executionReadiness: { id: 'executionReadiness', score: 0.7, weight: 1, reasons: [] },
          verifiability: { id: 'verifiability', score: 0.5, weight: 1, reasons: [] },
        },
        spawnBudget: 2,
        recommendedAgents: [],
        requiredApprovals: ['workspace.edit'],
        missingContext: ['workspace file'],
        risks: ['write risk'],
        traceSummary: 'needs context',
      },
      runtimeTaskProfile: derivation.toProfile(),
    });
    const snapshot = evidence.snapshot() as RuntimeWorkflowNeedEvidenceMutableSnapshot;

    expect(evidence.hasRuntimeTaskProfile()).toBe(true);
    expect(evidence.confidenceEvidence().riskScore()).toBe(0.3);
    expect(evidence.toolExposure()?.allowsShell()).toBe(true);
    expect(evidence.contextWorkflowEvidence()?.hasContextInterruption()).toBe(true);
    expect(evidence.verificationWorkflowEvidence()?.requiresVerification()).toBe(true);
    expect(evidence.specialistNeed()?.hasSpecialistDemand()).toBe(true);
    expect(evidence.supportsKnowledgeRole({
      role: 'risk_reviewer',
      minimumConfidence: 0.8,
    })).toBe(true);

    snapshot.confidenceEvidence.missingContext.push('mutated');
    snapshot.confidenceEvidence.risks.push('mutated-risk');

    expect(evidence.confidenceEvidence().missingContext()).toEqual(['workspace file']);
    expect(evidence.confidenceEvidence().risks()).toEqual(['write risk']);
  });

  it('exposes workflow need evidence material for dynamic workflow collaboration', () => {
    const runtimeTaskProfile = RuntimeTaskProfileDerivation.from({
      routeKind: 'workspace_edit_plan',
      output: {
        kind: 'workspace_edit_plan',
        hasContract: true,
        requiresVerification: true,
      },
      toolPolicy: {
        shellCommand: 'allowed',
      },
      toolLoads: [{ capability: 'workspace.edit', status: 'selected' }],
      contextLoads: [{ kind: 'workspace_file', required: true }],
      knowledgeEvidence: [{
        id: 'knowledge-risk',
        source: 'lightrag',
        supportsRoleNeeds: ['risk_reviewer'],
        supportsCapabilities: ['risk.review'],
        requiredContextKinds: ['git_diff'],
        riskSignals: ['runtime-risk'],
        verificationSignals: [],
        confidence: 0.9,
        summary: 'Risk review is useful.',
      }],
    }).toProfile();
    const confidence: ExecutionConfidenceReport = {
      score: 0.62,
      threshold: 0.75,
      decision: 'request_context' as const,
      dimensions: {
        ambiguity: { id: 'ambiguity', score: 0.9, weight: 1, reasons: [] },
        domainComplexity: { id: 'domainComplexity', score: 0.4, weight: 1, reasons: [] },
        risk: { id: 'risk', score: 0.3, weight: 1, reasons: [] },
        contextSufficiency: { id: 'contextSufficiency', score: 0.2, weight: 1, reasons: [] },
        executionReadiness: { id: 'executionReadiness', score: 0.7, weight: 1, reasons: [] },
        verifiability: { id: 'verifiability', score: 0.5, weight: 1, reasons: [] },
      },
      spawnBudget: 2,
      recommendedAgents: [],
      requiredApprovals: [],
      missingContext: ['workspace file'],
      risks: ['write risk'],
      traceSummary: 'needs context',
    };
    const material = RuntimeWorkflowNeedEvidenceMaterial.from({
      confidence,
      runtimeTaskProfile,
    });

    expect(material.needEvidence().hasRuntimeTaskProfile()).toBe(true);
    expect(material.confidenceEvidence().riskScore()).toBe(0.3);
    expect(material.toolExposure()?.allowsShell()).toBe(true);
    expect(material.contextWorkflowEvidence()?.hasMissingContext()).toBe(false);
    expect(material.verificationWorkflowEvidence()?.requiresVerification()).toBe(true);
    expect(material.specialistNeed()?.hasSpecialistDemand()).toBe(true);
    expect(material.supportsKnowledgeRole('risk_reviewer', 0.8)).toBe(true);
    expect(material.knowledgeRoleSupport('risk_reviewer', 0.8)?.matchingEvidenceIds()).toEqual(['knowledge-risk']);

    expect(RuntimeWorkflowNeedEvidenceMaterial.fromOptional({
      material,
      source: {
        confidence: {
          ...confidence,
          score: 0.1,
          threshold: 0.9,
          decision: 'stop',
          spawnBudget: 0,
          recommendedAgents: [],
          requiredApprovals: [],
          missingContext: [],
          risks: [],
          traceSummary: 'ignored',
        },
      },
    }).confidenceEvidence().riskScore()).toBe(0.3);
    expect(RuntimeWorkflowNeedEvidenceMaterial.fromOptional({
      source: {
        confidence: {
          ...confidence,
          score: 0.1,
          threshold: 0.9,
          decision: 'stop',
          spawnBudget: 0,
          recommendedAgents: [],
          requiredApprovals: [],
          missingContext: [],
          risks: [],
          traceSummary: 'fallback',
        },
      },
    }).confidenceEvidence().missingContext()).toEqual([]);
  });

  it('judges workspace edit implementation planner role need through a domain policy', () => {
    const portfolio = new WorkspaceEditPlanningRoleNeedPolicy().assess({
      planningRequired: true,
    });

    expect(portfolio.needs()).toEqual([{
      role: 'implementation_planner',
      reason: 'workspace edit route는 파일 변경 계획과 검증 가능한 산출물 구조화가 필요합니다.',
      evidenceIds: ['route.workspace_edit_plan'],
      expectedOutput: 'workspace_edit_plan',
      requiredCapabilities: ['workspace.edit.proposal', 'implementation.plan'],
      requiredContextKinds: ['workspace_root', 'workspace_file', 'mission_doc'],
      priority: 'required',
    }]);

    expect(new WorkspaceEditPlanningRoleNeedPolicy().assess({
      planningRequired: false,
    }).needs()).toEqual([]);
  });

  it('judges workspace edit implementation planner from planning need material', () => {
    const policy = new WorkspaceEditPlanningRoleNeedPolicy();

    expect(policy.assess({
      planningNeed: {
        required: () => true,
      },
    }).needs()).toEqual([expect.objectContaining({
      role: 'implementation_planner',
      expectedOutput: 'workspace_edit_plan',
      priority: 'required',
    })]);
    expect(policy.assess({
      planningNeed: {
        required: () => false,
      },
      planningRequired: true,
    }).needs()).toEqual([]);
  });

  it('judges risk reviewer role need through a domain policy', () => {
    const evidence = RuntimeWorkflowNeedEvidence.from({
      confidence: {
        score: 0.58,
        threshold: 0.75,
        decision: 'request_approval',
        dimensions: {
          ambiguity: { id: 'ambiguity', score: 0.9, weight: 1, reasons: [] },
          domainComplexity: { id: 'domainComplexity', score: 0.8, weight: 1, reasons: [] },
          risk: { id: 'risk', score: 0.4, weight: 1, reasons: [] },
          contextSufficiency: { id: 'contextSufficiency', score: 0.8, weight: 1, reasons: [] },
          executionReadiness: { id: 'executionReadiness', score: 0.8, weight: 1, reasons: [] },
          verifiability: { id: 'verifiability', score: 0.8, weight: 1, reasons: [] },
        },
        spawnBudget: 2,
        recommendedAgents: [],
        requiredApprovals: ['workspace.edit'],
        missingContext: [],
        risks: [],
        traceSummary: 'approval required',
      },
      runtimeTaskProfile: RuntimeTaskProfileDerivation.from({
        routeKind: 'workspace_edit_plan',
        output: {
          kind: 'workspace_edit_plan',
          hasContract: true,
          requiresVerification: true,
        },
        toolPolicy: {
          shellCommand: 'allowed',
        },
        toolLoads: [],
        contextLoads: [],
        knowledgeEvidence: [{
          id: 'knowledge-risk',
          source: 'lightrag',
          supportsRoleNeeds: ['risk_reviewer'],
          supportsCapabilities: ['risk.review'],
          requiredContextKinds: ['git_diff'],
          riskSignals: ['dangerous-change'],
          verificationSignals: [],
          confidence: 0.9,
          summary: 'Risk review recommended.',
        }],
      }).toProfile(),
    });

    const portfolio = new RiskReviewRoleNeedPolicy().assess({
      evidence,
      riskReviewScore: 0.62,
      requiredRiskReviewScore: 0.45,
      knowledgeRoleConfidence: 0.6,
    });

    expect(portfolio.needs()).toEqual([
      expect.objectContaining({
        role: 'risk_reviewer',
        priority: 'required',
        evidenceIds: expect.arrayContaining([
          'confidence.risk.low',
          'confidence.required_approvals',
          'tool.shell.allowed',
          'knowledge-risk',
        ]),
      }),
    ]);
  });

  it('judges design reviewer role need from workflow knowledge evidence', () => {
    const evidence = RuntimeWorkflowNeedEvidence.from({
      confidence: {
        score: 0.9,
        threshold: 0.75,
        decision: 'single_agent',
        dimensions: {
          ambiguity: { id: 'ambiguity', score: 0.9, weight: 1, reasons: [] },
          domainComplexity: { id: 'domainComplexity', score: 0.9, weight: 1, reasons: [] },
          risk: { id: 'risk', score: 0.9, weight: 1, reasons: [] },
          contextSufficiency: { id: 'contextSufficiency', score: 0.9, weight: 1, reasons: [] },
          executionReadiness: { id: 'executionReadiness', score: 0.9, weight: 1, reasons: [] },
          verifiability: { id: 'verifiability', score: 0.9, weight: 1, reasons: [] },
        },
        spawnBudget: 1,
        recommendedAgents: [],
        requiredApprovals: [],
        missingContext: [],
        risks: [],
        traceSummary: 'ready',
      },
      runtimeTaskProfile: RuntimeTaskProfileDerivation.from({
        routeKind: 'model_response',
        output: {
          kind: 'final_answer',
          hasContract: false,
          requiresVerification: false,
        },
        toolPolicy: {},
        knowledgeEvidence: [{
          id: 'knowledge-design',
          source: 'lightrag',
          supportsRoleNeeds: ['design_reviewer'],
          supportsCapabilities: ['design.review'],
          requiredContextKinds: ['workspace_file'],
          riskSignals: [],
          verificationSignals: [],
          confidence: 0.82,
          summary: 'Design review is useful.',
        }],
      }).toProfile(),
    });

    const portfolio = new DesignReviewRoleNeedPolicy().assess({
      evidence,
      knowledgeRoleConfidence: 0.8,
    });

    expect(portfolio.needs()).toEqual([
      expect.objectContaining({
        role: 'design_reviewer',
        evidenceIds: ['knowledge-design'],
        priority: 'recommended',
        requiredCapabilities: ['design.review', 'ui.review'],
      }),
    ]);
  });

  it('judges domain specialist role need from complexity and profile demand', () => {
    const evidence = RuntimeWorkflowNeedEvidence.from({
      confidence: {
        score: 0.7,
        threshold: 0.75,
        decision: 'spawn_agents',
        dimensions: {
          ambiguity: { id: 'ambiguity', score: 0.9, weight: 1, reasons: [] },
          domainComplexity: { id: 'domainComplexity', score: 0.42, weight: 1, reasons: [] },
          risk: { id: 'risk', score: 0.9, weight: 1, reasons: [] },
          contextSufficiency: { id: 'contextSufficiency', score: 0.9, weight: 1, reasons: [] },
          executionReadiness: { id: 'executionReadiness', score: 0.9, weight: 1, reasons: [] },
          verifiability: { id: 'verifiability', score: 0.9, weight: 1, reasons: [] },
        },
        spawnBudget: 3,
        recommendedAgents: [],
        requiredApprovals: [],
        missingContext: [],
        risks: [],
        traceSummary: 'complex domain work',
      },
      runtimeTaskProfile: RuntimeTaskProfileDerivation.from({
        routeKind: 'workspace_edit_plan',
        output: {
          kind: 'workspace_edit_plan',
          hasContract: true,
          requiresVerification: true,
        },
        routeRequiredCapabilities: ['workspace.plan', 'schema.review', 'quality.evaluate'],
        toolPolicy: {},
        toolLoads: [{ capability: 'workspace.edit', status: 'loaded' }],
        contextLoads: [
          { kind: 'workspace_file', required: true },
          { kind: 'mission_doc', required: true },
        ],
      }).toProfile(),
    });

    const portfolio = new DomainSpecialistRoleNeedPolicy().assess({
      evidence,
      domainComplexityScore: 0.72,
      requiredDomainComplexityScore: 0.55,
    });

    expect(portfolio.needs()).toEqual([
      expect.objectContaining({
        role: 'domain_specialist',
        priority: 'required',
        requiredCapabilities: [
          'workspace.plan',
          'schema.review',
          'quality.evaluate',
          'workspace.edit',
        ],
        requiredContextKinds: ['workspace_file', 'mission_doc'],
      }),
    ]);
  });

  it('judges verification role need from confidence, contract, profile, and knowledge evidence', () => {
    const evidence = RuntimeWorkflowNeedEvidence.from({
      confidence: {
        score: 0.62,
        threshold: 0.75,
        decision: 'execute_with_review',
        dimensions: {
          ambiguity: { id: 'ambiguity', score: 0.9, weight: 1, reasons: [] },
          domainComplexity: { id: 'domainComplexity', score: 0.9, weight: 1, reasons: [] },
          risk: { id: 'risk', score: 0.9, weight: 1, reasons: [] },
          contextSufficiency: { id: 'contextSufficiency', score: 0.9, weight: 1, reasons: [] },
          executionReadiness: { id: 'executionReadiness', score: 0.8, weight: 1, reasons: [] },
          verifiability: { id: 'verifiability', score: 0.42, weight: 1, reasons: [] },
        },
        spawnBudget: 2,
        recommendedAgents: [],
        requiredApprovals: [],
        missingContext: [],
        risks: [],
        traceSummary: 'verification needed',
      },
      runtimeTaskProfile: RuntimeTaskProfileDerivation.from({
        routeKind: 'workspace_edit_plan',
        output: {
          kind: 'workspace_edit_plan',
          hasContract: true,
          requiresVerification: true,
        },
        toolPolicy: {},
        knowledgeEvidence: [{
          id: 'knowledge-test',
          source: 'lightrag',
          supportsRoleNeeds: ['test_planner'],
          supportsCapabilities: ['test.plan'],
          requiredContextKinds: ['workspace_file'],
          riskSignals: [],
          verificationSignals: ['regression-risk'],
          confidence: 0.91,
          summary: 'Regression planning is useful.',
        }],
      }).toProfile(),
    });

    const portfolio = new VerificationRoleNeedPolicy().assess({
      evidence,
      verificationScore: 0.6,
      requiredVerificationScore: 0.45,
      knowledgeRoleConfidence: 0.8,
      outputVerificationRequired: true,
      outputVerificationEvidenceIds: ['output_contract.requires_verification'],
      routeProducesWorkspaceEditPlan: true,
    });

    expect(portfolio.needs()).toEqual([
      expect.objectContaining({
        role: 'test_planner',
        priority: 'required',
        evidenceIds: expect.arrayContaining([
          'confidence.verifiability.low',
          'output_contract.requires_verification',
          'runtime_profile.requires_verification',
        ]),
        requiredCapabilities: ['test.plan', 'quality.evaluate'],
      }),
    ]);
  });

  it('judges verification role need from output and route source material', () => {
    const evidence = RuntimeWorkflowNeedEvidence.from({
      confidence: {
        score: 0.82,
        threshold: 0.75,
        decision: 'single_agent',
        dimensions: {
          ambiguity: { id: 'ambiguity', score: 0.9, weight: 1, reasons: [] },
          domainComplexity: { id: 'domainComplexity', score: 0.9, weight: 1, reasons: [] },
          risk: { id: 'risk', score: 0.9, weight: 1, reasons: [] },
          contextSufficiency: { id: 'contextSufficiency', score: 0.9, weight: 1, reasons: [] },
          executionReadiness: { id: 'executionReadiness', score: 0.9, weight: 1, reasons: [] },
          verifiability: { id: 'verifiability', score: 0.9, weight: 1, reasons: [] },
        },
        spawnBudget: 1,
        recommendedAgents: [],
        requiredApprovals: [],
        missingContext: [],
        risks: [],
        traceSummary: 'verification source',
      },
      runtimeTaskProfile: RuntimeTaskProfileDerivation.from({
        routeKind: 'workspace_edit_plan',
        output: {
          kind: 'workspace_edit_plan',
          hasContract: false,
          requiresVerification: false,
        },
        toolPolicy: {},
      }).toProfile(),
    });

    const portfolio = new VerificationRoleNeedPolicy().assess({
      evidence,
      verificationScore: 0.6,
      requiredVerificationScore: 0.45,
      knowledgeRoleConfidence: 0.8,
      outputVerification: {
        required: () => true,
        evidenceIds: () => ['output_contract.requires_verification'],
      },
      outputVerificationRequired: false,
      outputVerificationEvidenceIds: ['primitive-ignored'],
      workspaceEditRoute: {
        producesWorkspaceEditPlan: () => true,
      },
      routeProducesWorkspaceEditPlan: false,
    });

    expect(portfolio.needs()).toEqual([
      expect.objectContaining({
        role: 'test_planner',
        priority: 'recommended',
        evidenceIds: expect.arrayContaining([
          'output_contract.requires_verification',
        ]),
      }),
    ]);
    expect(portfolio.needs()[0]?.evidenceIds).not.toContain('primitive-ignored');
  });

  it('judges context scout role need from confidence, inspection, and context workflow evidence', () => {
    const evidence = RuntimeWorkflowNeedEvidence.from({
      confidence: {
        score: 0.58,
        threshold: 0.75,
        decision: 'request_context',
        dimensions: {
          ambiguity: { id: 'ambiguity', score: 0.9, weight: 1, reasons: [] },
          domainComplexity: { id: 'domainComplexity', score: 0.9, weight: 1, reasons: [] },
          risk: { id: 'risk', score: 0.9, weight: 1, reasons: [] },
          contextSufficiency: { id: 'contextSufficiency', score: 0.51, weight: 1, reasons: [] },
          executionReadiness: { id: 'executionReadiness', score: 0.5, weight: 1, reasons: [] },
          verifiability: { id: 'verifiability', score: 0.9, weight: 1, reasons: [] },
        },
        spawnBudget: 2,
        recommendedAgents: [],
        requiredApprovals: [],
        missingContext: ['workspace architecture note'],
        risks: [],
        traceSummary: 'context required',
      },
      runtimeTaskProfile: RuntimeTaskProfileDerivation.from({
        routeKind: 'model_response',
        output: {
          kind: 'final_answer',
          hasContract: false,
          requiresVerification: false,
        },
        toolPolicy: {},
        handoff: { status: 'needs_context' },
        inspection: {
          status: 'insufficient',
          missingContextCount: 1,
          riskyContextCount: 0,
          misplacedContextCount: 0,
        },
      }).toProfile(),
    });

    const portfolio = new ContextScoutRoleNeedPolicy().assess({
      evidence,
      contextSufficiencyScore: 0.68,
      inspectionInsufficient: true,
    });

    expect(portfolio.needs()).toEqual([
      expect.objectContaining({
        role: 'context_scout',
        priority: 'required',
        evidenceIds: expect.arrayContaining([
          'confidence.context_sufficiency.low',
          'inspection.insufficient',
          'confidence.missing_context.0',
        ]),
        requiredContextKinds: ['session_recall', 'mission_doc', 'workspace_directory'],
      }),
    ]);
  });

  it('judges context scout role need from context recovery material', () => {
    const evidence = RuntimeWorkflowNeedEvidence.from({
      confidence: {
        score: 0.82,
        threshold: 0.75,
        decision: 'request_context',
        dimensions: {
          ambiguity: { id: 'ambiguity', score: 0.9, weight: 1, reasons: [] },
          domainComplexity: { id: 'domainComplexity', score: 0.9, weight: 1, reasons: [] },
          risk: { id: 'risk', score: 0.9, weight: 1, reasons: [] },
          contextSufficiency: { id: 'contextSufficiency', score: 0.9, weight: 1, reasons: [] },
          executionReadiness: { id: 'executionReadiness', score: 0.9, weight: 1, reasons: [] },
          verifiability: { id: 'verifiability', score: 0.9, weight: 1, reasons: [] },
        },
        spawnBudget: 1,
        recommendedAgents: [],
        requiredApprovals: [],
        missingContext: [],
        risks: [],
        traceSummary: 'context recovery source',
      },
    });

    const portfolio = new ContextScoutRoleNeedPolicy().assess({
      evidence,
      contextSufficiencyScore: 0.68,
      contextRecovery: {
        requiresContextRecovery: () => true,
      },
      inspectionInsufficient: false,
    });

    expect(portfolio.needs()).toEqual([
      expect.objectContaining({
        role: 'context_scout',
        priority: 'required',
        evidenceIds: ['inspection.insufficient'],
      }),
    ]);
  });
});

type DynamicWorkflowRoleNeedPortfolioMutableSnapshot = ReturnType<DynamicWorkflowRoleNeedPortfolio['snapshot']> & {
  needs: {
    evidenceIds: string[];
    requiredContextKinds: string[];
  }[];
};

type DynamicWorkflowRoleNeedPortfolioMutableSource = DynamicWorkflowRoleNeedPortfolioSource & {
  needs: {
    evidenceIds: string[];
  }[];
};

type RuntimeWorkflowNeedEvidenceMutableSnapshot = ReturnType<RuntimeWorkflowNeedEvidence['snapshot']> & {
  confidenceEvidence: {
    missingContext: string[];
    risks: string[];
  };
};

type RuntimeApprovalDemandSourceSetMutableSnapshot = ReturnType<RuntimeApprovalDemandSourceSet['snapshot']> & {
  toolCapabilityRefs: string[];
  mcpCapabilityRefs: string[];
  assistantHookCapabilityRefs: string[];
  capabilityRefs: string[];
};
