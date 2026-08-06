import { describe, expect, it } from 'vitest';
import { PromptRunLifecycle } from './prompt-run-lifecycle.js';

describe('PromptRunLifecycle', () => {
  it.each(['completed', 'failed', 'cancelled', 'waiting_approval'] as const)(
    'captures quality observation when status is %s',
    status => {
      expect(PromptRunLifecycle.at(status).qualityObservationState().step()).toEqual({
        kind: 'capture',
        status,
      });
    },
  );

  it.each(['queued', 'running'] as const)(
    'does not capture quality observation while status is %s',
    status => {
      expect(PromptRunLifecycle.at(status).qualityObservationState().step()).toEqual({
        kind: 'skip',
        status,
      });
    },
  );

  it.each(['queued', 'running', 'waiting_approval'] as const)(
    'belongs to the active status snapshot when status is %s',
    status => {
      expect(PromptRunLifecycle.at(status).projectionState().bucket()).toBe('active');
      expect(PromptRunLifecycle.at(status).projectionState().belongsToActiveSnapshot()).toBe(true);
    },
  );

  it.each(['completed', 'failed', 'cancelled'] as const)(
    'does not belong to the active status snapshot when status is %s',
    status => {
      expect(PromptRunLifecycle.at(status).projectionState().belongsToActiveSnapshot()).toBe(false);
    },
  );

  it('classifies completed runs for recent completed status snapshots', () => {
    expect(PromptRunLifecycle.at('completed').projectionState().bucket()).toBe('recent_completed');
    expect(
      PromptRunLifecycle.at('completed').projectionState().belongsToRecentCompletedSnapshot(),
    ).toBe(true);
    expect(
      PromptRunLifecycle.at('failed').projectionState().belongsToRecentCompletedSnapshot(),
    ).toBe(false);
  });

  it('classifies failed runs for recent failed status snapshots', () => {
    expect(PromptRunLifecycle.at('failed').projectionState().bucket()).toBe('recent_failed');
    expect(PromptRunLifecycle.at('failed').projectionState().belongsToRecentFailedSnapshot()).toBe(
      true,
    );
    expect(
      PromptRunLifecycle.at('cancelled').projectionState().belongsToRecentFailedSnapshot(),
    ).toBe(false);
  });

  it('hides cancelled runs from public status projection buckets', () => {
    expect(PromptRunLifecycle.at('cancelled').projectionState().bucket()).toBe('hidden');
  });

  it('prevents further work when lifecycle status is cancelled', () => {
    expect(PromptRunLifecycle.at('cancelled').cancellationState().preventsFurtherWork()).toBe(true);
    expect(PromptRunLifecycle.at('failed').cancellationState().preventsFurtherWork()).toBe(false);
  });

  it('projects run lifecycle into work-session control states', () => {
    expect(PromptRunLifecycle.at('queued').workSessionState()).toBe('initializing');
    expect(PromptRunLifecycle.at('running').workSessionState()).toBe('active');
    expect(PromptRunLifecycle.at('waiting_approval').workSessionState()).toBe('paused');
    expect(PromptRunLifecycle.at('failed').workSessionState()).toBe('blocked');
    expect(PromptRunLifecycle.at('completed').workSessionState()).toBeUndefined();
    expect(PromptRunLifecycle.at('cancelled').workSessionState()).toBeUndefined();
  });
});
