import { describe, expect, it } from 'vitest';
import {
  handoffPackageIdFromRun,
  isConsensusOutputSource,
  PromptRunSubAgentOutput,
} from './prompt-run-sub-agent-output.js';

describe('PromptRunSubAgentOutput', () => {
  it('reads handoff package id from structured sub-agent output data', () => {
    const output = PromptRunSubAgentOutput.from({
      output: {
        data: {
          handoffPackage: {
            id: 'handoff-1',
          },
        },
      },
    });

    expect(output.handoffPackageId()).toBe('handoff-1');
  });

  it('ignores malformed handoff package output', () => {
    expect(handoffPackageIdFromRun({ output: { data: undefined } })).toBeUndefined();
    expect(handoffPackageIdFromRun({ output: { data: { handoffPackage: { id: 123 } } } })).toBeUndefined();
  });

  it('excludes scaffold-only output from consensus sources', () => {
    expect(isConsensusOutputSource({ output: { data: { scaffoldOnly: true } } })).toBe(false);
    expect(isConsensusOutputSource({ output: { data: { scaffoldOnly: false } } })).toBe(true);
    expect(isConsensusOutputSource({ output: { data: undefined } })).toBe(true);
  });
});
