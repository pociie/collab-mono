import { describe, expect, it } from 'vitest';
import {
  CompanionAgentContextBlock,
  CompanionAgentContextPresence,
  CompanionDynamicAgentInstruction,
  CompanionAgentTurnPreparationPlan,
} from './index.js';

describe('CompanionAgentTurnPreparationPlan', () => {
  it('answers selected context presence through the preparation root', () => {
    const plan = CompanionAgentTurnPreparationPlan.from({
      companion: {
        runId: 'sub-risk',
        label: 'Risk Reviewer',
        purpose: '검토',
        instruction: '리스크를 검토해줘.',
      },
      context: [{
        kind: 'workspace_file',
        label: 'App.tsx',
        path: 'src/App.tsx',
      }],
    });

    expect(plan.contextPresence().snapshot()).toEqual({
      contextCount: 1,
      hasSelectedContext: true,
    });
  });

  it('prepares a companion turn from selected context and expected output contract', () => {
    const plan = CompanionAgentTurnPreparationPlan.from({
      systemPreamble: 'system preamble',
      companion: {
        runId: 'sub-risk',
        label: 'Risk Reviewer',
        purpose: '검토',
        instruction: '리스크를 검토해줘.',
        expectedOutput: 'risk_review',
      },
      context: [
        {
          kind: 'workspace_file',
          label: 'App.tsx',
          path: 'src/App.tsx',
          excerpt: 'component file',
          content: 'export const App = () => null;',
        },
      ],
      model: 'gpt-test',
      reasoningEffort: 'medium',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
    });
    const preparedTurn = plan.preparedTurn();
    const turn = preparedTurn.snapshot();

    expect(preparedTurn.traceSummary()).toBe('Risk Reviewer companion agent turn을 시작합니다.');
    expect(preparedTurn.outputSummary()).toBe('Risk Reviewer companion agent turn을 완료했습니다.');
    expect(turn.chatInput.system).toContain('system preamble');
    expect(turn.chatInput.system).toContain('리스크 리뷰');
    expect(turn.chatInput.messages[0].content).toContain('[workspace_file] App.tsx');
    expect(turn.chatInput.messages[0].content).toContain('path: src/App.tsx');
    expect(turn.chatInput.messages[0].content).toContain('content:\nexport const App = () => null;');
    expect(turn.chatInput.toolPolicy).toMatchObject({ workspaceEdit: 'proposalOnly' });
    expect(turn.traceSummary).toBe('Risk Reviewer companion agent turn을 시작합니다.');
    expect(plan.prepare()).toEqual(turn);
  });

  it('answers companion profile details as a reusable value object', () => {
    const dynamicAgent = {
      id: 'dynamic-planner',
      role: 'planner',
      purpose: '작업 계획 생성',
      instructions: '계획만 작성',
      outputContract: 'implementation_plan' as const,
      allowedContextKinds: ['workspace_file'],
      allowedTools: ['file.read'],
      deniedCapabilities: ['workspace_write'],
      ttl: 'run' as const,
    };
    const plan = CompanionAgentTurnPreparationPlan.from({
      companion: {
        runId: 'sub-dynamic',
        label: 'Dynamic Planner',
        purpose: '계획',
        instruction: '구현 계획을 제안해줘.',
        expectedOutput: 'implementation_plan',
        dynamicAgent,
      },
      context: [],
    });

    dynamicAgent.allowedTools.push('source-mutated-tool');
    dynamicAgent.deniedCapabilities.push('source-mutated-capability');

    const profile = plan.profile();
    const snapshot = profile.snapshot() as CompanionAgentProfileMutableSnapshot;
    const returnedDynamicAgent = profile.dynamicAgent() as CompanionAgentProfileMutableSnapshot['dynamicAgent'];

    expect(profile.runId()).toBe('sub-dynamic');
    expect(profile.label()).toBe('Dynamic Planner');
    expect(profile.purpose()).toBe('계획');
    expect(profile.instruction()).toBe('구현 계획을 제안해줘.');
    expect(profile.expectedOutput()).toBe('implementation_plan');
    expect(profile.hasDynamicAgent()).toBe(true);
    expect(profile.dynamicAgentInstruction()).toContain('allowedTools: file.read');
    expect(profile.startTraceSummary()).toBe('Dynamic Planner companion agent turn을 시작합니다.');
    expect(profile.completionSummary()).toBe('Dynamic Planner companion agent turn을 완료했습니다.');
    expect(snapshot).toMatchObject({
      runId: 'sub-dynamic',
      label: 'Dynamic Planner',
      purpose: '계획',
      instruction: '구현 계획을 제안해줘.',
      expectedOutput: 'implementation_plan',
      hasDynamicAgent: true,
      startTraceSummary: 'Dynamic Planner companion agent turn을 시작합니다.',
      completionSummary: 'Dynamic Planner companion agent turn을 완료했습니다.',
    });

    snapshot.dynamicAgent?.allowedTools.push('snapshot-mutated-tool');
    returnedDynamicAgent?.allowedTools.push('returned-mutated-tool');

    expect(profile.dynamicAgent()?.allowedTools).toEqual(['file.read']);
    expect(plan.preparedTurn().snapshot().chatInput.system).toContain('allowedTools: file.read');
    expect(plan.preparedTurn().snapshot().chatInput.system).not.toContain('source-mutated-tool');
  });

  it('makes missing selected context explicit', () => {
    const contextPresence = CompanionAgentContextPresence.from([]);
    expect(contextPresence.hasSelectedContext()).toBe(false);
    expect(contextPresence.snapshot()).toEqual({
      contextCount: 0,
      hasSelectedContext: false,
    });
    expect(contextPresence.message()).toBe('전달된 추가 컨텍스트가 없습니다.');

    const turn = CompanionAgentTurnPreparationPlan.from({
      companion: {
        runId: 'sub-final',
        label: 'Finalizer',
        purpose: '정리',
        instruction: '최종 답변을 작성해줘.',
      },
      context: [],
    }).prepare();

    expect(turn.chatInput.system).toContain('최종 답변');
    expect(turn.chatInput.messages[0].content).toContain('전달된 추가 컨텍스트가 없습니다.');
  });

  it('represents selected context presence as a reusable value object', () => {
    const contextPresence = CompanionAgentContextPresence.from([
      {
        kind: 'workspace_file',
        label: 'App.tsx',
        path: 'src/App.tsx',
        excerpt: 'component file',
      },
    ]);

    expect(contextPresence.hasSelectedContext()).toBe(true);
    expect(contextPresence.snapshot()).toEqual({
      contextCount: 1,
      hasSelectedContext: true,
    });
    expect(contextPresence.message()).toContain('[workspace_file] App.tsx');
    expect(contextPresence.message()).toContain('path: src/App.tsx');
  });

  it('formats selected context blocks as isolated message material', () => {
    const context = {
      kind: 'workspace_file',
      label: 'App.tsx',
      path: 'src/App.tsx',
      excerpt: 'component file',
      content: 'export const App = () => null;',
    };
    const block = CompanionAgentContextBlock.from(context);

    context.label = 'Mutated.tsx';

    expect(block.text()).toContain('[workspace_file] App.tsx');
    expect(block.text()).toContain('path: src/App.tsx');
    expect(block.text()).toContain('excerpt: component file');
    expect(block.text()).toContain('content:\nexport const App = () => null;');
    expect(block.text()).not.toContain('Mutated.tsx');
  });

  it('describes dynamic agent capability boundaries', () => {
    const turn = CompanionAgentTurnPreparationPlan.from({
      companion: {
        runId: 'sub-dynamic',
        label: 'Dynamic Planner',
        purpose: '계획',
        instruction: '구현 계획을 제안해줘.',
        expectedOutput: 'implementation_plan',
        dynamicAgent: {
          id: 'dynamic-planner',
          role: 'planner',
          purpose: '작업 계획 생성',
          instructions: '계획만 작성',
          outputContract: 'implementation_plan',
          allowedContextKinds: ['workspace_file'],
          allowedTools: ['file.read'],
          deniedCapabilities: ['workspace_write'],
          ttl: 'run',
        },
      },
      context: [],
    }).prepare();

    expect(turn.chatInput.system).toContain('[Dynamic Agent]');
    expect(turn.chatInput.system).toContain('allowedTools: file.read');
    expect(turn.chatInput.system).toContain('deniedCapabilities: workspace_write');
  });

  it('formats dynamic agent instruction as isolated message material', () => {
    const dynamicAgent = {
      id: 'dynamic-planner',
      role: 'planner',
      purpose: '작업 계획 생성',
      instructions: '계획만 작성',
      outputContract: 'implementation_plan' as const,
      allowedContextKinds: ['workspace_file'],
      allowedTools: ['file.read'],
      deniedCapabilities: ['workspace_write'],
      ttl: 'run' as const,
    };
    const instruction = CompanionDynamicAgentInstruction.from(dynamicAgent);
    const emptyInstruction = CompanionDynamicAgentInstruction.from(undefined);

    dynamicAgent.allowedTools.push('mutated');

    expect(instruction.text()).toContain('[Dynamic Agent]');
    expect(instruction.text()).toContain('role: planner');
    expect(instruction.text()).toContain('allowedTools: file.read');
    expect(instruction.text()).toContain('deniedCapabilities: workspace_write');
    expect(instruction.text()).not.toContain('mutated');
    expect(emptyInstruction.text()).toBeUndefined();
  });

  it('keeps prepared turn chat messages isolated', () => {
    const preparedTurn = CompanionAgentTurnPreparationPlan.from({
      companion: {
        runId: 'sub-final',
        label: 'Finalizer',
        purpose: '정리',
        instruction: '최종 답변을 작성해줘.',
      },
      context: [],
    }).preparedTurn();
    const snapshot = preparedTurn.snapshot();

    (snapshot.chatInput.messages as Array<{ role: 'user' | 'assistant'; content: string }>).push({
      role: 'assistant',
      content: 'mutated',
    });

    expect(preparedTurn.chatInput().messages).toHaveLength(1);
    expect(preparedTurn.snapshot().chatInput.messages).toHaveLength(1);
  });

  it('owns selected context, dynamic agent, and runtime options accepted by the plan', () => {
    const context = [{
      kind: 'workspace_file',
      label: 'App.tsx',
      path: 'src/App.tsx',
    }];
    const dynamicAgent = {
      id: 'dyn-risk',
      role: 'risk_reviewer',
      purpose: '리스크 검토',
      instructions: '검토만 수행',
      outputContract: 'risk_review' as const,
      allowedContextKinds: ['workspace_file'],
      allowedTools: ['read_file'],
      deniedCapabilities: ['workspace_write'],
      ttl: 'run' as const,
    };
    const toolPolicy = {
      workspaceEdit: 'proposalOnly',
      approvedRoots: ['/workspace'],
    };
    const runtimeSandbox = {
      readRoots: ['/workspace'],
    };

    const plan = CompanionAgentTurnPreparationPlan.from({
      companion: {
        runId: 'sub-risk',
        label: 'Risk Reviewer',
        purpose: '검토',
        instruction: '리스크를 검토해줘.',
        expectedOutput: 'risk_review',
        dynamicAgent,
      },
      context,
      toolPolicy,
      runtimeSandbox,
    });

    context[0].label = 'Mutated.tsx';
    dynamicAgent.allowedTools.push('workspace_write');
    dynamicAgent.deniedCapabilities.push('mutated');
    toolPolicy.approvedRoots.push('/mutated');
    runtimeSandbox.readRoots.push('/mutated');

    const turn = plan.preparedTurn();
    const snapshot = turn.snapshot();
    snapshot.chatInput.toolPolicy?.approvedRoots.push('/snapshot-mutated');
    snapshot.chatInput.runtimeSandbox?.readRoots.push('/snapshot-mutated');

    expect(turn.snapshot().chatInput.messages[0].content).toContain('[workspace_file] App.tsx');
    expect(turn.snapshot().chatInput.system).toContain('allowedTools: read_file');
    expect(turn.snapshot().chatInput.system).toContain('deniedCapabilities: workspace_write');
    expect(turn.snapshot().chatInput.toolPolicy?.approvedRoots).toEqual(['/workspace']);
    expect(turn.snapshot().chatInput.runtimeSandbox?.readRoots).toEqual(['/workspace']);
  });
});

type CompanionAgentProfileMutableSnapshot = ReturnType<ReturnType<CompanionAgentTurnPreparationPlan['profile']>['snapshot']> & {
  dynamicAgent?: NonNullable<ReturnType<ReturnType<CompanionAgentTurnPreparationPlan['profile']>['snapshot']>['dynamicAgent']> & {
    allowedTools: string[];
  };
};
