# External Tool Operation Separation Plan

## Status And Authority

- Status: `implemented-report-only-awaiting-independent-acceptance`
- Plan revision: `external-tool-operation-separation/v1`
- Selected baseline commit:
  `782f4cc7e03ec372ddd0caf150e31214f4d8d40e`
- Selected baseline tree:
  `0d8004177aabb874b03e89fc61d510251fc1e99a`
- Baseline dirty-manifest digest:
  `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`
- Settlement decision: `allow_current_writer`
- Authority effect: `none`
- Runtime activation: prohibited
- External delivery: prohibited
- Parent integration, rebase, push and pull request effects: prohibited

This plan authorizes one bounded source-managed documentation and report-only
contract/checker change in `same-worktree-request-sequencing-v2`. It does not
authorize an external tool operation, a provider command, an Orca lifecycle
mutation, a message delivery, ownership transfer, write-baton acquisition,
candidate promotion or acceptance.

## Problem And Desired Outcome

Common worktree and session contracts already state that external providers are
adapters, but they do not yet provide one checked per-operation binding that
separates:

1. **tool use selection** — why a capability and provider surface were selected;
2. **instruction reference** — which version-matched owner guide or scoped skill
   defines provider-specific procedure;
3. **operation binding** — which provider-neutral port, exact recipient class,
   effect class, authority gate, evidence and fallback apply to one attempt.

Without that composition record, a worktree-wide provider notification can be
mistaken for a task instruction, multiple sessions can independently rediscover
one visible Task, and provider commands can leak into common policy documents.
The desired outcome is a provider-neutral, report-only
`external-tool-operation-binding/v1` whose invariants make ambient observation,
targeted instruction delivery, lifecycle evidence, ownership transfer and
source-write admission distinct.

## Six-Mode And Execution Decision

| Dimension                | Selected value                                                     |
| ------------------------ | ------------------------------------------------------------------ |
| work purpose             | `plan`, `design`, `implement`, `validate`                          |
| effect intent            | `local_mutation`                                                   |
| output shape             | `change_set`                                                       |
| temporal shape           | `single_boundary`                                                  |
| contribution shape       | `one_owner`                                                        |
| validation separability  | `same_owner` for deterministic checks; acceptance remains separate |
| context partitionability | `high`                                                             |
| capability readiness     | `verified` for local files and deterministic Python checks         |
| lifecycle readiness      | `verified` by current worktree settlement                          |

The selected mode is `single_task`. The execution surface is
`local_coordinator_only`. The internal ordering is a `pipeline`:

```text
selected plan
  -> provider-neutral schema and semantic checker
  -> sanitized ambient and targeted examples
  -> common-contract and adapter-document routing
  -> problem/solution/knowledge reconciliation
  -> deterministic package and architecture validation
```

No worker-backed pattern is activated. Passing same-owner checks proves only
deterministic conformance; it does not independently accept the candidate.

## Active Slice Readiness

- Active slice: the 17-path exact write set in the single executable phase.
- Non-scope: runtime adapter changes, provider command changes, terminal event
  routing, ownership transfer, integration and external delivery.
- Context budget: this plan, the tool-integration governance, tool-adapter
  contract, two worktree coordination contracts and the changed report/
  knowledge pages; no delegated context capsule is required for the local-only
  execution mode.
- Tool readiness: local file mutation, Python 3 checker execution, Git status/
  diff observation and repository report-only fitness are available. Provider
  mutation capability is deliberately not required.
- Canonical evidence ledger: this plan records baseline and scope; the solution
  ledger records the decision; checker output and final settlement are generated
  validation evidence rather than new authority.
- Retry policy: after a changed-fingerprint correction rerun the failed focused
  check, then every invalidated wider validation layer. Do not rerun a provider
  effect because this slice has none.
- Stop condition and rollback: stop on write-set, ownership, schema-compatibility
  or provider-command expansion. Rollback is removal of this additive slice;
  existing manifests, contexts and runtime behavior require no migration.
- Completion criteria: all 17 planned paths are present, focused and wider
  applicable checks pass, the diff stays bounded and final settlement preserves
  current ownership without claiming independent acceptance.

## Responsibility Allocation

| Surface                         | Owns                                                                                    | Must not own                                                               |
| ------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| common loop/worktree contract   | intent, event class, recipient applicability, authority and failure semantics           | provider names, command syntax, mutable handles, raw output                |
| application port                | normalized capability request/result and typed refusal                                  | provider selection or hidden fallback                                      |
| composition binding             | selected adapter, objective/assignment revision and narrowed authority                  | widening an assignment or inferring ownership                              |
| tool-adapter manifest           | provider capability mapping, compatibility, retry/fallback and normalized evidence      | common worktree policy or embedded commands                                |
| external-tool operation binding | one portable use/instruction/operation composition and recipient fence                  | execution authority, credentials, exact mutable locators or command bodies |
| owner guide or scoped skill     | version-matched commands, flags, startup and recovery procedure                         | project authority, acceptance or ownership transfer                        |
| local execution envelope        | exact runtime locator, current auth/capability, idempotency input and pre/post receipts | tracked portable source or reusable authority                              |
| effect owner                    | separately authorized mutation and provider reread                                      | treating a report-only binding as permission                               |

## Single Executable Phase

### Scope

Implement one additive report-only operation-binding contract inside the
existing `tool-adapter-contract` package and route same-worktree session event
semantics through it.

### Exact Write Set

1. `docs/plan/agent-operation/worktree-request-coordination/external-tool-operation-separation-plan.md`
2. `docs/report/worktree-request-coordination/problem.md`
3. `docs/report/worktree-request-coordination/solution.md`
4. `artifacts/knowledge/operations/worktree-multi-session-request-coordination.md`
5. `artifacts/loop-architecture/core/tool-integration-governance.md`
6. `artifacts/loop-architecture/package/worktree-request-coordination-contract.md`
7. `artifacts/loop-architecture/package/shared-worktree-coordination-contract.md`
8. `artifacts/loop-architecture/package/tool-adapter-contract/README.md`
9. `artifacts/loop-architecture/package/tool-adapter-contract/schemas/external-tool-operation-binding.schema.json`
10. `artifacts/loop-architecture/package/tool-adapter-contract/examples/external-tool-operation-binding.ambient-notice.example.json`
11. `artifacts/loop-architecture/package/tool-adapter-contract/examples/external-tool-operation-binding.targeted-lifecycle.example.json`
12. `artifacts/loop-architecture/package/tool-adapter-contract/scripts/check_external_tool_operation_binding.py`
13. `artifacts/loop-architecture/package/tool-adapter-contract/scripts/test_check_external_tool_operation_binding.py`
14. `artifacts/loop-architecture/README.md`
15. `artifacts/loop-architecture/registry/loop-artifact-index.md`
16. `artifacts/loop-architecture/scripts/README.md`
17. `artifacts/loop-architecture/scripts/check_loop_architecture.py`

No other path may change. Existing manifest/context schemas remain compatible;
this slice is additive and does not migrate their records.

### Required Contract Behavior

The new binding must:

- reference one tool context, adapter manifest, owner guide and application
  port without embedding provider commands;
- keep `authorityEffect: none` and `canWidenAssignment: false`;
- distinguish `ambient_observation`, `targeted_instruction`,
  `lifecycle_signal`, `ownership_effect` and `source_effect`;
- require an exact session/assignment recipient for actionable instruction or
  lifecycle delivery;
- deny actionable worktree/group broadcast and make ambient group notices
  observation-only with `ignore_and_preserve_assignment` for foreign sessions;
- require exact-target and gate evidence for mutation-bearing operation classes;
- keep credentials, raw prompts/output, private reasoning, absolute paths,
  terminal handles and replayable authority out of the portable record;
- return typed fail-closed findings without invoking any provider.

### Fixtures And Negative Cases

The accepted examples demonstrate:

- a worktree-wide ambient completion notice with no action or authority effect;
- a targeted lifecycle completion delivery bound to one session, assignment,
  attempt and run consumer.

Tests must reject:

- actionable group/worktree broadcast;
- instruction delivery without an exact recipient;
- ambient notice that changes assignment or requests acknowledgement;
- ownership/source effects without exact target and gates;
- embedded commands, prompts, secrets, absolute paths or mutable terminal
  handles;
- provider-specific procedure placed in a common-policy field;
- authority widening or a binding that claims execution/acceptance.

## Validation Ladder

Run in this order:

1. Python compilation of both new scripts;
2. focused operation-binding unit tests;
3. both new examples through the new checker;
4. existing tool-adapter manifest and external-tool-context tests/checkers;
5. strict loop links and common loop-architecture fitness;
6. plan readiness, knowledge and secret-boundary checks for changed docs;
7. formatter where a compatible local or sibling binary exists;
8. `git diff --check`, exact changed-path comparison and final status;
9. central `npm run fitness` when repository dependencies are compatible,
   preserving any missing-dependency or zero-task limitation exactly.

## Stop, Correction And Completion

Stop and replan if the existing manifest/context schemas must be broken, a
runtime adapter or exact provider command must be added to common contracts,
the write set expands, current worktree ownership changes, or a deterministic
test exposes a materially different boundary.

At most one changed-fingerprint correction is allowed in this phase. A repeated
fingerprint or second material rejection stops without creating an equivalent
attempt.

Completion requires the planned files, passing applicable checks, a cleanly
bounded diff and a final worktree settlement observation. It does not imply
independent acceptance, runtime adoption, provider behavior, integration or
external delivery.
