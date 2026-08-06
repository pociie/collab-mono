# Phase 6 Fan-In Decision Report

## accepted

1. Durable conversation state is a versioned run artifact, not browser-only
   state.
2. The bridge reserves a stable thread/turn before provider dispatch and owns
   every terminal transition.
3. Concept generation can pin only a completed durable conversation turn.
4. Component recipe candidates without exact mapping remain blocked.
5. Merge authorization binds to packet content, not only packet IDs.
6. Image prompts are a separate versioned profile and do not inherit the
   Design Editor display theme unless explicitly requested.
7. The OpenAI image adapter is opt-in and requires an explicit model and key.
8. Provider base64 is ephemeral transport data; durable artifacts contain only
   validated file refs, dimensions, MIME, and hashes.

## deferred

- app-owned recipe-to-source mapping result and operation hash
- durable image-operation reservation/finalization and runtime provider dispatch
- quota projection, user cancel/retry commands, perceptual deduplication
- interrupted queued conversation recovery command
- consolidated full accessibility matrix

## completion_decision

This slice passes. The overall roadmap remains partially implemented because
the deferred source mapper and production image composition are required before
claiming the complete loop.
