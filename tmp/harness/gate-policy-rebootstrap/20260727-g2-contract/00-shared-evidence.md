# Phase 2 Contract Review — Shared Evidence

## Run Authority

- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Baseline commit:
  `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- Execution mode: `orca_orchestration`
- Run kind: read-only owner-contract review
- Product implementation authorization: none
- Phase 2 implementation authorization: none until G1 and G2 fan-in pass

## Selected Scope

Review the smallest owner-owned contracts that could support:

- a conversation route posture that preserves explicit user denial;
- an agent-runtime enforcement posture that preserves hard safety;
- a later Chat Gateway mapping that does not recompute owner meaning;
- original/evaluated and effective decisions plus `wouldBlock`;
- strict default and bounded local/test `development_open`.

## Non-Selected Scope

- P1-P4 product feature implementation
- public socket payload or package export additions
- root workspace/TypeScript/Turbo/CI/deploy changes
- external provider, remote MCP, real credential, or network activation
- new persistence roots or distributed A2A
- UI and unrelated refactoring
- Phase 2 product code edits during this review wave

## Required Inputs

- `AGENTS.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- `config/project-structure/module-boundary-map.mjs`
- the active plan, especially Phase 2 and G2
- `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/20-runtime-owner-finding.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/30-gateway-readiness-finding.md`
- current owner source and focused tests

## Hard Safety Floor

Every proposed posture must leave these effectively enforced:

- conversation-owned explicit write/route denial
- approved filesystem roots, sensitive paths, and symlink restrictions
- handoff and bounded worker/revision/budget controls
- invalid/private-network fetch rejection
- prompt-injection and secret handling
- grant-kind boundaries and approval provenance
- real credentials, remote providers/MCP, external messaging, deployment,
  payment, deletion, and irreversible actions
- production, unknown, expired, or unscoped development-open activation

Known current gaps in path/shell validation, secret-result filtering,
provider-native host enforcement, and execution-time grant approval must be
treated as stop conditions for opening those capabilities, not as reasons to
remove validation.

## Review Questions

1. What is the smallest owner-owned value/policy shape?
2. Can it stay internal, or does it require an existing composition-surface
   contract change?
3. Which current decision is original/evaluated, and where should the effective
   decision be calculated?
4. Which rules are hard safety and therefore never downgraded?
5. What exact strict-parity tests are needed?
6. What write scope is safe for one bounded implementation slice?
7. What uncertainty must veto G2?

## Output Contract

Each reviewer writes only its assigned packet and includes:

- execution provenance
- exact owner and non-owner boundaries
- proposed type/policy shape
- strict compatibility requirements
- accepted/rejected behaviors
- smallest implementation file set
- focused validation
- stop conditions and unresolved decisions

Terminal summaries alone are not completion evidence.
