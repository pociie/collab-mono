# Phase 10: Responsibility And Non-Runtime Fence

- Phase ID: `loop-model-cli-phase-10-responsibility-fence`
- Owner: `agent-operation-capability-owner`
- Predecessor: accepted framework qualification
- Successor: `loop-model-cli-phase-20-skill-tool-contract`
- Authority effect: `none`

## Purpose And Entry Gate

Freeze the agent, loop, tool, domain, application, adapter, composition, and
owner responsibilities before implementation. Entry requires a clean owned
checkout, exact HEAD, accepted predecessor evidence, and
`runtimeIntegrationAuthorized: false`.

## Owned Scope

- this roadmap and its phase contracts;
- the durable operation reference;
- current CLI capability and gap inventory;
- non-runtime, privacy, authority, and build-readiness fences.

## Execution And Completion

Compare current source, package README, framework responsibility contract,
agent capability/composition contracts, tool-adapter contract, six-mode
pre-route governance, and worktree policy. Complete only when every capability
has one semantic owner and every prohibited effect has an explicit owner and
stop rule.

## Validation

- plan/reference links resolve;
- current CLI and composition source support every current-state statement;
- no phase status or mutable runtime locator is stored in the plan;
- `git diff --check` passes.

## Retry, Blocker, Rollback, And Evidence

One correction is allowed for a contract mismatch. Repeated ownership conflict
or runtime demand requires replan. Rollback removes only this successor plan
and reference; it does not alter the accepted framework qualification. Evidence
includes the preflight decision, source refs, exact HEAD, and responsibility
matrix.
