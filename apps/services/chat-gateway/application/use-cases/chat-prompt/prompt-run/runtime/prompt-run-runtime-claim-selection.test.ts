import type {
  TeamModelSettings,
} from '../../../../../domain/prompt-run/index.js';
import type {
  LocalWorkflowDeclaration,
} from '../../../../../domain/prompt-run/index.js';
import type {
  } from '../../../../../domain/prompt-run/index.js';
import { describe,
  expect,
  it,
  vi } from 'vitest';
import type {
  PromptRunRuntimeClaimReadinessSnapshot as DomainPromptRunRuntimeClaimReadinessSnapshot,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunRuntimeClaimSelection,
} from './prompt-run-runtime-claim-selection.js';

type PromptRunRuntimeClaimAgentEntry = TeamModelSettings['entries'][number];
type PromptRunRuntimeClaimReadinessSnapshot =
  DomainPromptRunRuntimeClaimReadinessSnapshot<PromptRunRuntimeClaimAgentEntry, LocalWorkflowDeclaration>;

describe('PromptRunRuntimeClaimSelection', () => {
  it('selects runtime claim readiness for the orchestrator run and binds it', () => {
    const orchestratorRun = {
      id: 'orch-1',
      requestRefId: 'req-1',
      userInstruction: 'Write docs',
      status: 'running' as const,
      contextRefs: [],
      subAgentRunIds: [],
      createdAt: 1,
    };
    const settledRun = {
      ...orchestratorRun,
      boundFlowIds: ['flow-1'],
    };
    const readiness: PromptRunRuntimeClaimReadinessSnapshot = {
      runtimeRoute: { kind: 'runtime-route' } as never,
      runtimeClaim: {
        reason: 'Route matched writer',
        primaryFlowId: 'flow-1',
        flowIds: ['flow-1'],
        workAreaIds: ['docs'],
      },
      primaryFlowId: 'flow-1',
      boundFlowIds: ['flow-1'],
      reasoning: {
        message: 'Writer flow claimed',
        trace: {
          runId: 'orch-1',
          runKind: 'orchestrator',
          type: 'handoff',
          status: 'running',
          summary: 'Writer flow claimed',
        },
      },
    };
    const prepareTrace = vi.fn(() => readiness);
    const createReadiness = vi.fn(() => ({ prepareTrace }));
    const binding = {
      bind: vi.fn(() => ({
        orchestratorRun: settledRun,
        readiness,
      })),
    };
    const routedPrompt = { promptRoute: vi.fn() };
    const routeContext = {};
    const teamSettings = {
      entries: [],
      declarations: [],
      contextEvidence: undefined,
    };

    const result = PromptRunRuntimeClaimSelection.from({
      client: { emit: vi.fn() },
      runs: {} as never,
      createReadiness: createReadiness as never,
      binding,
    }).select({
      orchestratorRun,
      routedPrompt: routedPrompt as never,
      routeContext: routeContext as never,
      teamSettings,
      agentRuntimeProfile: undefined,
      routingContextSummary: { summary: 'route context' },
    });

    expect(createReadiness).toHaveBeenCalledWith({
      routedPrompt,
      routeContext,
      teamSettings,
      agentRuntimeProfile: undefined,
      routingContextSummary: { summary: 'route context' },
    });
    expect(prepareTrace).toHaveBeenCalledWith({
      runId: 'orch-1',
      runKind: 'orchestrator',
    });
    expect(binding.bind).toHaveBeenCalledWith({
      orchestratorRun,
      readiness,
    });
    expect(result).toEqual({
      orchestratorRun: settledRun,
      readiness,
    });
  });
});
