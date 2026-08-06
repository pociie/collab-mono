# Future `.collab/session` Integration

## Current Status

The `.collab/session` directory and its contract are not present knowledge for
this loop. Its ownership, schema, lifecycle, concurrency model, retention,
access control, and write API are unknown.

Therefore this package:

- does not create `.collab/session`;
- does not define a guessed subdirectory layout;
- does not write to it directly;
- does not claim that portable artifact filenames will become session fields;
- reports integration as `unavailable:not-discovered`.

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

When `.collab/session` is later introduced, inspect its authoritative
documentation and implementation before changing this package. Establish:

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

The future adapter must depend on both the discovered session contract and this
loop's versioned schemas. It must not move session semantics into the evidence
builder or cache planner. If a capability is missing, keep the portable
artifact and report the projection as unsupported instead of inventing a field.
