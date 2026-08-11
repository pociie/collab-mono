# Runtime `.collab/memory` Integration

## Current Status

`.collab/memory` is the canonical runtime-owned root. This loop does not own its
schema, lifecycle, concurrency model, retention, access control, or write API,
and a selected runtime may not expose a compatible projection capability.

Therefore this package:

- does not create or directly write `.collab/memory`;
- does not define a guessed subdirectory layout;
- does not write to it directly;
- does not claim that portable artifact filenames will become session fields;
- reports projection as `unsupported` or `unavailable` when capability
  resolution fails.

## Portable Projection Envelope

The loop preserves data that a future adapter can project:

- schema version;
- downstream workstream and run identity supplied by the caller;
- artifact-relative paths;
- snapshot and cache keys;
- source revision and provenance;
- role ids and evidence ids;
- validation ids, dependency edges, decisions, and outcomes.

This is an interoperability envelope, not a session schema.

## Discovery Gate

Before projecting into `.collab/memory`, inspect the authoritative runtime
contract and selected adapter. Establish:

1. which component owns session state and writes;
2. whether writes occur through files, a service, an adapter, or another port;
3. supported artifact-reference and provenance capabilities;
4. concurrency, revision, conflict, and atomicity semantics;
5. secret redaction and access-control requirements;
6. retention and garbage-collection ownership;
7. whether validation receipts are referenced or copied;
8. how role-specific views are authorized and expired.

Only after this gate may a composition adapter map portable loop outputs into
session-owned state.

## Adapter Boundary

The adapter must depend on both the current runtime memory contract and this
loop's versioned schemas. It must not move runtime semantics into the evidence
builder or cache planner. If a capability is missing, keep the portable
artifact and report the projection as unsupported instead of inventing a field.
