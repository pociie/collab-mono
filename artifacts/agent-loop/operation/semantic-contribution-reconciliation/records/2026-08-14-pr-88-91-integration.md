# PR 88–91 Integration Batch Semantic Reconciliation

## Integration Candidate

- Record: `reconciliation:collab-mono:pr-88-91-batch:2026-08-14`
- Repository/base: `pociie/collab-mono@58168ba0b45ec100a6b75a4ab09ec75670a6de54`
- Candidate: `judangs/prompt-engineering-governance@ed14b5d0ab7674c5614557a12821fc3f084399f4`
- Pull request: #90, followed by bounded `integration -> main` promotion
- Integration owner: `judangs`
- Readiness: ready

## Contribution Matrix

| Contribution | Source                                     | Disposition                  | Target                                     | Validation                            |
| ------------ | ------------------------------------------ | ---------------------------- | ------------------------------------------ | ------------------------------------- |
| PR #88       | `2b7c20cc5a01ca4f16f1e92400c35ef5c42f57a7` | integrated exact             | `32f0881df563ec680aa262e46debbce2b9501a5d` | Woodpecker 156, 9/9                   |
| PR #91       | `53bd9cfb11e50f7a39c1a6ff057c725d0324aae7` | integrated exact through #88 | `982a51520f0514b6095459d305af743589de349a` | exact tree equality and local fitness |
| PR #89       | `ccdfe45300ff930f6976e826cc55683835312a63` | conflict-resolved union      | `b8f79bbf104d5d5f72c789e90ba5a2179ccea344` | Woodpecker 157, 9/9; Turbo 32/32      |
| PR #90       | `2694a81f42f0046577e11847551c256a1763197d` | conflict-resolved union      | `ed14b5d0ab7674c5614557a12821fc3f084399f4` | prompt 11/11; combined fitness        |

## Conflict Decisions

- Preserved both artifact/reference knowledge index families when #89 followed #88/#91.
- Preserved prompt-contract routing together with human-resources, project-management, and explicit task-assignment routing in `AGENTS.md`.
- Kept all new checks report-only; no runtime authority, provider mutation, or public package boundary was widened.

## Residual Risk

The repository has one eligible administrator and no non-author reviewer. Each merge therefore records the documented `operator_review_bypass`, exact commits, successful required statuses, zero unresolved threads, and local validation. Private GitHub Free cannot enforce the desired branch rules. The stale Issue #63 dirty worktree remains retained because it byte-matches already merged commit `5a8eabb81dba6695a10cc787cce3cfaac10252c4`.
