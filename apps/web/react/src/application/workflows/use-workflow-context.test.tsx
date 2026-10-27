// @vitest-environment jsdom

import { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const planningRuntime = vi.hoisted(() => ({
  request: vi.fn(),
  signal: undefined as AbortSignal | undefined,
}));

vi.mock('@/application/queries/use-agent-settings', () => ({
  useTeamAgentSettings: () => ({
    data: { modelProviders: [], entries: [], defaultModel: 'test-model' },
    error: null,
    isError: false,
  }),
  usePersonalAgentSettings: () => ({
    data: {
      modelAuth: [{ providerId: 'test', authenticated: true }],
      overrides: [],
    },
    error: null,
    isError: false,
  }),
}));

vi.mock('./mission-workflow-planning-client', () => ({
  requestMissionWorkflowPlan: planningRuntime.request,
}));

import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkflowStore } from '@/stores/useWorkflowStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { useWorkflowContext } from './use-workflow-context';

function Harness() {
  useWorkflowContext();
  return null;
}

describe('useWorkflowContext request lifecycle', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    planningRuntime.signal = undefined;
    planningRuntime.request.mockReset();
    planningRuntime.request.mockImplementation(
      (_request: unknown, _namespace: string, signal: AbortSignal) => {
        planningRuntime.signal = signal;
        return new Promise(() => undefined);
      },
    );
    useWorkflowStore.getState().reset();
    useProjectWorkspaceStore.setState({
      revision: 'workspace-revision-1',
      activeTeamId: 'team-1',
      currentUserId: 'user-1',
      missionsById: {
        'mission-1': {
          id: 'mission-1',
          title: 'Render the mission workflow',
          teamId: 'team-1',
          projectId: 'project-1',
          status: 'active',
          source: 'manual',
          goals: [
            {
              id: 'goal-1',
              missionId: 'mission-1',
              title: 'Analyze the workflow topology',
              order: 0,
              status: 'planned',
              progress: 0,
              suggestedAgentKinds: ['plan'],
            },
          ],
        },
      },
    });
    useWorkspaceMissionUiStore.setState({ selectedMissionId: 'mission-1' });
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      useWorkspaceMissionUiStore.setState({ selectedMissionId: undefined });
      root.unmount();
    });
    useWorkflowStore.getState().reset();
    container.remove();
  });

  it('keeps the planning request alive when status changes to generating', async () => {
    await act(async () => {
      root.render(
        <StrictMode>
          <Harness />
        </StrictMode>,
      );
    });

    expect(planningRuntime.request).toHaveBeenCalledTimes(1);
    expect(useWorkflowStore.getState().generationStatus).toBe('generating');
    expect(planningRuntime.signal?.aborted).toBe(false);
  });
});
