import { describe, expect, it } from 'vitest';
import {
  PromptRunShadowModeSelector,
  type PromptRunShadowPurpose,
  type PromptRunShadowPurposeSnapshot,
} from './prompt-run-shadow-mode-selector.js';

function purpose(value: PromptRunShadowPurpose, confidence = 0.9): PromptRunShadowPurposeSnapshot {
  return Object.freeze({
    purpose: value,
    confidence,
  });
}

describe('PromptRunShadowModeSelector', () => {
  const selector = new PromptRunShadowModeSelector();

  it.each([
    ['communication', 'communication'],
    ['task', 'single_task'],
    ['loop', 'loop'],
    ['workflow_control', 'communication'],
  ] as const)('maps %s conservatively to %s', (input, expected) => {
    expect(selector.select({ purpose: purpose(input) })).toMatchObject({
      mode: expected,
      source: input === 'workflow_control' ? 'communication_fallback' : 'conversation_purpose',
      trustedEvidenceCount: 0,
      trustedRejected: false,
    });
  });

  it('accepts trusted narrowing but rejects widening, malformed evidence, and deep-loop', () => {
    expect(
      selector.select({
        purpose: purpose('loop'),
        trusted: {
          mode: 'single_task',
          source: 'trusted_session_default',
          evidenceRefs: ['policy:bounded-task'],
        },
      }),
    ).toMatchObject({
      mode: 'single_task',
      source: 'trusted_session_default',
      trustedRejected: false,
    });

    for (const mode of ['loop', 'deep_loop'] as const) {
      expect(
        selector.select({
          purpose: purpose('task'),
          trusted: {
            mode,
            source: 'trusted_request',
            evidenceRefs: ['policy:request'],
          },
        }),
      ).toMatchObject({
        mode: 'single_task',
        source: 'conversation_purpose',
        trustedRejected: true,
      });
    }

    expect(
      selector.select({
        purpose: purpose('loop'),
        trusted: {
          mode: 'communication',
          source: 'trusted_request',
          evidenceRefs: ['contains value bearing whitespace'],
        },
      }),
    ).toMatchObject({ mode: 'loop', trustedRejected: true });
  });

  it('falls back to communication for ambiguous purpose evidence', () => {
    expect(selector.select({ purpose: purpose('loop', 0.49) })).toEqual({
      mode: 'communication',
      source: 'communication_fallback',
      trustedEvidenceCount: 0,
      trustedRejected: false,
    });
  });
});
