import type { TeamModelSettings } from '../../../../../domain/prompt-run/index.js';
import type { LocalWorkflowDeclaration } from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type { PromptRunRuntimeClaimReadinessSnapshot as DomainPromptRunRuntimeClaimReadinessSnapshot } from '../../../../../domain/prompt-run/index.js';
import { PromptRunRuntimeAgentClaimSelection } from '../../../../../domain/prompt-run/index.js';
import { PromptRunRuntimeClaimSelection } from './prompt-run-runtime-claim-selection.js';

type PromptRunRuntimeClaimAgentEntry = TeamModelSettings['entries'][number];
type PromptRunRuntimeClaimReadinessSnapshot = DomainPromptRunRuntimeClaimReadinessSnapshot<
  PromptRunRuntimeClaimAgentEntry,
  LocalWorkflowDeclaration
>;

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
    const runtimeClaim = PromptRunRuntimeAgentClaimSelection.from({
      route: 'workspace_edit_plan',
      entries: [{ agent: { id: 'writer', name: 'Writer', scope: ['front'] } }],
      declarations: [
        {
          id: 'flow-1',
          fromAgentId: 'writer',
          toAgentId: 'reviewer',
          spec: { autoRoute: true },
        },
      ],
      profile: { assignedWorkAreaIds: ['front'] },
    }).select();
    const readiness: PromptRunRuntimeClaimReadinessSnapshot = {
      runtimeRoute: { kind: 'runtime-route' } as never,
      runtimeClaim,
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
    const callOrder: string[] = [];
    const legacyAutoRouteObserver = {
      observe: vi.fn(() => {
        callOrder.push('observe');
      }),
    };
    binding.bind.mockImplementation(() => {
      callOrder.push('bind');
      return { orchestratorRun: settledRun, readiness };
    });

    const result = PromptRunRuntimeClaimSelection.from({
      client: { emit: vi.fn() },
      runs: {} as never,
      createReadiness: createReadiness as never,
      binding,
      legacyAutoRouteObserver,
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
    expect(legacyAutoRouteObserver.observe).toHaveBeenCalledWith({
      requestRefId: 'req-1',
      autoRouteSelected: true,
    });
    expect(callOrder).toEqual(['observe', 'bind']);
    expect(result).toEqual({
      orchestratorRun: settledRun,
      readiness,
    });
  });

  it('contains observation failures and preserves the effective dynamic claim', () => {
    const orchestratorRun = {
      id: 'orch-2',
      requestRefId: 'req-2',
      userInstruction: 'Explain status',
      status: 'running' as const,
      contextRefs: [],
      subAgentRunIds: [],
      createdAt: 1,
    };
    const readiness = {
      runtimeRoute: { kind: 'runtime-route' },
      runtimeClaim: {
        reason: 'Dynamic claim',
        primaryFlowId: 'orchestrator-dynamic',
        flowIds: ['orchestrator-dynamic'],
        workAreaIds: [],
        legacyAutoRouteSelected: false,
      },
      primaryFlowId: 'orchestrator-dynamic',
      boundFlowIds: ['orchestrator-dynamic'],
      reasoning: {
        message: 'Dynamic claim',
        trace: {
          runId: 'orch-2',
          runKind: 'orchestrator' as const,
          type: 'handoff' as const,
          status: 'running' as const,
          summary: 'Dynamic claim',
        },
      },
    };
    const binding = {
      bind: vi.fn(input => ({ orchestratorRun: input.orchestratorRun, readiness })),
    };
    const observer = {
      observe: vi.fn(() => {
        throw new Error('private recorder unavailable');
      }),
    };

    expect(() =>
      PromptRunRuntimeClaimSelection.from({
        client: { emit: vi.fn() },
        runs: {} as never,
        createReadiness: () => ({ prepareTrace: () => readiness as never }),
        binding,
        legacyAutoRouteObserver: observer,
      }).select({
        orchestratorRun,
        routedPrompt: {} as never,
        routeContext: {} as never,
        teamSettings: { entries: [], declarations: [] },
        routingContextSummary: {},
      }),
    ).not.toThrow();
    expect(observer.observe).toHaveBeenCalledWith({
      requestRefId: 'req-2',
      autoRouteSelected: false,
    });
    expect(binding.bind).toHaveBeenCalledOnce();
  });

  it('observes a selected declaration whose ID collides with the dynamic sentinel', () => {
    const orchestratorRun = {
      id: 'orch-collision',
      requestRefId: 'req-collision',
      userInstruction: 'Route this task',
      status: 'running' as const,
      contextRefs: [],
      subAgentRunIds: [],
      createdAt: 1,
    };
    const runtimeClaim = PromptRunRuntimeAgentClaimSelection.from({
      route: 'workspace_edit_plan',
      entries: [{ agent: { id: 'writer', name: 'Writer', scope: ['front'] } }],
      declarations: [
        {
          id: 'orchestrator-dynamic',
          fromAgentId: 'writer',
          toAgentId: 'reviewer',
          spec: { autoRoute: true },
        },
      ],
      profile: { assignedWorkAreaIds: ['front'] },
    }).select();
    const readiness = {
      runtimeRoute: { kind: 'runtime-route' },
      runtimeClaim,
      primaryFlowId: 'orchestrator-dynamic',
      boundFlowIds: ['orchestrator-dynamic'],
      reasoning: {
        message: 'Collision claim',
        trace: {
          runId: 'orch-collision',
          runKind: 'orchestrator' as const,
          type: 'handoff' as const,
          status: 'running' as const,
          summary: 'Collision claim',
        },
      },
    };
    const observer = { observe: vi.fn() };
    const binding = {
      bind: vi.fn(input => ({ orchestratorRun: input.orchestratorRun, readiness })),
    };

    PromptRunRuntimeClaimSelection.from({
      client: { emit: vi.fn() },
      runs: {} as never,
      createReadiness: () => ({ prepareTrace: () => readiness as never }),
      binding,
      legacyAutoRouteObserver: observer,
    }).select({
      orchestratorRun,
      routedPrompt: {} as never,
      routeContext: {} as never,
      teamSettings: { entries: [], declarations: [] },
      routingContextSummary: {},
    });

    expect(runtimeClaim.flowIds).toEqual(['orchestrator-dynamic']);
    expect(runtimeClaim.legacyAutoRouteSelected).toBe(true);
    expect(observer.observe).toHaveBeenCalledWith({
      requestRefId: 'req-collision',
      autoRouteSelected: true,
    });
    expect(binding.bind).toHaveBeenCalledOnce();
  });
});
