import { describe, expect, it } from 'vitest';
import {
  PromptRunRuntimeFallbackProjection,
} from '../index.js';

describe('PromptRunRuntimeFallbackProjection', () => {
  it('projects unified runtime fallback as a running guardrail trace', () => {
    expect(PromptRunRuntimeFallbackProjection.driverUnavailableReason()).toBe(
      'unified runtime driver를 생성하지 못해 legacy model client 경로로 전환합니다.',
    );
    expect(PromptRunRuntimeFallbackProjection.guardrailTrace({
      runId: 'sub-1',
      reason: 'unified runtime driver를 생성하지 못해 legacy 경로로 전환합니다.',
      detail: { surface: 'local_cli' },
    })).toEqual({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'guardrail',
      status: 'running',
      summary: 'unified runtime driver를 생성하지 못해 legacy 경로로 전환합니다.',
      detail: { surface: 'local_cli' },
    });
  });
});
