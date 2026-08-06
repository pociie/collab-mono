# Phase 12 App-Owned Source Mapper Fan-In

## accepted

1. Agent Runtime Observer owns the runtime-correlation mapping allowlist and
   source-default target.
2. `designEditor.mapComponentRecipeSource` is a read-only browser-safe tool; it
   returns `sourceApplyAllowed: false`.
3. Mapping is available only for a non-discarded reversible recipe that preserves
   runtime data and exactly matches the current registry identity.
4. Compiled props must form the exact closed property set and match the pinned
   registry schemas.
5. The mapping result contains one registered operation, one concrete target
   file, exact write scopes, mapper identity/revision, and a canonical operation
   hash.
6. Candidate construction recomputes the operation hash and includes mapping
   identity in the candidate identity hash.
7. The runtime preview/reset baseline reads the source-owned default rather than
   assuming scatter inside the preview store.
8. Candidate and plan artifacts retain the mapping pin but keep the structural
   operation blocked.

## deferred

- dedicated approved TypeScript writer for the registered source-default operation
- work-packet and merge-approval schema support for executable structural operations
- real provider credential, quota, cost, cancel, and image-quality smoke
- manual screen-reader traversal

## decision

The app-owned mapping gap is closed at the candidate boundary. Structural source
execution remains intentionally blocked until a dedicated writer and exact
approval chain are implemented.
