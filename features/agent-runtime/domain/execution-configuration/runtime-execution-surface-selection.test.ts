import { describe, expect, it } from 'vitest';
import {
  RuntimeExecutionSurfaceSelection,
} from './runtime-execution-surface-selection.js';

describe('RuntimeExecutionSurfaceSelection', () => {
  it('keeps explicit preferred surface as the selected runtime surface', () => {
    const selection = RuntimeExecutionSurfaceSelection.from({
      preferredSurface: 'strands_agents_sdk',
      providerId: 'openai-main',
      providerKind: 'openai',
      model: 'gpt-test',
      connectionMethod: 'apiKey',
      configReasoningEffort: 'medium',
      requestedReasoningEffort: 'high',
    }).snapshot();

    expect(selection).toEqual({
      surface: 'strands_agents_sdk',
      framework: 'strands',
      modelProviderId: 'openai-main',
      model: 'gpt-test',
      reasoningEffort: 'high',
      fallbackSurfaces: ['openai_agents_sdk', 'local_cli'],
      reason: 'requested execution surface: strands_agents_sdk',
    });
  });

  it('selects local CLI for local authenticated connection methods', () => {
    expect(RuntimeExecutionSurfaceSelection.from({
      providerId: 'codex-cli',
      providerKind: 'openai',
      model: 'gpt-test',
      connectionMethod: 'cloudSignin',
    }).snapshot()).toMatchObject({
      surface: 'local_cli',
      fallbackSurfaces: [],
      reason: 'selected from openai/cloudSignin',
    });
  });

  it('selects SDK surfaces from dynamic workflow and native capability requirements', () => {
    expect(RuntimeExecutionSurfaceSelection.from({
      providerId: 'openai-main',
      providerKind: 'openai',
      model: 'gpt-test',
      connectionMethod: 'apiKey',
      dynamicWorkflowDecision: 'create_dynamic_agents',
    }).snapshot().surface).toBe('strands_agents_sdk');

    expect(RuntimeExecutionSurfaceSelection.from({
      providerId: 'openai-main',
      providerKind: 'openai',
      model: 'gpt-test',
      connectionMethod: 'localHttp',
      requiresNativeMcp: true,
    }).snapshot().surface).toBe('openai_agents_sdk');
  });

  it('returns defensive fallback surface snapshots', () => {
    const selection = RuntimeExecutionSurfaceSelection.from({
      providerId: 'openai-main',
      providerKind: 'openai',
      model: 'gpt-test',
      connectionMethod: 'apiKey',
      dynamicWorkflowDecision: 'create_dynamic_agents',
    });
    const firstRead = selection.snapshot().fallbackSurfaces;
    (firstRead as string[]).push('mutated');

    expect(selection.snapshot().fallbackSurfaces).toEqual(['openai_agents_sdk', 'local_cli']);
  });
});
