---
name: resolve-tool-capability
description: Resolve or validate a least-capability tool binding candidate without invoking it. Use when an objective needs a tool, MCP surface, adapter, external capability, or effect-readiness decision.
---

# Resolve Tool Capability

Read `../../governance.md`,
`../../requirements/tool-capability-resolution.requirement.json`, and
`../../policy/tool-capability-selection.policy.json` before producing a
candidate.

## Procedure

1. Freeze the objective revision, exact target, required capability, effect
   intent, risk, and authority ceiling.
2. For an external surface, require prior Plugin Capability Resolution evidence
   and read only the selected package capability/profile entry. For a native
   repository Tool, bind its existing owner directly.
3. Observe available surfaces from current owner, official, installed, project,
   or external-artifact evidence. Preserve freshness and missing facts.
4. Choose the least sufficient surface. Record rejected alternatives,
   limitations, unavailable capabilities, fallback, and failure policy.
5. For mutation-bearing candidates, require exact pre-read, post-read,
   idempotency, and unknown-outcome reconciliation refs.
6. Produce only `tool-binding-candidate/v1`; do not run a command, connect a
   provider, request approval, or materialize credentials.
7. Freeze the candidate and hand it to the independent validator and
   tool-readiness Gate.

Stop on an unresolved target, stale blocking evidence, missing capability,
unknown effect class, missing reconciliation, or unresolved authority. An
installed or callable surface is not permission.
