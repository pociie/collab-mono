import { describe, expect, it } from 'vitest';
import {
  RuntimeArtifactOverlay,
} from '../index.js';

type Entry = {
  readonly agent: {
    readonly id: string;
    readonly instructions?: string;
    readonly scope: readonly string[];
    readonly skills?: readonly string[];
    readonly mcps?: readonly string[];
    readonly assistantHooks?: readonly string[];
  };
};

describe('RuntimeArtifactOverlay', () => {
  it('places compiled artifact entries before matching team settings entries', () => {
    const team = {
      entries: [
        entry('writer', { instructions: 'team', scope: ['docs'] }),
        entry('reviewer', { scope: ['quality'] }),
      ],
    };
    const overlay = RuntimeArtifactOverlay.from({
      entries: [
        entry('writer', { instructions: 'artifact', scope: ['docs'] }),
      ],
    });

    expect(overlay.applyTo(team).entries.map(item => item.agent.instructions ?? item.agent.id)).toEqual([
      'artifact',
      'reviewer',
    ]);
  });

  it('reports changed agent fields when compiled artifacts override team settings', () => {
    const team = {
      entries: [
        entry('writer', {
          instructions: 'team',
          scope: ['docs'],
          skills: ['markdown'],
          mcps: ['filesystem'],
          assistantHooks: ['review'],
        }),
      ],
    };
    const overlay = RuntimeArtifactOverlay.from({
      entries: [
        entry('writer', {
          instructions: 'artifact',
          scope: ['docs', 'ui'],
          skills: ['markdown', 'react'],
          mcps: ['filesystem', 'github'],
          assistantHooks: ['review', 'guardrail'],
        }),
      ],
    });

    expect(overlay.diagnosticsAgainst(team)).toEqual([{
      agentId: 'writer',
      fields: ['instructions', 'scope', 'skills', 'mcps', 'assistantHooks'],
      source: 'compiled-artifact-overrides-team-settings',
    }]);
  });
});

function entry(
  id: string,
  agent: Omit<Entry['agent'], 'id'>,
): Entry {
  return {
    agent: {
      id,
      ...agent,
    },
  };
}
