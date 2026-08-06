import { describe, expect, it } from 'vitest';
import { PromptRunSubmissionWorkflows } from '../application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflows.service.js';
import { PromptRunShadowModeContinuationTransferCoordinator } from '../application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import { PromptRunShadowModeContinuationReadiness } from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.js';
import { PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER } from '../application/ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import {
  WORKSPACE_WRITE_ACCESS_RESOLVER,
  type WorkspaceWriteAccessResolver,
} from '../application/ports/outbound/workspace/workspace-write-access-resolver.js';
import {
  WORKSPACE_WRITE_AUTHORITY_SOURCE,
  type WorkspaceWriteAuthoritySource,
} from '../application/ports/outbound/workspace/workspace-write-authority-source.js';
import { UnavailableWorkspaceWriteAuthoritySourceService } from '../adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.js';
import { createPromptRunSubmissionWorkflows } from './prompt-run.providers.js';
import {
  PROMPT_RUN_COMMUNICATION_MODE_ENVIRONMENT,
  PROMPT_RUN_SUBMISSION_PROVIDERS,
} from './prompt-run-submission.providers.js';
import {
  DERIVE_RUNTIME_EXECUTION_PROFILE,
  PREPARE_RUNTIME_MODE_MODEL_EXECUTION,
} from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import { DECIDE_CONVERSATION_PURPOSE } from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import { WORKSPACE_PROVIDERS } from './workspace.providers.js';
import { PROMPT_RUN_WORKFLOW_PROVIDERS } from './prompt-run-workflow.providers.js';
import {
  CLOSE_RUNTIME_ROUTE_SESSION,
  PROMPT_RUN_CANCELLATION_SESSION_REGISTRY,
  PROMPT_RUN_SHADOW_MODE_BINDING_SEED_ISSUER,
  PROMPT_RUN_SHADOW_MODE_OBSERVER,
} from './chat-gateway.tokens.js';
import { RunCancellationWorkflowService } from '../application/use-cases/chat-prompt/run/run-cancellation-workflow.service.js';

describe('prompt run providers', () => {
  it('creates the prompt run submission workflow collection from composition dependencies', () => {
    const dependency = {} as never;

    const workflows = createPromptRunSubmissionWorkflows(
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      {},
    );

    expect(workflows).toBeInstanceOf(PromptRunSubmissionWorkflows);
  });

  it('keeps the prompt run submission provider inject list aligned with the composition factory', () => {
    const provider = PROMPT_RUN_SUBMISSION_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === PromptRunSubmissionWorkflows,
    );

    expect(provider).toBeDefined();
    expect(provider).toMatchObject({
      useFactory: createPromptRunSubmissionWorkflows,
    });
    expect('inject' in provider! ? provider.inject : []).toHaveLength(
      createPromptRunSubmissionWorkflows.length,
    );
    expect('inject' in provider! ? provider.inject : []).toContain(WORKSPACE_WRITE_ACCESS_RESOLVER);
    expect('inject' in provider! ? provider.inject : []).toContain(
      PROMPT_RUN_CANCELLATION_SESSION_REGISTRY,
    );
    expect('inject' in provider! ? provider.inject : []).toContain(PROMPT_RUN_SHADOW_MODE_OBSERVER);
    expect('inject' in provider! ? provider.inject : []).toContain(
      PromptRunShadowModeContinuationTransferCoordinator,
    );
    expect('inject' in provider! ? provider.inject : []).toContain(
      PromptRunShadowModeContinuationReadiness,
    );
    expect('inject' in provider! ? provider.inject : []).toContain(
      PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER,
    );
    expect('inject' in provider! ? provider.inject.slice(-5) : []).toEqual([
      DECIDE_CONVERSATION_PURPOSE,
      DERIVE_RUNTIME_EXECUTION_PROFILE,
      PREPARE_RUNTIME_MODE_MODEL_EXECUTION,
      PROMPT_RUN_SHADOW_MODE_BINDING_SEED_ISSUER,
      PROMPT_RUN_COMMUNICATION_MODE_ENVIRONMENT,
    ]);
  });

  it('shares one composition-private cancellation session registry with submit and cancel', () => {
    const registryProvider = PROMPT_RUN_WORKFLOW_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === PROMPT_RUN_CANCELLATION_SESSION_REGISTRY,
    );
    const cancellationProvider = PROMPT_RUN_WORKFLOW_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === RunCancellationWorkflowService,
    );

    expect(registryProvider).toMatchObject({ inject: [CLOSE_RUNTIME_ROUTE_SESSION] });
    expect(cancellationProvider).toBeDefined();
    expect('inject' in cancellationProvider! ? cancellationProvider.inject : []).toContain(
      PROMPT_RUN_CANCELLATION_SESSION_REGISTRY,
    );
  });

  it('binds the fixed unavailable authority source to the workspace write access resolver', async () => {
    const sourceProvider = WORKSPACE_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === WORKSPACE_WRITE_AUTHORITY_SOURCE,
    );
    const resolverProvider = WORKSPACE_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === WORKSPACE_WRITE_ACCESS_RESOLVER,
    );

    expect(sourceProvider).toMatchObject({
      useClass: UnavailableWorkspaceWriteAuthoritySourceService,
    });
    expect(resolverProvider).toMatchObject({
      inject: [WORKSPACE_WRITE_AUTHORITY_SOURCE],
    });
    if (
      !resolverProvider ||
      typeof resolverProvider !== 'object' ||
      !('useFactory' in resolverProvider) ||
      typeof resolverProvider.useFactory !== 'function'
    ) {
      throw new TypeError('workspace write access resolver provider is not factory-backed');
    }

    const source: WorkspaceWriteAuthoritySource =
      new UnavailableWorkspaceWriteAuthoritySourceService();
    const resolver = (
      resolverProvider.useFactory as (
        source: WorkspaceWriteAuthoritySource,
      ) => WorkspaceWriteAccessResolver
    )(source);
    const evidence = await resolver.resolve({
      requestRefId: 'req-fixed',
      principal: {
        teamId: 'team-1',
        userId: 'user-1',
      },
      candidateRoot: '/workspace/project',
      observedAt: 1234,
    });

    expect(evidence).toEqual({
      hasWriteAccess: false,
      workspacePath: '/workspace/project',
      source: 'unavailable',
      evidenceRefs: [],
    });
    expect(Object.isFrozen(evidence)).toBe(true);
    expect(Object.isFrozen(evidence.evidenceRefs)).toBe(true);
  });
});
