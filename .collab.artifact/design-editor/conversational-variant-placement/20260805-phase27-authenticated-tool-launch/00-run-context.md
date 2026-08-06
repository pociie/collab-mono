# Phase 27 Run Context

- Scope: share the React user's authenticated text-model connection with
  Design Editor and move image/critic configuration from project-wide
  environment variables to a versioned, non-secret, per-tool launch policy.
- Owner modules: React preset runtime, Tool Runtime launch contract, Admin launch
  broker, Design Editor session registry, and collab-agent-mcp child composition.
- Execution modes: `codex_subagent` for bounded read-only audits and
  `local_coordinator_only` for synthesis, implementation, and validation.
- Paid provider calls: none.
- Source apply: none.
- Stop condition: do not claim live image generation until an operator supplies
  an Images HTTP credential, current price estimate, cost ceiling, and quota and
  explicitly starts the metered smoke.
