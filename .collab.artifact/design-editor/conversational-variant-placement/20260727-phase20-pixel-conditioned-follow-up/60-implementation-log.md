# Phase 20 Implementation Log

1. Read the official image generation guide and `/images/edits` OpenAPI contract.
2. Added a contained filesystem reference-image resolver.
3. Added byte length, SHA-256, PNG dimension, MIME, lexical path, and realpath
   checks.
4. Added conditional `reference-image` capability metadata.
5. Added multipart edit requests with bounded `image[]` fields.
6. Preserved JSON generation requests for unconditioned candidates.
7. Hydrated the selected durable image into every follow-up candidate.
8. Bumped the active candidate prompt to v2 and retained v1 parent compatibility.
9. Added stale-hash, symlink-escape, multipart-byte, and full-composition tests.
10. Updated operator cost guidance and ran package, repository, and browser
    regressions.
11. Hardened pointer placement completion with window capture-phase
    `pointerup`/`pointercancel` listeners shared with the overlay through an
    exactly-once guard.
12. Added a duplicate-delivery regression test and ran the full browser smoke
    three consecutive times after the hardening.
