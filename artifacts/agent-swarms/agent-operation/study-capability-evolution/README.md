# Study Capability Evolution Swarm

This report-only Swarm is the dormant RSI lane for an external-software study.
It is selected only after an exact Skill or tool capability gap is observed and
bounded. Prepared readiness keeps every member `not_selected`, claim-free, and
without a write path.

## Role Sequence

```text
capability assessor
  -> reuse-discovery curator
  -> reuse | specialize | create | hold
  -> tool-binding curator when a tool is required
  -> capability-candidate builder when a reusable residual gap remains
  -> independent Skill and/or tool-binding validators
  -> successor-checkpoint adoption | reject | fallback | hold
```

The assessor coordinates evidence and returns a disposition; it is not an
objective-writing worker and cannot validate or adopt its own recommendation.
Builders and validators remain separate. Tool resolution produces a candidate
binding and never invokes, installs, authorizes, or promotes the tool.

## Activation Boundary

Activation requires an observed changed fingerprint, affected output, success
evidence, non-goals, allowed effects, owner, validator, fallback, retry limit,
checkpoint, and settlement plan. Unaffected study lanes continue. An accepted
candidate takes effect only through new context/tool/memory and cold-start
bindings at the named successor checkpoint; the current Agent is never edited
in place.

## Native Owners

- Architecture: `artifacts/agents/agent-operation/architectures/study-capability-evolution.pipeline.json`
- reusable-artifact lifecycle:
  `artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/`
- Skill improvement:
  `artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/skill/loop-skill-improvement/`
- tool capability resolution:
  `artifacts/agent-loop/execution-preparation/tool-capability-resolution/`
- study operation:
  `artifacts/agent-loop/work/external-software-system-study/`

All decisions have `authorityEffect: none`. Installation, credentials, external
effects, acceptance, publication, and promotion remain separate decisions.
