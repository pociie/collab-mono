import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Connect } from 'vite';
import { DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION } from '@collab/app-tool-runtime';
import { DesignEditorToolSessionRegistry } from './designEditorToolSessionRegistry';
import { createDesignPromptBridgeMiddleware } from './designPromptBridge';

const closeTasks: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(closeTasks.splice(0).map(close => close()));
});

describe('authenticated structured Design Editor prompt bridge', () => {
  it('uses the Codex model pinned in the tool session instead of a process default', async () => {
    const now = Date.now();
    const registry = new DesignEditorToolSessionRegistry('/workspace');
    const session = registry.register({
      userId: 'user-1',
      origin: 'http://127.0.0.1:5173',
      toolId: 'design-editor',
      tenant: { teamId: 'team-a', projectId: 'project-a' },
      scope: { appId: 'agent-runtime-observer', runId: 'run-a' },
      settingsRevision: 'settings-1',
      textExecution: {
        schemaVersion: DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
        expectedPolicyRevision: 'settings-1',
        connectionRef: 'connection-codex-cli',
        providerId: 'codex',
        modelId: 'gpt-account-supported',
        reasoningEffort: 'high',
        updatedAt: new Date(now).toISOString(),
      },
      expiresAt: new Date(now + 60_000).toISOString(),
      sessionExpiresAt: new Date(now + 60 * 60_000).toISOString(),
    });
    const runStructured = vi.fn(async input => ({
      modelId: input.model ?? 'missing-model',
      payload: {
        directions: [direction('clarity', 'core', 2), direction('contrast', 'divergent', 2)],
      },
    }));
    const middleware = createDesignPromptBridgeMiddleware({
      repoRoot: '/workspace',
      sessionRegistry: registry,
      runStructured,
    }) as Connect.NextHandleFunction;
    const server = createServer((req, res) => middleware(req, res, () => undefined));
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    closeTasks.push(async () => {
      await registry.dispose();
      await new Promise<void>((resolve, reject) => {
        server.close(error => (error ? reject(error) : resolve()));
      });
    });

    const address = server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${address.port}/api/design-prompt`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `collab_design_editor_session_${session.binding}=${session.sessionId}`,
        'x-collab-design-editor-session-binding': session.binding,
      },
      body: JSON.stringify({
        profile: 'direction-plan',
        brief: { request: 'make it clearer' },
        targetCount: 4,
      }),
    });
    expect(response.status).toBe(200);
    expect(runStructured).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'gpt-account-supported',
        workspaceRoot: '/workspace',
      }),
    );
  });
});

function direction(id: string, family: 'core' | 'divergent', candidateAllocation: number) {
  return {
    id,
    family,
    axes: ['information-hierarchy-density'],
    userGoalHypothesis: `${id} user goal`,
    hypothesis: `${id} hypothesis`,
    promptIntent: `${id} intent`,
    visualGrammarCandidates: [`${id} grammar`],
    preservationContract: ['runtime data'],
    risks: ['density'],
    feasibility: 'executable',
    candidateAllocation,
    whyThisDiffers: `${id} differs`,
  };
}
