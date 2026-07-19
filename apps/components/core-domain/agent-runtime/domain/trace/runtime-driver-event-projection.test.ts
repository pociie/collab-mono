import { describe, expect, it } from 'vitest';
import type { HandoffPackageSnapshot } from '../handoff/index.js';
import {
  RuntimeDriverContinuationEvents,
  RuntimeDriverEventRecord,
  RuntimeDriverEventProjection,
  RuntimeDriverHandoffEvents,
  RuntimeDriverInitialEvents,
  RuntimeDriverSessionEventCollection,
  RuntimeDriverSessionOutput,
  RuntimeDriverStreamCompletion,
  RuntimeDriverToolCallProfile,
  RuntimeDriverTraceEventProfile,
} from './runtime-driver-event-projection.js';

describe('RuntimeDriverEventProjection', () => {
  it('keeps provider-neutral runtime driver event records isolated', () => {
    const source = {
      type: 'runtime_tools_projected',
      projection: {
        skills: ['typescript'],
      },
    };
    const record = RuntimeDriverEventRecord.from(source);
    source.projection.skills.push('source-mutated');
    const event = record.event();
    event.projection.skills.push('read-mutated');

    expect(event).toEqual({
      type: 'runtime_tools_projected',
      projection: {
        skills: ['typescript', 'read-mutated'],
      },
    });
    expect(record.event()).toEqual({
      type: 'runtime_tools_projected',
      projection: {
        skills: ['typescript'],
      },
    });
  });

  it('keeps initial runtime driver event collections isolated', () => {
    const source = [
      {
        type: 'runtime_tools_projected' as const,
        projection: {
          skills: ['typescript'],
        },
      },
    ];
    const initialEvents = RuntimeDriverInitialEvents.from(source);
    source[0].projection.skills.push('source-mutated');
    const firstRead = initialEvents.events();
    if (firstRead[0]?.type === 'runtime_tools_projected') {
      firstRead[0].projection.skills.push('read-mutated');
    }

    expect(initialEvents.events()).toEqual([
      {
        type: 'runtime_tools_projected',
        projection: {
          skills: ['typescript'],
        },
      },
    ]);
  });

  it('projects continuation state as provider-neutral runtime driver events', () => {
    const continuationState = {
      id: 'state-1',
      refs: ['ctx-1'],
    };
    const events = RuntimeDriverContinuationEvents.from({ continuationState }).events();
    continuationState.refs.push('source-mutated');

    const loaded = events[0];
    if (loaded?.type === 'continuation_loaded') {
      (loaded.state as { refs: string[] }).refs.push('read-mutated');
    }

    expect(events).toEqual([
      {
        type: 'continuation_loaded',
        state: {
          id: 'state-1',
          refs: ['ctx-1', 'read-mutated'],
        },
      },
    ]);
    expect(RuntimeDriverContinuationEvents.from({ continuationState }).events()).toEqual([
      {
        type: 'continuation_loaded',
        state: {
          id: 'state-1',
          refs: ['ctx-1', 'source-mutated'],
        },
      },
    ]);
    expect(RuntimeDriverContinuationEvents.from({}).events()).toEqual([]);
  });

  it('projects handoff reload state as provider-neutral runtime driver events', () => {
    const handoffPackage: HandoffPackageSnapshot = {
      id: 'handoff-1',
      workflowDeclarationId: 'flow-1',
      continuationStateId: 'state-1',
      fromAgentId: 'orchestrator',
      toAgentId: 'reviewer',
      status: 'ready' as const,
      task: {
        requestRefId: 'req-1',
        route: 'workspace_edit_plan' as const,
        instruction: 'Review workspace edit',
        outputKind: 'text',
      },
      initialContextRefs: [
        {
          id: 'ctx-file',
          kind: 'workspace_file',
          label: 'README.md',
          required: true,
          source: 'user_mention',
        },
      ],
      artifactRefs: [],
      context: {
        initial: [],
        private: [],
        reusable: [],
        synthesisOnly: [],
        neverPropagate: [],
      },
      summary: {
        status: 'ready',
        files: [],
        decisions: [],
        blockers: [],
        next: [],
      },
      selectedCapabilities: {
        skills: [],
        mcps: [],
        assistantHooks: [],
        runtimePolicyHooks: [],
        tools: [],
      },
      reloadPlan: {
        requestIds: ['reload-1'],
        includeRefIds: ['ctx-file'],
        excludeRefIds: [],
        requiredContextKinds: ['workspace_file'],
        requiresOperatorReview: false,
      },
      budget: {
        compactAtRatio: 0.8,
      },
      neverPropagate: [],
    };

    const events = RuntimeDriverHandoffEvents.from({ handoffPackage }).events();
    (handoffPackage.reloadPlan!.requestIds as string[]).push('source-mutated');
    const loaded = events[1];
    if (loaded?.type === 'handoff_reload_loaded') {
      (loaded.plan as { requestIds: string[] }).requestIds.push('read-mutated');
    }

    expect(events).toEqual([
      expect.objectContaining({
        type: 'handoff_package_created',
        package: expect.objectContaining({ id: 'handoff-1' }),
      }),
      {
        type: 'handoff_reload_loaded',
        packageId: 'handoff-1',
        plan: {
          requestIds: ['reload-1', 'read-mutated'],
          includeRefIds: ['ctx-file'],
          excludeRefIds: [],
          requiredContextKinds: ['workspace_file'],
          requiresOperatorReview: false,
        },
      },
    ]);
    expect(RuntimeDriverHandoffEvents.from({ handoffPackage }).events()[1]).toMatchObject({
      type: 'handoff_reload_loaded',
      plan: {
        requestIds: ['reload-1', 'source-mutated'],
      },
    });
  });

  it('projects deferred handoff reload events only when reload requests exist', () => {
    expect(
      RuntimeDriverHandoffEvents.from({
        handoffReloadPlan: {
          requestIds: ['reload-1'],
          includeRefIds: [],
          excludeRefIds: [],
          requiredContextKinds: [],
          requiresOperatorReview: false,
        },
      }).events(),
    ).toEqual([
      {
        type: 'handoff_reload_deferred',
        plan: {
          requestIds: ['reload-1'],
          includeRefIds: [],
          excludeRefIds: [],
          requiredContextKinds: [],
          requiresOperatorReview: false,
        },
        reason: 'handoff package was not materialized for this runtime route',
      },
    ]);

    expect(
      RuntimeDriverHandoffEvents.from({
        handoffReloadPlan: {
          requestIds: [],
          includeRefIds: [],
          excludeRefIds: [],
          requiredContextKinds: [],
          requiresOperatorReview: false,
        },
      }).events(),
    ).toEqual([]);
  });

  it('describes tool call profile for runtime trace source events', () => {
    expect(
      RuntimeDriverToolCallProfile.from({
        type: 'terminal',
        command: 'npm test',
        status: 'blocked',
      }).snapshot(),
    ).toEqual({
      toolName: 'terminal',
      status: 'failed',
      sourceType: 'terminal',
    });
    expect(
      RuntimeDriverToolCallProfile.from({
        type: 'web',
        action: 'rendered',
        url: 'https://example.test',
        status: 'cached',
      }).snapshot(),
    ).toEqual({
      toolName: 'web_fetch',
      status: 'success',
      sourceType: 'web',
    });
    expect(
      RuntimeDriverToolCallProfile.from({
        type: 'file',
        action: 'explored',
        count: 2,
      }).snapshot(),
    ).toEqual({
      toolName: 'file_read',
      status: 'success',
      sourceType: 'file',
    });
  });

  it('projects WorkflowAI trace facts into normalized runtime driver events', () => {
    const terminalProfile = RuntimeDriverTraceEventProfile.from({
      type: 'terminal',
      command: 'npm test',
      status: 'blocked',
    });

    expect(terminalProfile.isToolCall()).toBe(true);
    expect(terminalProfile.toolName()).toBe('terminal');
    expect(terminalProfile.status()).toBe('failed');
    expect(terminalProfile.snapshot()).toEqual({
      type: 'tool_call',
      toolName: 'terminal',
      status: 'failed',
      sourceType: 'terminal',
    });

    expect(
      RuntimeDriverEventProjection.fromTraceEvent({
        type: 'terminal',
        command: 'npm test',
        status: 'blocked',
      }),
    ).toEqual({
      type: 'tool_call',
      toolName: 'terminal',
      status: 'failed',
      detail: {
        type: 'terminal',
        command: 'npm test',
        status: 'blocked',
      },
    });

    expect(
      RuntimeDriverEventProjection.fromTraceEvent({
        type: 'web',
        action: 'fetched',
        url: 'https://example.test',
        status: 'failed',
      }),
    ).toMatchObject({
      type: 'tool_call',
      toolName: 'web_fetch',
      status: 'failed',
    });

    expect(
      RuntimeDriverEventProjection.fromTraceEvent({
        type: 'file',
        action: 'edited',
        count: 1,
        paths: ['src/app.ts'],
      }),
    ).toMatchObject({
      type: 'tool_call',
      toolName: 'file_edit',
      status: 'success',
    });
  });

  it('keeps model trace classification as a reusable value object', () => {
    const profile = RuntimeDriverTraceEventProfile.from({
      type: 'step',
      label: 'Inspect files',
      content: 'Read project structure.',
    });

    expect(profile.isToolCall()).toBe(false);
    expect(profile.toolName()).toBeUndefined();
    expect(profile.label()).toBe('Inspect files');
    expect(profile.snapshot()).toEqual({
      type: 'model_trace',
      label: 'Inspect files',
      sourceType: 'step',
    });
    expect(
      RuntimeDriverEventProjection.fromTraceEvent({
        type: 'step',
        label: 'Inspect files',
        content: 'Read project structure.',
      }),
    ).toMatchObject({
      type: 'model_trace',
      label: 'Inspect files',
    });
  });

  it('keeps projected trace details isolated from source events', () => {
    const source = {
      type: 'file' as const,
      action: 'edited' as const,
      count: 1,
      paths: ['src/app.ts'],
    };

    const projected = RuntimeDriverEventProjection.fromTraceEvent(source);
    source.paths.push('src/source-mutated.ts');

    const detail = projected.detail as typeof source;
    detail.paths?.push('src/detail-mutated.ts');

    expect(source.paths).toEqual(['src/app.ts', 'src/source-mutated.ts']);
    expect((projected.detail as typeof source).paths).toEqual([
      'src/app.ts',
      'src/detail-mutated.ts',
    ]);
  });

  it('projects WorkflowAI stream facts with model selection and completed output', () => {
    expect(
      RuntimeDriverEventProjection.fromStreamEvent({
        event: { type: 'started' },
        providerId: 'openai',
        model: 'gpt-test',
      }),
    ).toEqual({
      type: 'model_started',
      providerId: 'openai',
      model: 'gpt-test',
    });

    expect(
      RuntimeDriverEventProjection.fromStreamEvent({
        event: { type: 'completed', text: 'done' },
        providerId: 'openai',
        model: 'gpt-test',
        output: { kind: 'text', content: 'done' },
      }),
    ).toEqual({
      type: 'output_created',
      output: { kind: 'text', content: 'done' },
    });

    expect(
      RuntimeDriverEventProjection.fromStreamEvent({
        event: { type: 'completed', text: '' },
        providerId: 'openai',
        model: 'gpt-test',
        output: '',
      }),
    ).toEqual({
      type: 'output_created',
      output: '',
    });

    expect(
      RuntimeDriverEventProjection.fromStreamEvent({
        event: { type: 'completed', text: 'false' },
        providerId: 'openai',
        model: 'gpt-test',
        output: false,
      }),
    ).toEqual({
      type: 'output_created',
      output: false,
    });
  });

  it('keeps projected completed output isolated from source output', () => {
    const output = {
      kind: 'structured',
      data: {
        files: ['src/app.ts'],
      },
    };

    const projected = RuntimeDriverEventProjection.fromStreamEvent({
      event: { type: 'completed', text: 'done' },
      providerId: 'openai',
      model: 'gpt-test',
      output,
    });

    output.data.files.push('src/source-mutated.ts');
    if (projected?.type === 'output_created') {
      projected.output.data.files.push('src/projected-mutated.ts');
    }

    expect(output.data.files).toEqual(['src/app.ts', 'src/source-mutated.ts']);
    expect(projected).toEqual({
      type: 'output_created',
      output: {
        kind: 'structured',
        data: {
          files: ['src/app.ts', 'src/projected-mutated.ts'],
        },
      },
    });
  });

  it('extracts session output from output-created driver events as a value object', () => {
    const source = {
      type: 'output_created',
      output: {
        kind: 'structured',
        data: {
          files: ['src/app.ts'],
        },
      },
    };

    const sessionOutput = RuntimeDriverSessionOutput.fromEvent(source);
    source.output.data.files.push('src/source-mutated.ts');
    const output = sessionOutput.output();
    output?.data.files.push('src/output-mutated.ts');

    expect(sessionOutput.created()).toBe(true);
    expect(output).toEqual({
      kind: 'structured',
      data: {
        files: ['src/app.ts', 'src/output-mutated.ts'],
      },
    });
    expect(sessionOutput.output()).toEqual({
      kind: 'structured',
      data: {
        files: ['src/app.ts'],
      },
    });
    expect(RuntimeDriverSessionOutput.fromEvent({ type: 'text_delta' }).created()).toBe(false);
  });

  it('answers session output with a fallback while keeping output values isolated', () => {
    type TextOutput = {
      readonly kind: string;
      readonly meta: {
        readonly tags: string[];
      };
    };
    const fallback = {
      kind: 'text',
      meta: {
        tags: ['fallback'],
      },
    } satisfies TextOutput;
    const source = {
      type: 'output_created',
      output: {
        kind: 'text',
        meta: {
          tags: ['created'],
        },
      },
    } satisfies { readonly type: 'output_created'; readonly output: TextOutput };

    const emptyOutput = RuntimeDriverSessionOutput.fromEvent<TextOutput>({
      type: 'text_delta',
    }).outputOr(fallback);
    const createdOutput = RuntimeDriverSessionOutput.fromEvent(source).outputOr(fallback);
    fallback.meta.tags.push('fallback-source-mutated');
    source.output.meta.tags.push('created-source-mutated');
    emptyOutput.meta.tags.push('fallback-read-mutated');
    createdOutput.meta.tags.push('created-read-mutated');

    expect(emptyOutput).toEqual({
      kind: 'text',
      meta: {
        tags: ['fallback', 'fallback-read-mutated'],
      },
    });
    expect(RuntimeDriverSessionOutput.fromEvent({ type: 'text_delta' }).outputOr(fallback)).toEqual(
      {
        kind: 'text',
        meta: {
          tags: ['fallback', 'fallback-source-mutated'],
        },
      },
    );
    expect(createdOutput).toEqual({
      kind: 'text',
      meta: {
        tags: ['created', 'created-read-mutated'],
      },
    });
    expect(RuntimeDriverSessionOutput.fromEvent(source).outputOr(fallback)).toEqual({
      kind: 'text',
      meta: {
        tags: ['created', 'created-source-mutated'],
      },
    });
  });

  it('collects session events while remembering the latest completed output', () => {
    const collection = RuntimeDriverSessionEventCollection.empty<{
      readonly kind: 'text';
      readonly content: string;
      readonly meta?: { readonly tags: string[] };
    }>();

    const firstOutput = {
      kind: 'text' as const,
      content: 'first',
      meta: {
        tags: ['initial'],
      },
    };
    const finalOutput = {
      kind: 'text' as const,
      content: 'final',
      meta: {
        tags: ['completed'],
      },
    };

    collection.record({ type: 'model_started', providerId: 'openai', model: 'gpt-test' });
    collection.record({ type: 'output_created', output: firstOutput });
    collection.record({ type: 'text_delta', text: 'ignored for output' });
    collection.record({ type: 'output_created', output: finalOutput });

    firstOutput.meta.tags.push('source-first-mutated');
    finalOutput.meta.tags.push('source-final-mutated');
    const output = collection.sessionOutput().output();
    output?.meta?.tags.push('read-mutated');
    const events = collection.events();
    const lastEvent = events[3];
    if (lastEvent?.type === 'output_created') {
      lastEvent.output.meta?.tags.push('event-read-mutated');
    }

    expect(output).toEqual({
      kind: 'text',
      content: 'final',
      meta: {
        tags: ['completed', 'read-mutated'],
      },
    });
    expect(collection.sessionOutput().output()).toEqual({
      kind: 'text',
      content: 'final',
      meta: {
        tags: ['completed'],
      },
    });
    expect(collection.events()).toEqual([
      { type: 'model_started', providerId: 'openai', model: 'gpt-test' },
      {
        type: 'output_created',
        output: {
          kind: 'text',
          content: 'first',
          meta: {
            tags: ['initial'],
          },
        },
      },
      { type: 'text_delta', text: 'ignored for output' },
      {
        type: 'output_created',
        output: {
          kind: 'text',
          content: 'final',
          meta: {
            tags: ['completed'],
          },
        },
      },
    ]);
  });

  it('projects collected session events as an isolated session result material', () => {
    const collection = RuntimeDriverSessionEventCollection.empty<{
      readonly kind: 'text';
      readonly content: string;
      readonly meta: { readonly tags: string[] };
    }>();
    const createdOutput = {
      kind: 'text' as const,
      content: 'created',
      meta: {
        tags: ['created'],
      },
    };
    const fallbackOutput = {
      kind: 'text' as const,
      content: 'fallback',
      meta: {
        tags: ['fallback'],
      },
    };

    collection.record({ type: 'model_started', providerId: 'openai', model: 'gpt-test' });
    collection.record({ type: 'output_created', output: createdOutput });

    const result = collection.sessionResult({
      runId: 'run-1',
      surface: 'local_cli',
      defaultOutput: fallbackOutput,
    });
    const snapshot = result.snapshot();

    createdOutput.meta.tags.push('source-mutated');
    fallbackOutput.meta.tags.push('fallback-mutated');
    snapshot.output.meta.tags.push('read-mutated');
    const outputEvent = snapshot.events[1];
    if (outputEvent?.type === 'output_created') {
      outputEvent.output.meta.tags.push('event-read-mutated');
    }

    expect(snapshot).toEqual({
      runId: 'run-1',
      surface: 'local_cli',
      output: {
        kind: 'text',
        content: 'created',
        meta: {
          tags: ['created', 'read-mutated'],
        },
      },
      events: [
        { type: 'model_started', providerId: 'openai', model: 'gpt-test' },
        {
          type: 'output_created',
          output: {
            kind: 'text',
            content: 'created',
            meta: {
              tags: ['created', 'event-read-mutated'],
            },
          },
        },
      ],
    });
    expect(result.snapshot()).toEqual({
      runId: 'run-1',
      surface: 'local_cli',
      output: {
        kind: 'text',
        content: 'created',
        meta: {
          tags: ['created'],
        },
      },
      events: [
        { type: 'model_started', providerId: 'openai', model: 'gpt-test' },
        {
          type: 'output_created',
          output: {
            kind: 'text',
            content: 'created',
            meta: {
              tags: ['created'],
            },
          },
        },
      ],
    });
  });

  it('represents stream completion text without exposing event type checks to application code', () => {
    const completed = RuntimeDriverStreamCompletion.fromEvent({
      type: 'completed',
      text: 'final answer',
    });
    const partial = RuntimeDriverStreamCompletion.fromEvent({
      type: 'text_delta',
      text: 'partial answer',
    });

    expect(completed.completed()).toBe(true);
    expect(completed.text()).toBe('final answer');
    expect(completed.outputText()).toBe('final answer');
    expect(completed.outputEvent(0)).toEqual({
      type: 'output_created',
      output: 0,
    });
    expect(partial.completed()).toBe(false);
    expect(partial.text()).toBeUndefined();
    expect(partial.outputText()).toBeUndefined();
    expect(partial.outputEvent({ kind: 'partial' })).toBeUndefined();
  });
});
