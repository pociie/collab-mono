# Tool Surface Qualification And Doctor Roadmap

## Purpose

Turn recurring external-tool startup, readiness, acknowledgement, output,
completion, archive, and release ambiguity into one provider-neutral
qualification convention and one private engineering diagnostic tool.

This is a successor to the Orca orchestration execution adoption pilot. It
preserves that pilot's failed and unknown observations. It does not retry the
runtime probe, activate an adapter, grant provider authority, or make runtime
execution part of repository acceptance.

## Structural Decision

- Purpose: `design + implement + validate`
- Effect: local repository mutation only
- Output: portable qualification contract, sanitized regression fixture,
  report-only internal CLI, and reusable skill routing
- Temporal shape: bounded `multi_phase`
- Contribution shape: one writer in the selected isolated worktree
- Selected six-mode workflow: `loop`
- Agent architecture: single owner; no Orca DAG or parallel source writer
- Reason: the subject of the work is lifecycle capability qualification, and
  the previous live probe left readiness and completion stages unproven
- Authority effect: `none`

## Phase Order

| Order | Phase                                                                                                        | Outcome                                                                                         | Successor gate                                                 |
| ----- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 1     | [Qualification boundary and documentation convention](phases/10-qualification-boundary-and-documentation.md) | external/common/internal boundaries and the provider qualification template are explicit        | required sections and authority exclusions are reviewable      |
| 2     | [Portable qualification contract](phases/20-portable-qualification-contract.md)                              | closed schema, semantic checker, adversarial tests, and the failed Orca fixture                 | unknown is never promoted and release is distinct from archive |
| 3     | [Report-only tool surface doctor](phases/30-report-only-tool-surface-doctor.md)                              | private hexagonal CLI evaluates qualification records and performs bounded sanitized inspection | package checks and fixture evaluation pass                     |
| 4     | [Skill integration and adoption validation](phases/40-skill-integration-and-adoption-validation.md)          | generic skill and Orca-specific routing use the tool before activation                          | skill, docs, architecture, and repository checks pass          |

The roadmap orders work only. Mutable execution state and provider observations
remain outside `docs/plan/**`.

## Cross-Phase Invariants

1. Common loop architecture owns intent, authority separation, evidence
   semantics, stage vocabulary, and normalized failure categories.
2. A provider adapter owns exact CLI/API/MCP syntax, version matching,
   provider-specific detail codes, authentication, retry, and target mapping.
3. An internal engineering tool may observe and classify those surfaces but
   cannot grant provider, repository, phase, approval, acceptance, integration,
   or settlement authority.
4. Every lifecycle stage is `verified`, `failed`, `unknown`, or
   `not_applicable`; absence of evidence is never success.
5. Coordinator stop, provider failure, output absence, completion absence,
   archive absence, and resource release remain separate observations.
6. Raw prompts, transcripts, private reasoning, secrets, absolute local paths,
   and runtime handles are forbidden from portable qualification artifacts.
7. Live probe or provider mutation is outside this plan. The CLI's inspection
   surface is bounded and read-only.

## Completion Contract

This plan completes when the documentation convention, qualification contract,
failed-pilot fixture, internal CLI, and skill routing are implemented and their
focused checks pass. Root typecheck and architecture fitness are required
because the new tool is registered as an `apps/tools/**` workspace.

Completion does not qualify the Orca adapter. The failed fixture must continue
to evaluate as closed-unsuccessful or incomplete according to its evidence,
with `rootCauseStatus: unproven` and no inferred provider failure.

## Rollback And Replan

The code and skill may be removed independently while retaining the problem
report and sanitized fixture. A repeated unchanged provider blocker, schema
ambiguity, or ownership conflict stops equivalent work and selects a revised
plan. Runtime activation, a new smoke probe, provider configuration mutation,
or adapter promotion requires a separate admission decision.
