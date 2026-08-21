# Phase 30: Dynamic And Documentation Alignment

Entry: Phase 20 execution checks pass. Owns dynamic alias resolution and
registry-derived documentation projections.

Complete when every validated blueprint pattern stack translates to canonical
kernels plus modifiers, canonical patterns are clearly bounded from extensions,
an execution-strategy view exists, and editorial overrides contain prose only.
The v1 `patternStack` enum must equal the union of canonical kernel IDs and the
compatibility alias registry. Canonical IDs pass through unchanged; aliases
resolve with modifiers and arbitrary IDs remain invalid.
The compatibility vocabulary resolves only through its exact pinned canonical
kernel-registry ref; traversal and unrelated registry refs are invalid.

Validate every v1 alias, the missing/extraneous-alias adversary, dynamic-resolution,
and documentation drift tests. Stop on an
untranslatable validated blueprint. Roll back projection generator changes and
restore the previous generated views. Successor: Phase 40.
