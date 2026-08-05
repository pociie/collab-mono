# Phase 19 Discovery Findings

1. Direction planning previously existed only as a deterministic UI function;
   there was no application port, versioned provider prompt, strict response
   schema, or durable provider/fallback provenance.
2. The conversation bridge already used the Chat Gateway `/chat` namespace and
   production event names, but its durability test substituted an in-memory
   event emitter.
3. No-selection messaging was enabled in the UI and generation remained
   selection-gated, but the error-to-new-turn retry path lacked a real Socket.IO
   transport test.
4. The Phase 18 browser lane was suitable for proving that planner fallback did
   not regress registered-zone placement, reduced motion, iframe scrolling, or
   source safety.
