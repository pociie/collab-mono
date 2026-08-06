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
    ['workflow_control', 'session_control'],
  ] as const)('maps %s conservatively to %s', (input, expected) => {
    expect(selector.select({ purpose: purpose(input) })).toMatchObject({
      mode: expected,
      source: 'conversation_purpose',
      trustedEvidenceCount: 0,
      trustedRejected: false,
    });
  });

  it('accepts purpose-compatible trusted modes and rejects widening or malformed evidence', () => {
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

    expect(
      selector.select({
        purpose: purpose('task'),
        trusted: {
          mode: 'investigation',
          source: 'trusted_request',
          evidenceRefs: ['policy:read-only'],
        },
      }),
    ).toMatchObject({
      mode: 'investigation',
      source: 'trusted_request',
      trustedRejected: false,
    });

    expect(
      selector.select({
        purpose: purpose('loop'),
        trusted: {
          mode: 'orchestration',
          source: 'trusted_request',
          evidenceRefs: ['policy:bounded-orchestration'],
        },
      }),
    ).toMatchObject({
      mode: 'orchestration',
      source: 'trusted_request',
      trustedRejected: false,
    });

    for (const mode of ['loop', 'orchestration'] as const) {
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
