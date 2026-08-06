# Phase 11 Vision Quality Critic Implementation

- added `design-editor/image-quality-critic/v1` port and deterministic thresholds
- added a tool-owned critic prompt with explicit role, task, guards, and input-as-data
- added a closed strict JSON schema for six visual-quality dimensions
- added an opt-in OpenAI Responses adapter using high-detail base64 image input
- added explicit model refusal, malformed output, abort, path containment, byte
  limit, and bounded 429/5xx retry handling
- added brief data to generation request fingerprints and provider image prompts
- wired the critic into the observer image-generation composition root
- discarded rejected assets and converted them into retryable missing-slot failures
- fail-closed isolated candidates when an available critic failed to return evidence
- passed rejected criteria and regeneration guidance into the bounded retry prompt
- persisted accepted quality provenance, score, findings, and operation metrics
- added gallery status metrics and selected-image quality evidence
- added `display-system`-token styling for the quality detail panel
- extended placement smoke with visible quality-evaluation and rejection metrics
- added a dedicated quality-status screenshot
- no production credential, paid provider call, or source mutation was used
