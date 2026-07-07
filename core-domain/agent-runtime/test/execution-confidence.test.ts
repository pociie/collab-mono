import { describe, expect, it } from 'vitest';
import {
  ConfidenceAgentCandidateRoster,
  ConfidenceApprovalSet,
  ConfidenceContextFindingMessages,
  ConfidenceDimensionEvaluationSet,
  ConfidenceEvaluationContext,
  ConfidenceExecutionLimits,
  DefaultExecutionTaskClassifier,
  ExecutionConfidenceEvaluator,
  ExecutionConfidenceGateMaterial,
  ExecutionConfidenceRuntimeStatus,
  ExecutionConfidenceTransitionSummary,
  ExecutionTaskClassInference,
  TaskConfidencePosture,
  type ExecutionConfidenceEvidenceSnapshot,
  type ExecutionConfidenceGateMaterialSnapshot,
} from '../domain/confidence/index.js';

describe('TaskConfidencePosture', () => {
  it('describes simple-answer confidence posture as a reusable value object', () => {
    const posture = TaskConfidencePosture.fromTaskClass('simple_answer');

    expect(posture.taskClass()).toBe('simple_answer');
    expect(posture.isSimpleAnswer()).toBe(true);
    expect(posture.isSecuritySensitive()).toBe(false);
    expect(posture.requiresSpecialistReview()).toBe(false);
    expect(posture.snapshot()).toEqual({
      taskClass: 'simple_answer',
      simpleAnswer: true,
      securitySensitive: false,
      specialistReviewRequired: false,
    });
  });

  it('describes security-sensitive confidence posture and keeps context wrappers compatible', () => {
    const context = new ConfidenceEvaluationContext({
      requestRef: 'request-1',
      userInstruction: 'Update security policy.',
    }, 'security_sensitive');
    const posture = context.taskPosture();

    expect(posture.isSimpleAnswer()).toBe(false);
    expect(posture.isSecuritySensitive()).toBe(true);
    expect(posture.requiresSpecialistReview()).toBe(true);
    expect(context.isSimpleAnswer()).toBe(false);
    expect(context.isSecuritySensitive()).toBe(true);
    expect(context.requiresSpecialistReview()).toBe(true);
  });

  it('answers fallback tool policy risk through confidence context material', () => {
    const context = new ConfidenceEvaluationContext({
      requestRef: 'request-tool-policy-risk',
      userInstruction: 'Patch files with shell support.',
      toolPolicy: {
        workspaceEdit: 'allowed',
        shellCommand: 'allowed',
        providerNativeTools: 'allowed',
      },
    }, 'code_change');
    const risk = context.toolPolicyRisk();

    expect(risk?.allowsWorkspaceWrite()).toBe(true);
    expect(risk?.allowsShell()).toBe(true);
    expect(risk?.allowsProviderNativeTools()).toBe(true);
    expect(risk?.profile()).toMatchObject({
      workspaceWriteAllowed: true,
      workspaceProposalRequired: false,
      shellAllowed: true,
      providerNativeToolsAllowed: true,
      approvalRequiredCapabilities: [],
    });
  });

  it('answers fallback verification signals through confidence context material', () => {
    const context = new ConfidenceEvaluationContext({
      requestRef: 'request-verification-signal-coverage',
      userInstruction: 'Patch files and verify the output.',
      verificationSignals: {
        hasTests: true,
        hasDiff: true,
        hasOutputContract: true,
        hasReviewCriteria: false,
      },
    }, 'code_change');
    const coverage = context.verificationSignalCoverage();

    expect(coverage?.snapshot()).toEqual({
      hasTests: true,
      hasDiff: true,
      hasOutputContract: true,
      hasReviewCriteria: false,
      requiresVerification: false,
    });
    expect(coverage?.hasOutputContract()).toBe(true);
  });

  it('answers context inspection posture through confidence context material', () => {
    const context = new ConfidenceEvaluationContext({
      requestRef: 'request-context-posture',
      userInstruction: 'Continue with missing context.',
      contextInspectionReport: {
        status: 'insufficient',
        traceSummary: 'Missing context.',
        missingContext: [{ message: 'workspace file missing' }],
        riskyContext: [],
        misplacedContext: [],
      },
    }, 'code_change');

    expect(context.contextInspectionPosture()?.requiresContextRecovery()).toBe(true);
    expect(context.contextInspectionPosture()?.warnsContextReadiness()).toBe(false);
  });

  it('answers context finding messages as reusable confidence material', () => {
    const missingContext = [{ message: 'workspace file missing' }];
    const riskyContext = [{ message: 'risky secret context' }];
    const misplacedContext = [{ message: 'foreign module detail' }];
    const missingContextCandidates = ['src/App.tsx'];
    const findingMessages = ConfidenceContextFindingMessages.from({
      inspection: {
        status: 'warning',
        traceSummary: 'Context has risks.',
        missingContext,
        riskyContext,
        misplacedContext,
      },
      verdict: {
        status: 'insufficient',
        missingContextCandidates,
      },
    });
    const snapshot = findingMessages.snapshot() as {
      missingContext: string[];
      risks: string[];
    };

    missingContext[0] = { message: 'mutated missing' };
    riskyContext[0] = { message: 'mutated risk' };
    misplacedContext[0] = { message: 'mutated misplaced' };
    missingContextCandidates.push('mutated-candidate');
    expect(findingMessages.missingContext()).toEqual([
      'workspace file missing',
      'src/App.tsx',
    ]);
    expect(findingMessages.risks()).toEqual([
      'risky secret context',
      'foreign module detail',
    ]);

    snapshot.missingContext.push('mutated-missing');
    snapshot.risks.push('mutated-risk');

    expect(findingMessages.missingContext()).toEqual([
      'workspace file missing',
      'src/App.tsx',
    ]);
    expect(findingMessages.risks()).toEqual([
      'risky secret context',
      'foreign module detail',
    ]);
  });

  it('answers agent candidate roster selection as reusable confidence material', () => {
    const scope = ['review'];
    const roster = ConfidenceAgentCandidateRoster.from([
      { id: 'planner', role: 'planner' },
      { id: 'reviewer', role: 'review' },
      { id: 'scoped-reviewer', scope },
      { id: 'tester', role: 'test' },
    ]);
    const snapshot = roster.snapshot() as {
      candidateIds: string[];
      reviewCandidateIds: string[];
      count: number;
    };

    scope.push('mutated');
    snapshot.candidateIds.push('mutated-candidate');
    snapshot.reviewCandidateIds.push('mutated-reviewer');

    expect(roster.count()).toBe(4);
    expect(roster.hasMultipleCandidates()).toBe(true);
    expect(roster.hasBroadCandidateSet()).toBe(true);
    expect(roster.spawnCandidateIds(3)).toEqual(['planner', 'reviewer', 'scoped-reviewer']);
    expect(roster.reviewCandidateIds()).toEqual(['reviewer', 'scoped-reviewer']);

    const context = new ConfidenceEvaluationContext({
      requestRef: 'request-agent-roster',
      userInstruction: 'Review this change.',
      agentCandidates: [
        { id: 'candidate-a' },
        { id: 'candidate-b' },
      ],
    }, 'code_change');

    expect(context.agentCandidateRoster().hasMultipleCandidates()).toBe(true);
  });

  it('answers confidence approval set as reusable decision material', () => {
    const approvals = [
      'risk_gate',
      'workspace_edit',
      'risk_gate',
      '',
    ];
    const approvalSet = ConfidenceApprovalSet.from(approvals);
    const snapshot = approvalSet.snapshot() as {
      approvals: string[];
      count: number;
      hasApprovals: boolean;
    };

    approvals.push('mutated-approval');
    expect(approvalSet.approvals()).toEqual(['risk_gate', 'workspace_edit']);
    expect(approvalSet.hasApprovals()).toBe(true);
    expect(approvalSet.count()).toBe(2);
    expect(snapshot).toEqual({
      approvals: ['risk_gate', 'workspace_edit'],
      count: 2,
      hasApprovals: true,
    });

    snapshot.approvals.push('mutated-approval');

    expect(approvalSet.approvals()).toEqual(['risk_gate', 'workspace_edit']);
    expect(ConfidenceApprovalSet.from([]).hasApprovals()).toBe(false);
  });

  it('answers confidence execution limits from task override or task class defaults', () => {
    const overridden = ConfidenceExecutionLimits.from({
      taskClass: 'code_change',
      task: {
        threshold: 0.91,
        spawnBudgetHint: 4,
      },
    });
    const defaulted = ConfidenceExecutionLimits.from({
      taskClass: 'simple_answer',
    });

    expect(overridden.snapshot()).toEqual({
      threshold: 0.91,
      spawnBudget: 4,
      taskClass: 'code_change',
    });
    expect(overridden.threshold()).toBe(0.91);
    expect(overridden.spawnBudget()).toBe(4);
    expect(defaulted.threshold()).toBeGreaterThan(0);
    expect(defaulted.spawnBudget()).toBeGreaterThan(0);

    const context = new ConfidenceEvaluationContext({
      requestRef: 'request-execution-limits',
      userInstruction: 'Answer status.',
    }, 'simple_answer');

    expect(context.executionLimits().snapshot()).toEqual(defaulted.snapshot());
  });

  it('requires specialist review for storage schema work without treating it as security-sensitive', () => {
    const posture = TaskConfidencePosture.fromTaskClass('storage_schema');

    expect(posture.isSecuritySensitive()).toBe(false);
    expect(posture.requiresSpecialistReview()).toBe(true);
  });

  it('infers runtime task class from intent and agent scope as a domain value object', () => {
    const scope = ['design'];
    const designInference = ExecutionTaskClassInference.from({
      intent: 'model_response',
      agentScope: scope,
    });

    expect(designInference.taskClass()).toBe('ui_design');
    expect(designInference.snapshot()).toEqual({
      taskClass: 'ui_design',
      intent: 'model_response',
      agentScope: ['design'],
    });

    scope.push('mutated');
    expect(designInference.snapshot().agentScope).toEqual(['design']);
    expect(ExecutionTaskClassInference.from({ intent: 'workspace_edit' }).taskClass()).toBe('code_change');
    expect(ExecutionTaskClassInference.from({ intent: 'status_query' }).taskClass()).toBe('simple_answer');
    expect(ExecutionTaskClassInference.from({ agentScope: ['devops'] }).taskClass()).toBe('storage_schema');
    expect(ExecutionTaskClassInference.from({ agentScope: ['doc'] }).taskClass()).toBe('document_draft');
  });

  it('classifies runtime task class from work area material without changing current semantics', () => {
    const classifier = new DefaultExecutionTaskClassifier();
    const workAreaIds = ['data'];

    expect(classifier.classify({
      requestRef: 'request-data-work-area',
      userInstruction: 'Update the data pipeline.',
      workAreaIds,
    })).toBe('code_change');

    workAreaIds.push('mutated');
    expect(classifier.classify({
      requestRef: 'request-design-work-area',
      userInstruction: 'Adjust the design.',
      workAreaIds: ['design'],
    })).toBe('ui_design');
    expect(classifier.classify({
      requestRef: 'request-doc-work-area',
      userInstruction: 'Draft the docs.',
      workAreaIds: ['doc'],
    })).toBe('document_draft');
  });

  it('evaluates confidence dimensions through a reusable evaluator collection', () => {
    const evaluators = [{
      id: 'risk' as const,
      evaluate: () => ({
        id: 'risk' as const,
        score: 0.42,
        weight: 1,
        reasons: ['custom risk evaluator'],
      }),
    }];
    const dimensionSet = new ConfidenceDimensionEvaluationSet(evaluators);
    const context = new ConfidenceEvaluationContext({
      requestRef: 'request-dimension-set',
      userInstruction: 'Review risk only.',
    }, 'code_change');

    evaluators.pop();
    const dimensions = dimensionSet.evaluate(context);

    expect(dimensions.risk.score).toBe(0.42);
    expect(dimensions.risk.reasons).toEqual(['custom risk evaluator']);
    expect(dimensions.ambiguity.score).toBe(1);
    expect(dimensions.contextSufficiency.score).toBe(1);
  });

  it('exposes execution confidence evaluation as a reusable outcome value object', () => {
    const evaluator = ExecutionConfidenceEvaluator.create();
    const outcome = evaluator.outcome({
      requestRef: 'request-1',
      userInstruction: 'Implement this change after checking context.',
      contextInspectionReport: {
        status: 'insufficient',
        traceSummary: 'Context insufficient.',
        missingContext: [{ message: 'workspace file is missing' }],
        riskyContext: [],
        misplacedContext: [],
      },
    });
    const report = outcome.report();

    expect(outcome.decision()).toBe('request_context');
    expect(outcome.requestsContext()).toBe(true);
    expect(outcome.stopsExecution()).toBe(false);
    expect(outcome.hasRisks()).toBe(false);
    expect(outcome.score()).toBe(report.score);
    expect(outcome.threshold()).toBe(report.threshold);
    expect(evaluator.evaluate({
      requestRef: 'request-1',
      userInstruction: 'Implement this change after checking context.',
      contextInspectionReport: {
        status: 'insufficient',
        traceSummary: 'Context insufficient.',
        missingContext: [{ message: 'workspace file is missing' }],
        riskyContext: [],
        misplacedContext: [],
      },
    })).toEqual(report);

    (report.missingContext as string[]).push('mutated');
    expect(outcome.report().missingContext).toEqual(['workspace file is missing']);
  });

  it('answers confidence evidence as a reusable value object for workflow decisions', () => {
    const evaluator = ExecutionConfidenceEvaluator.create();
    const outcome = evaluator.outcome({
      requestRef: 'request-confidence-evidence',
      userInstruction: 'Update workspace files and verify the result.',
      contextInspectionReport: {
        status: 'insufficient',
        traceSummary: 'Missing workspace context.',
        missingContext: [{ message: 'src/App.tsx missing' }],
        riskyContext: [],
        misplacedContext: [],
      },
      toolPolicy: {
        workspaceEdit: 'proposalOnly',
      },
      verificationSignals: {
        hasTests: false,
        hasDiff: false,
        hasOutputContract: true,
        hasReviewCriteria: false,
      },
    });

    const evidence = outcome.evidence();
    const snapshot = evidence.snapshot() as ExecutionConfidenceEvidenceMutableSnapshot;

    expect(evidence.riskScore()).toBe(outcome.report().dimensions.risk.score);
    expect(evidence.verifiabilityScore()).toBe(outcome.report().dimensions.verifiability.score);
    expect(evidence.contextSufficiencyScore()).toBe(outcome.report().dimensions.contextSufficiency.score);
    expect(evidence.domainComplexityScore()).toBe(outcome.report().dimensions.domainComplexity.score);
    expect(evidence.missingContext()).toEqual(['src/App.tsx missing']);
    expect(evidence.risks()).toEqual(outcome.report().risks);
    expect(evidence.missingContextEvidenceIds()).toEqual(['confidence.missing_context.0']);
    expect(evidence.riskEvidenceIds({ includeLowRiskScore: true })).toEqual([
      'confidence.risk.low',
      ...evidence.riskEvidenceIds(),
    ]);

    snapshot.missingContext.push('mutated');
    snapshot.risks.push('mutated-risk-material');
    snapshot.missingContextEvidenceIds.push('mutated-id');
    snapshot.riskEvidenceIds.push('mutated-risk');

    expect(evidence.missingContext()).toEqual(['src/App.tsx missing']);
    expect(evidence.risks()).toEqual(outcome.report().risks);
    expect(evidence.missingContextEvidenceIds()).toEqual(['confidence.missing_context.0']);
    expect(evidence.riskEvidenceIds()).toEqual(outcome.evidence().riskEvidenceIds());
  });

  it('answers gate material as a reusable confidence value object', () => {
    const evaluator = ExecutionConfidenceEvaluator.create();
    const outcome = evaluator.outcome({
      requestRef: 'request-confidence-gate-material',
      userInstruction: 'Patch the workspace with missing context.',
      contextInspectionReport: {
        status: 'insufficient',
        traceSummary: 'Missing workspace context.',
        missingContext: [{ message: 'workspace edit plan missing' }],
        riskyContext: [],
        misplacedContext: [],
      },
    });
    const report = outcome.report();
    const material = ExecutionConfidenceGateMaterial.from(report);
    const snapshot = material.snapshot() as ExecutionConfidenceGateMaterialMutableSnapshot;

    expect(outcome.gateMaterial().snapshot()).toEqual(material.snapshot());
    expect(material.decision()).toBe('request_context');
    expect(material.score()).toBe(report.score);
    expect(material.threshold()).toBe(report.threshold);
    expect(material.missingContext()).toEqual(['workspace edit plan missing']);
    expect(material.risks()).toEqual(report.risks);

    (report.missingContext as string[]).push('mutated-report-context');
    (report.risks as string[]).push('mutated-report-risk');
    snapshot.missingContext.push('mutated-snapshot-context');
    snapshot.risks.push('mutated-snapshot-risk');

    expect(material.missingContext()).toEqual(['workspace edit plan missing']);
    expect(material.risks()).toEqual(outcome.report().risks);
  });

  it('answers runtime trace status from confidence decisions', () => {
    expect(ExecutionConfidenceRuntimeStatus.from('single_agent').value()).toBe('success');
    expect(ExecutionConfidenceRuntimeStatus.from('request_context').failed()).toBe(true);
    expect(ExecutionConfidenceRuntimeStatus.from('stop').value()).toBe('failed');
    expect(ExecutionConfidenceRuntimeStatus.from({
      decision: () => 'execute_with_review',
    }).running()).toBe(true);
  });

  it('answers transition summaries as reusable confidence value objects', () => {
    const recommendedAgents = ['reviewer'];
    const transition = ExecutionConfidenceTransitionSummary.from({
      score: 0.42,
      threshold: 0.7,
      decision: 'request_context',
      action: 'request_context',
      recommendedAgents,
    });
    const snapshot = transition.snapshot() as unknown as ExecutionConfidenceTransitionSummaryMutableSnapshot;

    expect(transition.summary()).toBe(
      '신뢰도 42%가 기준 70%보다 낮아 추가 컨텍스트 요청로 전환합니다. · 후보 reviewer',
    );

    recommendedAgents.push('mutated');
    snapshot.recommendedAgents.push('snapshot-mutated');

    expect(transition.snapshot().recommendedAgents).toEqual(['reviewer']);
    expect(ExecutionConfidenceTransitionSummary.from({
      score: 0.5,
      threshold: 0.8,
      decision: 'execute_with_review',
    }).summary()).toBe('신뢰도 50%가 기준 80%보다 낮아 정책 미지정로 전환합니다.');
  });

  it('uses runtime knowledge signal value objects when evaluating risk confidence', () => {
    const evaluator = ExecutionConfidenceEvaluator.create();
    const outcome = evaluator.outcome({
      requestRef: 'request-knowledge-risk',
      userInstruction: 'Review this UI workflow change.',
      runtimeTaskProfile: {
        routeKind: 'model_response',
        outputKind: 'final_answer',
        actionAuthority: 'read_only',
        requiredCapabilities: [],
        requiredContextKinds: [],
        toolRisk: {
          workspaceWriteAllowed: false,
          workspaceProposalRequired: false,
          shellAllowed: false,
          providerNativeToolsAllowed: false,
          approvalRequiredCapabilities: [],
        },
        contextRisk: {
          missingContextCount: 0,
          riskyContextCount: 0,
          misplacedContextCount: 0,
          handoffReloadRequired: false,
        },
        verification: {
          hasTests: false,
          hasDiff: false,
          hasOutputContract: false,
          hasReviewCriteria: false,
          requiresVerification: false,
        },
        knowledgeEvidence: [{
          id: 'knowledge-risk',
          source: 'lightrag',
          supportsRoleNeeds: ['risk_reviewer'],
          supportsCapabilities: ['risk.review'],
          requiredContextKinds: [],
          riskSignals: ['workflow-risk'],
          verificationSignals: [],
          confidence: 0.8,
          summary: 'Risk signal from knowledge.',
        }],
      },
      contextInspectionReport: {
        status: 'sufficient',
        traceSummary: 'Risky workspace context.',
        missingContext: [],
        riskyContext: [{ message: 'workspace mutation risk' }],
        misplacedContext: [],
      },
    });

    expect(outcome.report().dimensions.risk.reasons).toContain(
      'workflow knowledge evidence가 risk signal을 제공합니다.',
    );
    expect(outcome.hasRisks()).toBe(true);
    expect(outcome.report().risks).toEqual(['workspace mutation risk']);
  });
});

type ExecutionConfidenceEvidenceMutableSnapshot = ExecutionConfidenceEvidenceSnapshot & {
  missingContext: string[];
  risks: string[];
  missingContextEvidenceIds: string[];
  riskEvidenceIds: string[];
};

type ExecutionConfidenceGateMaterialMutableSnapshot = ExecutionConfidenceGateMaterialSnapshot & {
  missingContext: string[];
  risks: string[];
};

type ExecutionConfidenceTransitionSummaryMutableSnapshot = {
  recommendedAgents: string[];
};
