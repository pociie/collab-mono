import { describe, expect, it } from 'vitest';
import {
  PromptRunRuntimeDriverSelection,
} from './prompt-run-runtime-driver-selection.js';

describe('PromptRunRuntimeDriverSelection', () => {
  it('describes unavailable driver resolutions with the provided error', () => {
    const resolution = { driver: null, selection: null, error: 'no driver' };

    expect(PromptRunRuntimeDriverSelection.from(resolution).step()).toEqual({
      kind: 'unavailable',
      reason: 'no driver',
      detail: resolution,
    });
    expect(PromptRunRuntimeDriverSelection.from(resolution).selectedDriver()).toBeUndefined();
    expect(PromptRunRuntimeDriverSelection.from(resolution).unavailableReason()).toEqual({
      reason: 'no driver',
      detail: resolution,
    });
  });

  it('describes unavailable driver resolutions with a fallback reason', () => {
    expect(PromptRunRuntimeDriverSelection.from({}).step()).toEqual({
      kind: 'unavailable',
      reason: 'unified runtime driver를 생성하지 못해 legacy model client 경로로 전환합니다.',
      detail: {},
    });
  });

  it('describes selected driver resolutions', () => {
    const driver = { surface: 'local_cli' };
    const selection = { model: 'gpt-test' };

    expect(PromptRunRuntimeDriverSelection.from({ driver, selection }).step()).toEqual({
      kind: 'selected',
      driver,
      selection,
    });
    expect(PromptRunRuntimeDriverSelection.from({ driver, selection }).selectedDriver()).toEqual({
      kind: 'selected',
      driver,
      selection,
    });
    expect(PromptRunRuntimeDriverSelection.from({ driver, selection }).unavailableReason()).toBeUndefined();
  });
});
