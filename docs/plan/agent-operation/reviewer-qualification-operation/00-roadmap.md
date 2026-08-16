# Reviewer Qualification Operation Roadmap

Document role: `selected_multi_phase_plan`.

## Objective

Turn reviewer qualification from profile declarations into observable,
digest-bound evidence. Separate reusable baseline competence, exact-assignment
execution, reviewer-pair independence, and external issuer authority so that
missing facts fail closed without fabricating eligibility or Phase 5
acceptance.

## Scope

Included: source research, representation-gap analysis, provider-neutral
schemas and pure evaluators, two report-only qualification exercises, actual
Task/Dispatch/runtime provenance where the execution surface supports it,
relationship and correlation evidence, and a Phase 5 handoff.

Excluded: six-mode transition, deployment/canary work, control activation,
`apps/components/core-domain/agent-runtime`, external policy adoption,
eligibility issuance, governance risk acceptance, and Phase 5 acceptance.

## Ordered Phases

1. [Phase 0 — Evidence and responsibility model](phases/phase-0-evidence-and-responsibility-model.md)
2. [Phase 1 — Qualification admission contract](phases/phase-1-qualification-admission-contract.md)
3. [Phase 2 — Report-only runtime exercises and handoff](phases/phase-2-runtime-exercises-and-handoff.md)
4. [Phase 3 — Independent finding remediation and evidence settlement](phases/phase-3-independent-finding-remediation-and-evidence-settlement.md)
5. [Phase 4 — Semantic uniqueness closure and final settlement](phases/phase-4-semantic-uniqueness-closure-and-final-settlement.md)

Every phase has its own execution contract. Mutable Run, Task, Dispatch,
runtime, assignment, and claim state remains under `.collab/memory/**`.
Sanitized immutable receipts may be published under a source-namespaced
`.collab/artifacts/**` bundle after settlement.

## Invariants

- A profile describes responsibility; it does not prove runtime identity,
  competence, assignment, method execution, independence, or authority.
- Baseline competence is reusable evidence only within its declared lens,
  catalog, method, validity, and invalidation envelope.
- Assignment observation binds one actual runtime, Task, Dispatch, instruction
  digest, candidate, methods, scenarios, and output.
- Safety and architecture are admitted as a pair only after distinct runtimes,
  non-conflicting relationships, and model/prompt/source/harness/dataset
  correlations are evidenced.
- Shared correlation is a retained limitation; unknown material correlation
  fails closed.
- A structurally ready packet means `ready_for_eligibility_issuance`, never
  eligibility, review acceptance, risk acceptance, integration, or activation.
- Only an externally owned, versioned, digest-bound policy and current
  owner-to-issuer delegation can establish issuer authority.
- Raw prompts, transcripts, private reasoning, credentials, and live provider
  handles never enter tracked contracts or settled artifacts.

## Validation Ladder

Run schema validation and focused unit tests first, then CLI fixtures,
knowledge fitness, loop registry checks, formatting, repository fitness,
independent implementation review, and worktree settlement.
