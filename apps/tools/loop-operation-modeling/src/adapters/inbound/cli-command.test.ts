import { describe, expect, it } from 'vitest';

import { parseCliCommand } from './cli-command.js';

describe('parseCliCommand', () => {
  it('parses the three explicit report-only operations', () => {
    expect(parseCliCommand(['capabilities', '--json'])).toEqual({ kind: 'capabilities' });
    expect(
      parseCliCommand([
        'graph',
        'inspect',
        '--portable',
        '--target-revision',
        'git-object:abc',
        'plan.loopop',
        '--changed',
        'planDoc',
      ]),
    ).toEqual({
      kind: 'graph_inspect',
      files: ['plan.loopop'],
      changedDocumentIds: ['planDoc'],
      portable: true,
      targetRevisionRef: 'git-object:abc',
      legacy: false,
    });
    expect(parseCliCommand(['phase', 'evaluate', '--request', 'candidate.json'])).toEqual({
      kind: 'phase_candidate_evaluate',
      requestFile: 'candidate.json',
    });
  });

  it('retains the legacy local graph command without portable claims', () => {
    expect(parseCliCommand(['plan.loopop', '--changed', 'planDoc'])).toEqual({
      kind: 'graph_inspect',
      files: ['plan.loopop'],
      changedDocumentIds: ['planDoc'],
      portable: false,
      targetRevisionRef: undefined,
      legacy: true,
    });
  });

  it.each([
    [['graph', 'inspect', '--portable', 'plan.loopop'], /target-revision/u],
    [['graph', 'inspect', '--target-revision', 'git-object:abc', 'plan.loopop'], /portable/u],
    [['phase', 'evaluate'], /--request/u],
    [['capabilities', '--write'], /unknown option/u],
    [['plan.loopop', '--portable'], /portable output requires/u],
  ] as const)('fails closed for invalid argument combinations: %j', (arguments_, message) => {
    expect(() => parseCliCommand(arguments_)).toThrow(message);
  });
});
