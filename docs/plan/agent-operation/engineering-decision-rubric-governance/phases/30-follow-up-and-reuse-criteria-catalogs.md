# Phase 30: Follow-Up And Reuse Criteria Catalogs

- Phase ID: `phase-30-follow-up-and-reuse-criteria-catalogs`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/engineering-decision-rubric-governance/00-roadmap.md`
- Phase revision: `2`
- Owner: `engineering-rubric-catalog-owners`
- Predecessor phase: `phase-20-rubric-definition-assessment-and-ai-inference-contract`
- Successor phase: `phase-40-adversarial-metamorphic-and-representative-evaluation`
- Canonical state ref: `.collab/memory/engineering-decision-rubric-governance/phase-30/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Materialize framework catalogs for follow-up necessity, follow-up selection,
component reuse, and candidate validation, plus responsibility-specific
extensions and context-profile rules.

## Entry Gate

- Phase 20 contract is accepted, immutable, and settled;
- catalog owner, criterion IDs, quality lenses, decision outcomes, profile
  merge order, checker, and rollback are bound;
- current registered loop, agent, skill, hook, contract, and knowledge
  inventories are available.

## Inputs And Evidence

- accepted taxonomy and rubric contract;
- current routing, composition, extraction, fitness, reviewer, prompt, and
  knowledge catalogs;
- accepted and rejected component-reuse evidence;
- local Engineering Operating Model goals and scenarios.

## Owned Scope

- define framework mandatory, qualifying, comparative, and observational
  criteria;
- define closed outcomes for no follow-up, blockers, evidence gathering, HITL,
  registered reuse/composition, context candidate, ephemeral dynamic gap, task
  retention, improvement, retirement, and separate selection;
- define responsibility-specific criteria for every component class;
- define framework-to-context profile merge and narrowing rules;
- represent scoped criteria with an exact framework parent, scope, family,
  tier, component set, closed scenario, owner, evidence method, and explicit
  selection;
- prohibit a scoped criterion from crossing its parent family or scenario,
  increasing parent criticality, or turning a non-mandatory parent into a hard
  gate;
- extend the composition-improvement hook to consume an exact assessment.

## Non-Scope

- a six-mode label catalog, product policy, stakeholder response measures,
  runtime activation, direct source promotion, or context-specific acceptance.

## Allowed Task Kinds

- catalog and profile-rule authoring;
- existing-component coverage analysis;
- composition-improvement contract update;
- deterministic catalog consistency tests;
- one correction per changed criterion fingerprint.

## Execution Contract

For each criterion, bind decision type, component class, tier, kind, activation
signals, question, owner, required evidence and method, scenario form, named
anchors, unknown/conflict policy, blocker reasons, invalidation, and no-authority
effect. Compare registered reuse and composition before permitting a new or
dynamic candidate.

## Observation

Record criterion identity, owner, activation, evidence method, existing
coverage, duplicate or conflicting catalog entry, disposition effect,
context-extension boundary, and test coverage.

## Completion Contract

- every decision family has explicit mandatory, unknown, conflict, and
  no-change behavior;
- every component class has distinct stable-unit and misclassification cases;
- registered full coverage rejects new candidates and partial coverage requires
  composition before a residual dynamic gap;
- counts remain evidence floors rather than sufficient promotion proof;
- context profiles may narrow or add scoped criteria but cannot delete an
  activated framework hard gate;
- retirement or supersession is a reachable deterministic reuse disposition
  with its own existing-coverage state and regression case;
- composition review emits component-specific report-only dispositions;
- validation and settlement complete without runtime or promotion effects.

## Stop Conditions

Stop on duplicate criterion meaning, missing owner, implicit threshold,
automatic promotion, missing no-change alternative, dynamic self-promotion,
or a catalog change that silently redefines an accepted consumer.

## HITL Conditions

Require the named owner for disputed criterion semantics, risk tolerance,
stakeholder priority, compatibility exception, or a breaking profile merge.

## Worker Settlement

Do not transition while catalog, hook, checker, inventory, review, or evidence
publication remains pending, unknown, dirty, or divergent.

## Validation

Run catalog schema/consistency tests, component responsibility coverage,
composition-improvement, prompt-contract, phase-plan, link, scope, and
`git diff --check` validation.

## Retry And Replan

Permit one correction per changed criterion or owner fingerprint. Two identical
rejections close correction; three phase rejections require replan or HITL.

## Blocked External Policy

Record unavailable component inventories, owners, or accepted evidence with a
limitation and wake condition. Do not infer empty coverage from incomplete
discovery.

## Transition And Successor

Make Phase 40 ready only from immutable catalogs, profile rules, hook contract,
and complete deterministic consistency evidence. No context plan is selected.

## Rollback

Return to the accepted rubric contract, supersede the rejected catalog, and
preserve duplicate/conflicting entries as regression evidence.

## Evidence

Evidence includes catalog and hook digests, criterion/component coverage,
existing-alternative matrix, conflicts, tests, transition, and settlement.

## Outputs

- follow-up, reuse, validation, and profile-rule catalogs;
- component-aware composition-improvement contract candidate;
- Phase 30 transition or typed blocker.
