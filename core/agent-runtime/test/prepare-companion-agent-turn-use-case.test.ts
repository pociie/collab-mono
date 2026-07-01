import { describe, expect, it } from 'vitest';
import {
  createPrepareCompanionAgentTurnUseCase,
  type CompanionAgentTurnPlanAssembly,
  type CompanionAgentTurnPreparationAssembly,
} from '../application/use-cases/prepare-companion-agent-turn-use-case.js';
import {
  CompanionAgentTurnPreparationPlan,
} from '../domain/runtime-session/index.js';

describe('createPrepareCompanionAgentTurnUseCase', () => {
  it('prepares companion agent chat input through the runtime-session domain', () => {
    const turn = createPrepareCompanionAgentTurnUseCase().conduct({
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
          content: 'export const App = () => null;',
        },
      ],
      model: 'gpt-test',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
    });

    expect(turn.traceSummary).toContain('Risk Reviewer');
    expect(turn.outputSummary).toContain('Risk Reviewer companion agent turn');
    expect(turn.chatInput.system).toContain('리스크 리뷰');
    expect(turn.chatInput.messages[0].content).toContain('App.tsx');
    expect(turn.chatInput.toolPolicy).toMatchObject({ workspaceEdit: 'proposalOnly' });
  });

  it('assembles companion turn plan and preparation output through injected collaborators', () => {
    const received: unknown[] = [];
    const planAssembler: CompanionAgentTurnPlanAssembly = {
      assemble(input) {
        received.push({
          stage: 'plan',
          label: input.companion.label,
        });
        return CompanionAgentTurnPreparationPlan.from({
          ...input,
          companion: {
            ...input.companion,
            label: 'Injected Reviewer',
          },
        });
      },
    };
    const preparationAssembler: CompanionAgentTurnPreparationAssembly = {
      assemble(input) {
        received.push({
          stage: 'preparation',
          traceSummary: input.preparedTurn.traceSummary(),
        });
        return {
          chatInput: input.preparedTurn.chatInput(),
          traceSummary: 'injected trace summary',
          outputSummary: 'injected output summary',
        };
      },
    };
    const turn = createPrepareCompanionAgentTurnUseCase({
      planAssembler,
      preparationAssembler,
    }).conduct({
      companion: {
        runId: 'sub-review',
        label: 'Original Reviewer',
        purpose: '검토',
        instruction: '변경사항을 검토해줘.',
      },
      context: [],
    });

    expect(turn).toMatchObject({
      traceSummary: 'injected trace summary',
      outputSummary: 'injected output summary',
    });
    expect(turn.chatInput.system).toContain('Collab dynamic workflow');
    expect(received).toEqual([
      {
        stage: 'plan',
        label: 'Original Reviewer',
      },
      {
        stage: 'preparation',
        traceSummary: 'Injected Reviewer companion agent turn을 시작합니다.',
      },
    ]);
  });
});
