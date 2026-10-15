# Loop Architecture Prompt Authoring Hardening Roadmap

- Plan ID: `loop-architecture-prompt-authoring-hardening`
- Plan status: `active`
- Owner: `loop-prompting-end-to-end-owner`
- Selected base: `1bf67e8ca1b9806dce130796bc772c1d9a01a4e2`
- Active slice: `prompt-authoring-phase-10-contract-baseline`
- Canonical state namespace: `.collab/memory/loop-prompting-end-to-end/`
- Authority effect: `none`

## Objective

Strengthen prompt-driven use of the default AI execution-control Composition
without moving routing, authority, runtime, or prompt-assistance ownership into
the Composition. The delivered change must make a human request easier to
author, make its normalized `prompt-work-request/v2` form easier to inspect,
and make omission, conflict, staleness, correction, compound scope, adversarial
content, and unsafe-effect handling deterministically testable.

## Bound Operation

- Objective owner: `loop-prompting-end-to-end-owner`
- Source revision: `1bf67e8ca1b9806dce130796bc772c1d9a01a4e2`
- Primary reusable owner:
  `loop-architecture-composition:default-ai-execution-control`
- Execution mode: `loop`
- Contribution shape: one owner, ordered phases
- Prompt retention: runtime only; tracked examples contain references, not
  prompt bodies
- Authority effect: none

## Dependencies And Context Budget

- Source dependencies: the bound six-mode policy, `composition.json`, the v2
  work-request schema, the reusable-artifact operation contract, and the
  prompt-design quality contract.
- Blocked-until conditions: exact source revision, isolated write ownership,
  readable native owners, and privacy-preserving examples.
- Context budget: each phase may inspect only its named inputs and directly
  referenced native-owner contracts. Adjacent application code, other
  reusable-artifact families, and runtime-provider state are excluded.
- Tool readiness: Node, AJV 2020, Python, Prettier, the phase-plan checker, and
  the local-link checker must be callable before their dependent phase.

## Success Evidence

1. A user-facing authoring guide maps request language to native owners and
   `prompt-work-request/v2` fields without asking the user to select a mode,
   Workflow pattern, Agent Architecture, Agent Swarm, or worker count.
2. At least three schema-valid, reference-only v2 examples distinguish a
   smallest complete request from a bounded iterative request and the existing
   richer compatibility case.
3. One schema-valid evaluation suite covers all six modes plus missing,
   conflicting, stale, correction, compound, adversarial, unsafe, and
   delegated-one-owner boundaries.
4. The Composition checker validates every example and the suite's semantic
   invariants, including privacy, mode coverage, no blended mode, and no
   orchestration inference from delegation.
5. Prompt execution documentation reflects the current ten-stage Composition
   and v2 contracts.

These are completion criteria for the source candidate only. Independent
acceptance, integration, and worktree settlement remain separate evidence.

## Non-Scope

- application or runtime-adapter implementation;
- changes outside `artifacts/loop-architecture/**` except the selected plan and
  architecture documentation;
- changes to routing predicates, authority, admission, effect, acceptance, or
  settlement semantics;
- tracked raw prompt bodies, transcripts, private reasoning, credentials, or
  mutable runtime handles;
- edits to fan-in-only generated registries.

## Phase Order

1. [Phase 10 — Contract And Baseline](phases/10-contract-and-baseline.md)
2. [Phase 20 — Authoring Guide And Reference Examples](phases/20-authoring-guide-and-reference-examples.md)
3. [Phase 30 — Evaluation Suite And Checker](phases/30-evaluation-suite-and-checker.md)
4. [Phase 40 — Documentation Alignment And Validation](phases/40-documentation-alignment-and-validation.md)

Each phase has its own completion contract. This roadmap orders the phases but
does not record mutable phase state or authorize runtime effects.

## Validation Ladder

1. Validate each JSON example and suite against its schema.
2. Run prompt-authoring semantic and mutation checks.
3. Run Composition conformance and scoped link/format checks.
4. Run repository fitness and classify unrelated baseline failures separately.
5. Bind the final candidate commit/tree for independent acceptance and later
   integration.

## Retry Policy And Evidence Strategy

One changed failure fingerprint may receive at most two bounded corrections.
An unchanged fingerprint is not retried. Durable source, checker output, exact
candidate identity, independent acceptance, integration disposition, and
settlement receipt form the evidence ledger; mutable attempts and claims stay
under the canonical state namespace rather than this plan.

## Reassessment Triggers

Reassess from the earliest affected owner when the source revision, v2 schema,
six-mode policy, Composition stage list, privacy boundary, example checker,
or write ownership changes. Do not retry an unchanged claim conflict or
validation failure.

## Stop Conditions

Stop with the smallest preserved gap when a native owner becomes ambiguous,
the requested scope would require application changes, a prompt body would
need to be tracked, a fan-in-only file would need a non-integration writer, or
the checker cannot distinguish structural validity from factual acceptance.
