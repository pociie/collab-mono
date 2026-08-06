# Phase 11 Vision Quality Critic Context

## objective

Evaluate generated design-reference images against the normalized user brief and
planned direction, isolate low-quality results, and regenerate only rejected
slots within the existing one-round candidate budget.

## selected_write_scope

- versioned image-quality critic port, prompt profile, and deterministic policy
- opt-in OpenAI Responses image-input adapter
- image-generation orchestration, operation metrics, and accepted critique metadata
- Design Editor gallery status/detail presentation
- mock-provider, browser, repository, and architecture validation evidence
- active plan checkpoint

## safety

- generated image art direction is independent of the Design Editor theme
- the editor chrome continues to use `display-system`
- image concepts remain reference-only and never become source operations
- provider/model/key must be explicitly configured before vision dispatch
- run-relative artifact paths are containment-checked and byte-bounded
- refusal, malformed output, and configured-critic failure isolate the candidate;
  no critic result is fabricated
- rejected images are discarded before gallery persistence
- regeneration remains bounded to one round and the existing total candidate budget
- no paid provider request or source mutation was executed in this validation
