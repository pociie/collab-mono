# Runtime Loop And Agent Artifact Boundary: Solution Ledger

## Current Status

`resolved-for-repository-consumer-scope` on the selected repository baseline.
The target contracts remain report-only and do not activate runtime
enforcement, dispatch, promotion, public publication, source delivery, or
worktree retirement.

## Selected Design

```text
reusable knowledge + loop/agent inventory
  -> reuse-resolution
  -> reusable composition or validated gap
  -> dynamic loop/agent blueprint when needed
  -> mutable assignment in .collab/memory
  -> sanitized immutable output in .collab/artifacts
  -> validation + settlement
  -> composition improvement review
  -> retain task-specific | improve existing | report-only promotion candidate
```

The design keeps three roots distinct:

| Root                   | Owns                                                                                                            | Must not own                                                                            |
| ---------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `artifacts/**`         | reusable source-managed contracts, loops, profiles, skills, knowledge                                           | live worker IDs, current claims, one task's generated blueprint                         |
| `.collab/memory/**`    | mutable session, assignment, claims, decisions, recovery and projections                                        | reusable source or publication-ready output                                             |
| `.collab/artifacts/**` | sanitized, immutable, digest-bound generated blueprints, outputs, validation, settlement and improvement review | active state, secrets, raw prompts, transcripts, private reasoning, automatic authority |

## Problem Trace

| Problem     | Change owner                                                        | Verification                                                          | State    |
| ----------- | ------------------------------------------------------------------- | --------------------------------------------------------------------- | -------- |
| `P-RLA-001` | runtime artifact governance and bundle contract                     | bundle schema/checker and generated local bundle                      | resolved |
| `P-RLA-002` | dynamic-loop composition contract                                   | valid example plus negative fixtures                                  | resolved |
| `P-RLA-003` | dynamic loop/bundle classifications                                 | semantic checker invariants                                           | resolved |
| `P-RLA-004` | composition improvement review hook and bundle closure              | completed-bundle rejection without review                             | resolved |
| `P-RLA-005` | canonical agent source, project structure, generated-output fitness | `.agents` removed; canonical skill/provider metadata checked directly | resolved |
| `P-RLA-006` | bundle lifecycle and settlement fields                              | completion/settlement negative fixture                                | resolved |
| `P-RLA-007` | bundle execution trace and producer validation                      | detached-producer and branch/worktree mismatch fixtures               | resolved |

## Compatibility

- Existing `loop.yaml`, agent profiles, `dynamic-agent-blueprint/v1`, and
  `.collab/memory/**` records remain valid.
- New dynamic-loop and bundle contracts start report-only at version 1.
- Legacy `.collab.artifact/**` remains historical/compatibility evidence and is
  not silently migrated.
- `.agents/**` is retired. Task-assignment procedure and provider metadata are
  canonical under `artifacts/agents/**` and explicit invocation remains an
  `AGENTS.md` routing rule.

## Implementation And Validation History

- 2026-08-14: repository, Git branch history, Orca worktree projections,
  dynamic-agent, extraction, memory, prompt, and generated-output contracts
  inspected.
- 2026-08-14: shared-worktree preflight accepted one bounded writer with a
  clean checkout at the selected baseline.
- 2026-08-14: added reusable dynamic-loop designer and independent-validator
  profiles, removed `.agents/**`, and moved task-assignment validation to its
  canonical `artifacts/agents/**` source.
- 2026-08-14: dynamic-loop tests passed `4/4`, runtime-bundle tests passed
  `6/6`, agent composition accepted `33` profiles, and loop, knowledge,
  generated-boundary, human-resources/project-management, link, JSON, diff,
  and central repository fitness checks passed.
- 2026-08-14: materialized and validated the ignored local bundle
  `.collab/artifacts/runtime-loop-agent-artifacts/run-20260814-154700-kst/`
  at manifest digest
  `sha256:955d2a647432667c6b387ce0e1bbb84e9780809941c41d5f732ceea5926c9114`.
  It records one current-session reusable role binding, zero spawned workers,
  explicit workflow/branch/worktree/loop/assignment provenance, and a
  completed improvement review.

## Completion Boundary

Repository contract implementation and local materialization are complete. At
its captured revision, the generated bundle is `completed`, not `settled`: its
settlement record reports `pending_source_delivery` because the tracked
contribution was uncommitted and the originating session was active. A later
commit, push, pull request, review, integration, or cleanup is a separate
delivery receipt and does not rewrite the immutable bundle. Independent
acceptance, provider effects, and hard runtime adoption remain separate.
