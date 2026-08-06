# Phase 10 Conversation Recovery And Accessibility Fan-In

## accepted

1. A hydrated queued turn is shown as interrupted rather than silently
   redispatched.
2. User retry first commits the old turn as `cancelled`, preserving its
   assistant identity and exact turn revision.
3. The original user content is sent only through a newly reserved turn after
   recovery succeeds, and the interrupted user message is excluded from retry
   history so the provider does not receive the prompt twice.
4. Recovery is revision-guarded and idempotent; a different key cannot recover
   an already-terminal turn.
5. Recovery is a browser-safe command, while variant acceptance and source
   mutation remain excluded.
6. The gallery accessibility matrix covers four light themes, seven dark
   themes, and three font scales.
7. WCAG AA checks use composited alpha backgrounds and require 4.5:1 for the
   tested normal-text token pairs.
8. The editor primary action uses a local contrast-safe token so the shared
   display-system palette remains unchanged.

## deferred

- production provider credential, account quota, cost telemetry, and cancel smoke
- vision-based request-fit, legibility, accessibility, and data-fidelity critic
- app-owned exact source mapper for selected structural recipes
- manual screen-reader traversal in supported production browser/OS pairs

## decision

Conversation recovery and editor-chrome accessibility pass. The full loop
remains active because production-provider evidence, image-quality critique,
and authoritative structural source mapping are still incomplete.
