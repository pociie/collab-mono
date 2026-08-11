# Execution Supervision And HITL Stabilization Readiness

## Decision

`ready_with_warnings`

The bounded Phase 1 report-only contract and checker slice may execute in the
isolated `issue42-execution-supervision-hitl` worktree. This decision does not
activate Phase 2 publication, live lifecycle mutation, automatic intervention,
integration, push or production authority.

## Reviewed Contract

- Plan:
  `docs/plan/harness/execution-supervision-hitl-stabilization-loop-plan.md`
- Document role: `execution_plan`
- Revision cycle: `1`
- Selected base: `d8ebc0505ada20b6d9bdbf7a4478076d250a5df8`
- Source-control mode: isolated child, new files only
- Active slice: Phase 1 — Report-Only Contract And Checker

## Generation And Preflight Evidence

- Git operation inspection reported a dirty parent with unrelated active work.
- Shared-worktree preflight returned `require_isolated_child` for assignment
  `issue42-execution-supervision-phase1`.
- Orca created the child at the exact selected commit.
- The child is stacked on the accepted Active Work Change Impact Phase 1
  candidate and declares its shared-path Phase 2 as an integration predecessor.
- Proposed paths are new and exclude product source, existing registries,
  READMEs, AGENTS, module boundary maps and current shared checkpoints.

## Readiness Analyzer

Command:

```sh
python3 artifacts/loop-architecture/scripts/review_plan_readiness.py \
  docs/plan/harness/execution-supervision-hitl-stabilization-loop-plan.md \
  --format markdown
```

Result:

- all contract coverage signals detected;
- no advisory findings;
- coordinator decision required and supplied by this record.

## Accepted Boundaries

- Write only the new paths declared by the plan.
- Keep the checker deterministic, standard-library-only and report-only.
- Do not inspect or mutate private reasoning payloads, credentials or complete
  environment dumps.
- Do not call Orca, Git mutation, Task/Dispatch/gate mutation or worker-control
  commands from the checker.
- Do not register or publish the operation through shared indexes in Phase 1.
- Do not treat a recommendation as source, lifecycle, commit, integration,
  security, migration, destructive or production authority.

## Warnings And Containment

### Toolchain mismatch

The initiating shell reported Node `v26.0.0` and npm `11.12.1`, while the
repository declares Node `22.x` and npm `10.9.2`. Python, JSON and documentation
checks may proceed. npm-based repository checks count as acceptance evidence
only when rerun with the declared toolchain. A mismatch failure is environment
evidence, not a source defect.

Owner: Phase 1 implementation owner.

Containment: record exact versions with validation; do not weaken or rewrite
checks to fit the current shell.

### Integration predecessors

The active-work shared publication phase and the current Issue 42 writer set
are unsettled.

Owner: Issue 42 portfolio/integration coordinator.

Containment: Phase 1 may create an isolated immutable candidate, but cannot
integrate it or edit shared publication paths.

### Independent acceptance

The implementation owner cannot self-validate final acceptance.

Owner: future independent read-only validator.

Containment: Phase 1 completion is `candidate_implemented` until an exact
commit is independently accepted.

## Re-Review Triggers

Return the plan to readiness review when any of these changes:

- selected base or governing-contract digest;
- proposed path allowlist or semantic conflict domains;
- report-only control strength;
- decision vocabulary or hard-stop precedence;
- integration predecessor set;
- source, runtime, worker-control or production authority;
- independent validation or commit boundary.

## Accepted Next Action

Implement the Phase 1 common contract, hook, operation structure, strict
schemas, deterministic checker, adversarial fixtures and local operating skill.
Run focused validation and produce one immutable candidate commit. Do not start
Phase 2 from this readiness decision.

## Phase 1 Candidate Evidence

Status: `candidate_implemented_pending_independent_acceptance`

Implemented inside the declared new-file-only child:

- common execution-supervision contract and review hook;
- operation governance, loop manifest and local operating skill;
- strict supervision snapshot and HITL decision packet schemas;
- standard-library-only report evaluator;
- 20 Python policy, precedence and CLI tests;
- strict AJV valid and adversarial schema fixtures.

An author-side adversarial re-review before independent acceptance also aligned
the schema and evaluator on scope-specific HITL actions and mandatory
invalidation conditions. It removed two unreachable decision actions and made
only repeated Dispatch capability failures without an environment change
escalate to a safe checkpoint; a single failure now remains an observable
warning. This is candidate hardening, not independent acceptance.

Validation passed:

- Python unit tests and bytecode compilation;
- strict AJV schema compilation and adversarial fixtures;
- package shape, local skill, link and strict package fitness checks with zero
  issues and zero warnings;
- common loop-architecture and AI execution contract checks;
- plan readiness coverage with no advisory findings;
- Prettier and `git diff --check`;
- repository-wide `npm run fitness` under Node `v22.23.2` and npm `10.9.9`.

The repository-wide agent-composition check reports no issue for the new
`execution-supervision` package. It still reports five pre-existing issues on
the selected base: two in `active-work-change-impact` and three in
`session-handoff-resume`. They are outside this new-file-only allowlist and were
not modified.

Independent exact-commit acceptance and integration remain pending.
