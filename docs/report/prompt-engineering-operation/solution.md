# Prompt Engineering Operation Solution Ledger

## Current Status

- Repository candidate: `validated and delivered for review`
- Consumer scope: reusable artifacts, generated loops, and dynamic-agent
  composition
- Control strength: deterministic local contract checks plus report-only
  workflow routing
- Runtime adoption: `pending separate owner decision`
- Independent acceptance: `pending pull-request review`
- Delivery target: draft PR [#90](https://github.com/pociie/collab-mono/pull/90) to `integration`

## Selected Design

The solution uses four layers:

1. reusable source-traceable method and limitation knowledge;
2. `prompt-engineering-contract/v1`, containing references and bounded control
   decisions rather than prompt text;
3. a standard-library checker with canonical and adversarial fixtures;
4. routing from AGENTS, loop planning/operation, and dynamic-agent composition.

The checker validates declared structure and deterministic invariants. It does
not judge prompt prose, infer competence, authorize effects, or prove runtime
behavior. Runtime-private material stays outside tracked artifacts.

## Alternatives Not Selected

- A prompt-template library was rejected for this slice because copied text
  would duplicate authority, age quickly, and encourage context growth.
- Automatic prompt optimization was rejected because no accepted dataset,
  snapshot, budget, or runtime promotion owner is selected.
- Runtime interception and hard enforcement were rejected because they require
  product/runtime changes and lifecycle evidence outside this plan.
- A single scalar quality score was rejected because authority, privacy,
  grounding, and critical safety failures are non-compensatory.

## Change Ledger

| Contract or file group                | Intended change                                                       | Enforcement                  |
| ------------------------------------- | --------------------------------------------------------------------- | ---------------------------- |
| reusable knowledge                    | method taxonomy, evidence, limits, composition, evaluation            | knowledge fitness and review |
| prompt engineering package            | schema, vocabulary, example, checker, adversarial tests               | deterministic local check    |
| dynamic-agent contract                | bind prompt contract after authority and projection resolution        | report-only routing          |
| loop skills and AGENTS                | discover contract for material generated instructions                 | process routing              |
| governance fitness                    | run the canonical example and adversarial tests on every fitness run  | strict central check         |
| architecture/knowledge/report indexes | make the new assets retrievable                                       | link and structure checks    |
| plan and reports                      | preserve execution contract, audit method, results, and residual risk | documentation governance     |

## Problem Traceability

| Problem        | Control                                                                 | Validation                            | Current disposition                 |
| -------------- | ----------------------------------------------------------------------- | ------------------------------------- | ----------------------------------- |
| `P-PROMPT-001` | ordered reference-only instruction layers and consumer contract         | canonical plus invalid-layer fixtures | resolved-for-consumer-scope         |
| `P-PROMPT-002` | method prerequisites, budgets, mitigations, and composition rules       | missing-prerequisite fixtures         | mitigated                           |
| `P-PROMPT-003` | wait/tool/revision/compaction budgets and repeated-fingerprint route    | unbounded-stop fixtures               | mitigated-for-contract-scope        |
| `P-PROMPT-004` | `authorityEffect: none`, external control refs, uncertain-effect reread | authority/effect fixtures             | mitigated                           |
| `P-PROMPT-005` | content-retention false invariants and evaluation provenance            | privacy/content-key fixtures          | resolved-for-tracked-artifact-scope |

## Compatibility And Migration

The package is additive and report-only. Existing dynamic-agent blueprints,
loop manifests, public package names, workspace references, and application
runtime behavior remain valid. Material consumers can adopt the new contract
by reference. Mandatory runtime enforcement requires a separately versioned
transition and migration plan.

## Validation Record

The following checks ran on the candidate tree:

| Check                             | Result                                                                                                                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| prompt contract canonical example | pass, 0 issues                                                                                                                                                                                   |
| prompt contract regression suite  | pass, 11 tests                                                                                                                                                                                   |
| artifact knowledge fitness        | pass, 25 indexed pages                                                                                                                                                                           |
| strict loop-architecture check    | pass, 0 issues and 0 warnings                                                                                                                                                                    |
| changed Markdown/JSON formatting  | pass with repository Prettier configuration                                                                                                                                                      |
| `git diff --check`                | pass                                                                                                                                                                                             |
| `npm run fitness`                 | pass; central governance now executes the new example and tests                                                                                                                                  |
| `npm run typecheck`               | environment-invalid: isolated worktree has no dependency tree, so TypeScript could not resolve Node, React, Vitest, Vite, Zod, Zustand, or workspace package types; no TypeScript source changed |

The first formatting attempt and first full-fitness attempt failed before
content checks because the isolated worktree had no local dependencies. The
final checks used the matching integration checkout dependency revision via
explicit executable and `NODE_PATH`/`PATH` selection; no dependencies were
installed, linked, or copied into the task worktree. The TypeScript compiler
does not use that CommonJS lookup for project module resolution, so its result
remains non-evidentiary rather than being misreported as a source failure.

## Implementation History

- 2026-08-14: completed source, repository, local-runtime, worktree, branch,
  and delivery preflight; created an isolated worktree at the accepted
  `origin/integration` commit.
- 2026-08-14: materialized the roadmap and single bounded phase; readiness
  analyzer found all contract signals and no advisory findings; coordinator
  recorded `ready` outside `docs/plan/**`.
- 2026-08-14: began reusable knowledge, report, contract, routing, and fixture
  implementation.
- 2026-08-14: corrected one syntax defect found by the first focused checker
  run and one line-boundary false positive found by knowledge fitness, then
  reran the invalidated checks successfully.
- 2026-08-14: integrated the canonical example and 11-test regression suite
  into central governance fitness; focused checks, formatting, knowledge,
  loop-architecture, and full fitness passed.
- 2026-08-14: worktree settlement returned `allow_current_writer`; the Git
  delivery check confirmed the exact accepted base, remote, head, and PR target
  with no issues. It retained a generic branch-prefix warning because the
  Orca-created `judangs/` branch differs from the default prefix list; the
  selected phase records the exact branch as its explicit override.
- 2026-08-14: committed and pushed the semantic candidate, then opened draft
  PR #90 against `integration`. Provider CI was pending at the delivery read.

## Expected Paths

- Normal: canonical example validates, all required methods have controls, and
  the checker returns zero issues.
- Rejected: content-bearing keys, permission widening, missing method
  prerequisites, unbounded retry/search/waits, incomplete evaluation, or
  privacy retention produce stable issue messages.
- Unknown: model quality, semantic truth, source applicability, tool success,
  or runtime adoption remains explicit and cannot be accepted by the checker.

## Rollback, Stop Conditions, And Residual Risk

Rollback removes workflow references to the candidate contract and marks it
non-current while preserving this evidence. Stop on repeated unchanged
validation failure, owner-contract drift, unresolved overlapping writes,
provider-runtime expansion, or prohibited content retention.

Residual risks include model/task variance, evaluator correlation, incomplete
runtime adoption, false positive or negative semantic judgments outside the
checker, and conflicts with predecessor PRs. The PR author cannot independently
accept the candidate.

## Delivery

- Semantic candidate commit: `147810ce385af4dcbf0ad554eb5b2260ed8946fe`
- Branch: `judangs/prompt-engineering-governance`
- Push remote: `origin`
- PR target: `integration`
- Pull request: [draft #90](https://github.com/pociie/collab-mono/pull/90)
- CI at delivery read: four required Woodpecker contexts pending
- Merge and activation: not authorized by this ledger
