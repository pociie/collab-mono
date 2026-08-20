# Successor Activation Contract

## Purpose

`successor-activation/v1` is the provider-neutral, report-only contract that
connects a completed objective to one explicitly selected successor and the
smallest reusable agent architecture capable of preparing it. It prevents a
generic continuation request, a dormant wake condition, a planned phase, or a
persona from silently becoming effect authority.

The contract is a routing and admission candidate. It does not collect data,
answer for a human, qualify or appoint an independent reviewer, freeze a live
writer, stage or commit source, push a branch, create a pull request, mutate a
provider, activate a runtime adapter, or promote a hard gate.

## Package Layout

```text
successor-activation-contract/
  README.md
  schemas/successor-activation.schema.json
  examples/successor-activation.example.json
  fixtures/
  scripts/check_successor_activation.cjs
  scripts/test_check_successor_activation.cjs
```

## Lifecycle

```text
completed objective and current manifest
  -> normalized continuation intent
  -> explicit-outcome and effect-authority classification
  -> dormant, selection-candidate, selected, or blocked-selected disposition
  -> reusable profile coverage and role-conflict check
  -> persona evidence and claim-ceiling check
  -> stage-specific admission and owning-agent handoff
  -> fresh owner/provider/canonical re-read after every effect
```

`generic_continue` and `inspect_status` can only produce `no_selection`. An
`explicit_outcome` may produce a `selection_candidate`; `selected` and
`blocked_selected` additionally require a new execution revision and exact
selection evidence. Each material effect is separately authorized. For Git
delivery, staging, commit, push, and pull-request creation are four distinct
effect gates.

## Persona Boundary

Persona is a communication and evidence-projection mechanism, not a simulated
human identity.

- `engineering_user_projection` may preserve declared preferences,
  accessibility needs, explanation style, task context, consent scope, expiry,
  and correction history.
- `synthetic_persona` may support adversarial or counterfactual testing only;
  its claim ceiling remains synthetic.
- `observed_self_pilot` requires an actual participant response, current
  consent, a session facilitator, and a managed or explicitly ephemeral record
  route. The facilitator may ask, randomize, record, and summarize; it may not
  answer for the participant.

No persona grants permission, expertise, reviewer independence, acceptance, or
effect authority.

## Reusable Architecture

The default pattern is a deterministic router followed by bounded handoffs:

1. `successor-activation-coordinator` classifies the request and produces the
   activation candidate.
2. Collection successors reuse the collection-readiness curator, custody
   verifier, human decision operation, self-pilot facilitator, and—only after
   an actual managed response—the effect-free self-pilot analysis/settlement
   curator.
3. Independent review successors reuse the eligibility issuer and distinct
   safety/architecture reviewers, followed by the acceptance owner.
4. Delivery successors reuse the worktree delivery owner and post-completion
   reconciliation operation.
5. Runtime, provider, and hard-gate successors require their own selected plan
   and effect owner; the coordinator cannot manufacture them.

Use a pipeline for ordered authority dependencies, generator-validator for a
persona projection or candidate finding, and bounded fan-out/fan-in only for
independent review lenses. Agent labels alone do not establish independence.

## Required Invariants

- dormant successors and wake conditions are never remaining work;
- a `planned` phase does not prove an unfinished or executed phase;
- external evidence raises a claim ceiling but is not required to complete a
  weaker requested scope;
- an exact freeze requires a selected consumer and settled zero-writer evidence;
- candidate writer, reviewer-eligibility issuer, independent reviewer, and
  acceptance owner are distinct bindings;
- persona evidence never substitutes for participant observation;
- an analysis/settlement curator remains conditional before an observed
  self-pilot and cannot answer for the participant, generalize across users,
  publish, accept, or create an external effect;
- collection requires consent, authority, validity, closed data-item scope, and
  managed or explicitly ephemeral custody;
- stage, commit, push, pull-request, runtime, provider, and hard-gate effects
  are separately authorized and re-read;
- every profile remains within its declared authority and non-authority.

## Validation

```sh
node artifacts/loop-architecture/package/successor-activation-contract/scripts/check_successor_activation.cjs \
  artifacts/loop-architecture/package/successor-activation-contract/examples/successor-activation.example.json
node --test \
  artifacts/loop-architecture/package/successor-activation-contract/scripts/test_check_successor_activation.cjs
```

The checker proves declared shape and deterministic cross-field invariants. It
cannot prove human consent, identity, comprehension, reviewer competence,
provider permission, storage existence, Git delivery, runtime safety, or
acceptance.

## Relationships

- [Completion And Successor Governance](../../core/completion-and-successor-governance.md)
- [Pre-Route Workflow Resolution](../../core/pre-route-workflow-resolution.md)
- [Dynamic Agent Composition Contract](../dynamic-agent-composition-contract/README.md)
- [Prompt Engineering Contract](../prompt-engineering-contract/README.md)
- [Human Decision Loop Contract](../human-decision-loop-contract/README.md)
- [Successor Activation Operation](../../../agent-loop/operation/successor-activation/successor-activation-governance-structure.md)

## Adoption

Version 1 is additive and report-only. Runtime enforcement requires observed
false-selection and missed-selection rates, provider parity, recovery tests,
independent validation, owner acceptance, and a separate promotion transition.
