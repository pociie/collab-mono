import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { requireSuccessfulCommand, runCommand } from '../../lib/vitest/command.js';
import { liveDescribeName, liveEnabled } from '../../lib/vitest/live.js';

interface ChatScenarioDocument {
  readonly scenarios: readonly ChatScenario[];
}

interface ChatScenario {
  readonly id: string;
  readonly priority: 'P0' | 'P1' | 'P2';
}

const scenarioPath = 'resources/chat-runtime-quality-scenarios.json';
const artifactSaveDir =
  process.env.COLLAB_E2E_CHAT_RUNTIME_ARTIFACT_DIR ?? '.tmp/e2e/chat-runtime-quality';
const document = readJson<ChatScenarioDocument>(scenarioPath);
const p0ScenarioIds = document.scenarios
  .filter(scenario => scenario.priority === 'P0')
  .map(scenario => scenario.id);
const describeLive = liveEnabled('chat') ? describe : describe.skip;

describeLive(liveDescribeName('chat runtime plan-backed quality scenarios', 'chat'), () => {
  it('[P0] executes the core live runtime scenarios through the MCP harness', async () => {
    expect(p0ScenarioIds.length).toBeGreaterThan(0);

    const result = await runCommand('node', [
      'e2e/scripts/e2e-chat-runtime.mjs',
      '--scenarios',
      `e2e/${scenarioPath}`,
      '--scenario',
      p0ScenarioIds.join(','),
      '--save-dir',
      artifactSaveDir,
      '--keep-going',
      '--retries',
      '2',
    ], {
      cwd: resolve(process.cwd(), '..'),
      timeoutMs: 600_000,
      env: {
        COLLAB_ROUTING_KNOWLEDGE_PROVIDER: process.env.COLLAB_ROUTING_KNOWLEDGE_PROVIDER ?? 'lightrag',
        COLLAB_LIGHTRAG_BASE_URL: process.env.COLLAB_LIGHTRAG_BASE_URL ?? 'http://127.0.0.1:9621',
      },
    });

    requireSuccessfulCommand(result);
    expect(result.stdout).toContain('[ok]');
  }, 650_000);
});

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8')) as T;
}
