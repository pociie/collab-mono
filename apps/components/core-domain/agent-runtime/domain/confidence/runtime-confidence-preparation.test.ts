import { describe, expect, it } from 'vitest';
import {
  RuntimeConfidenceRuntimeManifest,
  RuntimeConfidencePreparationPolicy,
  RuntimeConfidencePreparationRequest,
} from './index.js';

describe('RuntimeConfidencePreparationRequest', () => {
  it('uses explicit agent candidates for confidence evaluation', () => {
    expect(RuntimeConfidencePreparationRequest.from({
      agentCandidates: [
        { id: 'risk-reviewer', scope: ['risk', 'security'] },
        { id: 'test-planner', scope: ['test'] },
      ],
    }).agentCandidates()).toEqual([
      { id: 'risk-reviewer', role: 'risk', scope: ['risk', 'security'] },
      { id: 'test-planner', role: 'test', scope: ['test'] },
    ]);
  });

  it('falls back to the selected agent as the confidence candidate', () => {
    expect(RuntimeConfidencePreparationRequest.from({
      agent: {
        id: 'assistant',
        name: 'Assistant',
        tier: 'team',
        scope: ['code'],
      },
    }).agentCandidates()).toEqual([
      { id: 'assistant', role: 'code', scope: ['code'] },
    ]);
  });

  it('projects selected agent details as the primary dynamic workflow candidate', () => {
    expect(RuntimeConfidencePreparationRequest.from({
      agent: {
        id: 'assistant',
        name: 'Assistant',
        tier: 'team',
        scope: ['code'],
        skills: ['typescript'],
        mcps: ['filesystem'],
        assistantHooks: ['review'],
      },
    }).primaryAgentCandidate()).toEqual({
      id: 'assistant',
      name: 'Assistant',
      tier: 'team',
      scope: ['code'],
      skills: ['typescript'],
      mcps: ['filesystem'],
      assistantHooks: ['review'],
    });
  });

  it('keeps confidence preparation agent material isolated from source and read mutations', () => {
    const candidateScope = ['risk', 'security'];
    const agentScope = ['code'];
    const agentSkills = ['typescript'];
    const agentMcps = ['filesystem'];
    const assistantHooks = ['review'];
    const request = RuntimeConfidencePreparationRequest.from({
      agentCandidates: [
        { id: 'risk-reviewer', scope: candidateScope },
      ],
      agent: {
        id: 'assistant',
        scope: agentScope,
        skills: agentSkills,
        mcps: agentMcps,
        assistantHooks,
      },
    });

    candidateScope.push('source-mutated');
    agentScope.push('source-mutated');
    agentSkills.push('source-mutated');
    agentMcps.push('source-mutated');
    assistantHooks.push('source-mutated');

    const candidates = request.agentCandidates();
    const primary = request.primaryAgentCandidate();
    (candidates?.[0].scope as string[]).push('read-mutated');
    (primary?.scope as string[]).push('read-mutated');
    (primary?.skills as string[]).push('read-mutated');
    (primary?.mcps as string[]).push('read-mutated');
    (primary?.assistantHooks as string[]).push('read-mutated');

    expect(request.agentCandidates()).toEqual([
      { id: 'risk-reviewer', role: 'risk', scope: ['risk', 'security'] },
    ]);
    expect(request.primaryAgentCandidate()).toEqual({
      id: 'assistant',
      scope: ['code'],
      skills: ['typescript'],
      mcps: ['filesystem'],
      assistantHooks: ['review'],
    });
  });

  it('projects selected agent scope as isolated confidence material', () => {
    const sourceScope = ['code', 'review'];
    const request = RuntimeConfidencePreparationRequest.from({
      agent: {
        id: 'assistant',
        scope: sourceScope,
      },
    });

    sourceScope.push('source-mutated');
    const readScope = request.agentScope();
    (readScope as string[]).push('read-mutated');

    expect(request.agentScope()).toEqual(['code', 'review']);
    expect(RuntimeConfidencePreparationRequest.from({}).agentScope()).toBeUndefined();
  });

  it('infers task class from confidence preparation request material', () => {
    expect(RuntimeConfidencePreparationRequest.from({
      intent: 'workspace_edit',
    }).taskClass()).toBe('code_change');
    expect(RuntimeConfidencePreparationRequest.from({
      agent: {
        id: 'designer',
        scope: ['design'],
      },
    }).taskClass()).toBe('ui_design');
    expect(RuntimeConfidencePreparationRequest.from({
      agent: {
        id: 'docs',
        scope: ['doc'],
      },
    }).taskClass()).toBe('document_draft');
    expect(RuntimeConfidencePreparationRequest.from({
      intent: 'model_response',
      agent: { id: 'general', scope: ['code'] },
      outputContractRef: 'contract:markdown-document-draft',
    }).taskClass()).toBe('document_draft');
    expect(RuntimeConfidencePreparationRequest.from({}).taskClass()).toBe('code_change');
  });

  it('projects confidence policy as isolated preparation material', () => {
    const confidencePolicy: {
      threshold: number;
      spawnBudgetHint: number;
      lowConfidenceAction: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
    } = {
      threshold: 0.72,
      spawnBudgetHint: 2,
      lowConfidenceAction: 'request_context',
    };
    const request = RuntimeConfidencePreparationRequest.from({
      handoffFlow: {
        confidencePolicy,
      },
    });

    confidencePolicy.threshold = 0.1;
    confidencePolicy.spawnBudgetHint = 9;
    confidencePolicy.lowConfidenceAction = 'stop';

    const policy = request.confidencePolicy();
    const snapshot = policy?.snapshot();
    (snapshot as { threshold: number }).threshold = 0.2;

    expect(policy?.threshold()).toBe(0.72);
    expect(policy?.spawnBudgetHint()).toBe(2);
    expect(policy?.lowConfidenceAction()).toBe('request_context');
    expect(policy?.snapshot()).toEqual({
      threshold: 0.72,
      spawnBudgetHint: 2,
      lowConfidenceAction: 'request_context',
    });
    expect(policy?.preparationPolicyMaterial()).toEqual({
      confidenceThreshold: 0.72,
      spawnBudgetHint: 2,
      lowConfidenceAction: 'request_context',
    });
    expect(policy?.evaluationTaskPolicyMaterial()).toEqual({
      threshold: 0.72,
      spawnBudgetHint: 2,
    });
    expect(RuntimeConfidencePreparationPolicy.fromHandoff({
      confidencePolicy: {
        threshold: 0.72,
        spawnBudgetHint: 2,
        lowConfidenceAction: 'request_context',
      },
    })?.preparationPolicyMaterial()).toEqual({
      confidenceThreshold: 0.72,
      spawnBudgetHint: 2,
      lowConfidenceAction: 'request_context',
    });
    expect(RuntimeConfidencePreparationPolicy.fromHandoff({
      confidencePolicy: {
        threshold: 0.72,
        spawnBudgetHint: 2,
        lowConfidenceAction: 'request_context',
      },
    })?.evaluationTaskPolicyMaterial()).toEqual({
      threshold: 0.72,
      spawnBudgetHint: 2,
    });
    expect(RuntimeConfidencePreparationPolicy.fromHandoff(undefined)).toBeUndefined();
    expect(RuntimeConfidencePreparationRequest.from({}).confidencePolicy()).toBeUndefined();
  });

  it('adds verification signals for workspace edit intent', () => {
    expect(RuntimeConfidencePreparationRequest.from({
      intent: 'workspace_edit',
    }).verificationSignals()).toEqual({
      hasDiff: true,
      hasReviewCriteria: true,
    });
    expect(RuntimeConfidencePreparationRequest.from({
      intent: 'model_response',
    }).verificationSignals()).toBeUndefined();
    expect(RuntimeConfidencePreparationRequest.from({
      intent: 'model_response',
      outputContractRef: 'contract:markdown-document-draft',
    }).verificationSignals()).toEqual({
      hasOutputContract: true,
      hasReviewCriteria: true,
    });
  });

  it('materializes confidence runtime manifest from runtime context inventory', () => {
    const loadedContext = [{ id: 'ctx-1' }, { id: 'ctx-2' }];
    const manifest = RuntimeConfidenceRuntimeManifest.from({
      provider: 'openai',
      model: 'gpt-test',
      workspacePath: '/workspace/project',
      loadedContext,
    });
    loadedContext.push({ id: 'source-mutated' });

    expect(manifest.snapshot()).toEqual({
      provider: 'openai',
      model: 'gpt-test',
      workspacePath: '/workspace/project',
      loadedContextCount: 2,
    });
    expect(manifest.evaluationManifest()).toEqual({
      provider: 'openai',
      model: 'gpt-test',
      workspacePath: '/workspace/project',
      loadedContextCount: 2,
    });

    expect(RuntimeConfidenceRuntimeManifest.from({
      loadedContext: {
        count: () => 3,
      },
    }).snapshot()).toEqual({
      loadedContextCount: 3,
    });
  });
});
