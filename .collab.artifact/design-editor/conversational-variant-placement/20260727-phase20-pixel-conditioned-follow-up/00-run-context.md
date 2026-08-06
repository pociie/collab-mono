# Phase 20 Pixel-Conditioned Follow-Up Context

## objective

Replace semantic-only selected-image follow-up with a truthful, bounded,
content-addressed pixel-conditioning path while preserving cost, cancellation,
source, and placement safety.

## selected write scope

- OpenAI Image API outbound adapter
- image candidate prompt profile and follow-up request hydration
- durable selected-image lineage to provider request composition
- provider and composition tests
- operator documentation, plan status, browser regression, and evidence

## safety

- no API credential was requested or used
- all provider HTTP behavior used a mock fetch transport
- reference bytes must match durable SHA-256, dimensions, MIME, and byte length
- path and symlink escapes fail before provider dispatch
- no source apply or preview mutation was added
