import { describe, expect, it } from 'vitest';
import { instructionRoutingUseCases } from '../composition/instruction-routing.js';
import { projectConversationPurposeDecision } from '../read-model.js';

describe('Conversation purpose use cases', () => {
  it('exposes an immutable purpose read model', () => {
    const purpose = instructionRoutingUseCases().decideConversationPurpose.conduct({
      content: '계획에 따라 단계별로 작업을 진행해줘',
      requestRefId: 'request-purpose',
      taskRefId: 'task-purpose',
    });
    const readModel = projectConversationPurposeDecision(purpose);

    expect(readModel).toEqual({
      purpose: 'loop',
      confidence: expect.any(Number),
      evidence: expect.arrayContaining(['purpose:loop']),
      requestRefId: 'request-purpose',
      taskRefId: 'task-purpose',
      control: undefined,
      source: 'conversation_purpose',
    });
    expect(Object.isFrozen(readModel)).toBe(true);
    expect(Object.isFrozen(readModel.evidence)).toBe(true);
  });

  it('dual-projects purpose beside the unchanged legacy route output', () => {
    const useCases = instructionRoutingUseCases();
    const input = {
      content: 'README 문서를 수정해줘',
      requestRefId: 'request-dual',
      workspacePath: '/workspace',
    };
    const legacy = useCases.routeInstructionRequest.conduct(input);
    const observed = useCases.observeInstructionRouting.conduct(input);

    expect(observed.legacyRoute).toEqual(legacy);
    expect(Object.keys(observed.legacyRoute)).toEqual([
      'intent',
      'signalProfile',
      'continuationSignal',
      'route',
      'routeContract',
      'requestRef',
      'executionScope',
    ]);
    expect(observed.purposeDecision).toMatchObject({
      purpose: 'task',
      requestRefId: 'request-dual',
    });
    expect(Object.isFrozen(observed)).toBe(true);
  });

  it('keeps purpose independent from workspace, provider, model, agent, and structured route inputs', () => {
    const useCase = instructionRoutingUseCases().observeInstructionRouting;
    const base = {
      content: 'React 화면을 구현해줘',
      requestRefId: 'request-independent',
    };
    const withoutRuntimeMaterial = useCase.conduct(base).purposeDecision;
    const withRuntimeMaterial = useCase.conduct({
      ...base,
      workspacePath: '/workspace',
      hasWriteAccess: true,
      providerId: 'provider-a',
      modelId: 'model-a',
      availableAgents: [
        {
          agentId: 'agent-a',
          label: 'Agent A',
          role: 'frontend',
          capabilities: ['workspace.edit.proposal'],
          preferredTopologies: ['parallel'],
          toolPolicyHints: ['allowed'],
          contextRequirements: ['workspace_path'],
        },
      ],
      structuredJudgement: {
        primaryIntent: 'edit_workspace',
        workflowTopology: 'parallel',
        actionAuthority: 'write_granted',
        complexity: 'compound',
        risk: 'medium',
        needsHumanDecision: false,
        needsMoreContext: false,
        selectedAgentIds: ['agent-a'],
        requiredCapabilities: ['workspace.edit.proposal'],
        requiredContextKinds: ['workspace_path'],
        recommendedModelTier: 'strong',
        confidence: 0.99,
        reasoning: 'runtime-only material',
      },
    }).purposeDecision;

    expect(withRuntimeMaterial).toEqual(withoutRuntimeMaterial);
  });
});
