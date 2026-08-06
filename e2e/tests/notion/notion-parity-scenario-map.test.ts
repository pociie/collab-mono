import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  NOTION_PARITY_SCENARIOS,
  type NotionParityScenarioId,
} from '../../lib/notion/notion-parity-scenarios.js';

const requiredScenarios: readonly NotionParityScenarioId[] = [
  'bootstrap',
  'invitation',
  'restart',
  'authorization',
  'conflict',
  'redaction',
];

describe('Phase 8 executable Notion parity scenario map', () => {
  it('[P0] maps every required scenario and every Phase 8 work item to executable evidence', () => {
    expect(NOTION_PARITY_SCENARIOS.map(scenario => scenario.id)).toEqual(requiredScenarios);
    expect(
      [...new Set(NOTION_PARITY_SCENARIOS.flatMap(scenario => scenario.phase8WorkItems))].sort(),
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);

    for (const scenario of NOTION_PARITY_SCENARIOS) {
      expect(scenario.evidence.length, scenario.id).toBeGreaterThan(0);
      for (const reference of scenario.evidence) {
        const source = readFileSync(resolve(process.cwd(), '..', reference.file), 'utf8');
        for (const expected of reference.contains) {
          expect(source, `${scenario.id}: ${reference.file}`).toContain(expected);
        }
      }
    }
  });

  it('[P0] keeps mutation confined to bootstrap, invitation, and restart live stages', () => {
    const mutating = NOTION_PARITY_SCENARIOS.filter(
      scenario => scenario.liveStage === 'mutating',
    ).map(scenario => scenario.id);
    const readOnly = NOTION_PARITY_SCENARIOS.filter(
      scenario => scenario.liveStage === 'read-only',
    ).map(scenario => scenario.id);

    expect(mutating).toEqual(['bootstrap', 'invitation', 'restart']);
    expect(readOnly).toEqual(['authorization', 'conflict', 'redaction']);
  });
});
