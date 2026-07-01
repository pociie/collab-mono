import { describe, expect, it } from 'vitest';
import {
  PromptRunRouteCollaborationAvailability,
} from './prompt-run-route-collaboration-availability.js';

describe('PromptRunRouteCollaborationAvailability', () => {
  it('exposes unavailable route collaboration when preparation stops early', () => {
    const availability = PromptRunRouteCollaborationAvailability.from(undefined);

    expect(availability.routeCollaboration()).toBeUndefined();
    expect(availability.step()).toEqual({
      kind: 'unavailable',
    });
  });

  it('exposes ready route collaboration when preparation can continue', () => {
    const routeCollaboration = { route: 'model_response' };
    const availability = PromptRunRouteCollaborationAvailability.from(routeCollaboration);

    expect(availability.routeCollaboration()).toBe(routeCollaboration);
    expect(availability.step()).toEqual({
      kind: 'ready',
      routeCollaboration,
    });
  });
});
