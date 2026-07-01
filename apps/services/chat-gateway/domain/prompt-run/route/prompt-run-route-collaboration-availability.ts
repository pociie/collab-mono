export type PromptRunRouteCollaborationAvailabilityStep<TRouteCollaboration> =
  | {
      readonly kind: 'ready';
      readonly routeCollaboration: NonNullable<TRouteCollaboration>;
    }
  | {
      readonly kind: 'unavailable';
    };

export class PromptRunRouteCollaborationAvailability<TRouteCollaboration> {
  private constructor(private readonly preparedRouteCollaboration: TRouteCollaboration | undefined) {}

  static from<TRouteCollaboration>(
    routeCollaboration: TRouteCollaboration | undefined,
  ): PromptRunRouteCollaborationAvailability<TRouteCollaboration> {
    return new PromptRunRouteCollaborationAvailability(routeCollaboration);
  }

  routeCollaboration(): NonNullable<TRouteCollaboration> | undefined {
    return this.routeCollaborationValue();
  }

  step(): PromptRunRouteCollaborationAvailabilityStep<TRouteCollaboration> {
    const routeCollaboration = this.routeCollaborationValue();
    if (routeCollaboration === undefined) {
      return { kind: 'unavailable' };
    }

    return {
      kind: 'ready',
      routeCollaboration,
    };
  }

  private routeCollaborationValue(): NonNullable<TRouteCollaboration> | undefined {
    return this.preparedRouteCollaboration as NonNullable<TRouteCollaboration> | undefined;
  }
}
