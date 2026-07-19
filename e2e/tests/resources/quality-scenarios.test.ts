import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

interface ChatScenarioDocument {
  readonly version: number;
  readonly defaults: Record<string, unknown>;
  readonly scenarios: readonly ChatScenario[];
}

interface ChatScenario {
  readonly id: string;
  readonly priority: 'P0' | 'P1' | 'P2';
  readonly title: string;
  readonly content: string;
  readonly planRefs: readonly string[];
  readonly assertions: readonly string[];
}

interface RagQueryDocument {
  readonly version: number;
  readonly queries: readonly RagQuery[];
}

interface RagQuery {
  readonly id: string;
  readonly priority: 'P0' | 'P1' | 'P2';
  readonly query: string;
  readonly expectedTerms: readonly string[];
  readonly planRefs: readonly string[];
}

const chatScenarios = readJson<ChatScenarioDocument>(
  'resources/chat-runtime-quality-scenarios.json',
);
const ragQueries = readJson<RagQueryDocument>('resources/rag-quality-queries.json');
const knownChatRuntimeAssertions = new Set([
  'runtime_manifest_snapshot',
  'run_trace_event',
  'context_engineering_manifest',
  'runtime_tools_projected',
  'handoff_signal',
  'approval_required',
  'approval_detail',
  'sandbox_mount',
  'quality_snapshot',
  'agent_workflow_signal',
  'coordination_requested',
  'permission_gate',
  'design_alternative_gallery',
  'clarification_request',
  'coordination_response_available',
]);

describe('E2E quality scenario resources', () => {
  it('[P0] keeps live chat-runtime scenarios backed by real plan documents', () => {
    expect(chatScenarios.version).toBe(1);
    expect(chatScenarios.scenarios.length).toBeGreaterThanOrEqual(5);

    for (const scenario of chatScenarios.scenarios) {
      expect(scenario.id).toMatch(/^[a-z0-9-]+$/);
      expect(scenario.title.length).toBeGreaterThan(8);
      expect(scenario.content).toMatch(/docs\/plan|resources\/plan|\.md/);
      expect(scenario.planRefs.length).toBeGreaterThan(0);
      expect(scenario.assertions.length).toBeGreaterThan(0);
      for (const assertion of scenario.assertions) {
        expect(
          knownChatRuntimeAssertions.has(assertion),
          `${scenario.id} has unknown assertion ${assertion}`,
        ).toBe(true);
      }
      for (const ref of scenario.planRefs) {
        expect(existsSync(resolve(process.cwd(), '..', ref)), `${scenario.id} missing ${ref}`).toBe(
          true,
        );
      }
    }
  });

  it('[P0] keeps RAG probes grounded in expected routing/control-surface terms', () => {
    expect(ragQueries.version).toBe(1);
    expect(ragQueries.queries.length).toBeGreaterThanOrEqual(3);

    for (const query of ragQueries.queries) {
      expect(query.query.length).toBeGreaterThan(12);
      expect(query.expectedTerms.length).toBeGreaterThanOrEqual(3);
      expect(query.planRefs.length).toBeGreaterThan(0);
      for (const ref of query.planRefs) {
        expect(existsSync(resolve(process.cwd(), '..', ref)), `${query.id} missing ${ref}`).toBe(
          true,
        );
      }
    }
  });
});

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8')) as T;
}
