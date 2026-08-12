# Agent Knowledge-role Architecture Validation And Adoption Record

## Decision

- Plan ID: `agent-knowledge-role-architecture`
- Observed: `2026-08-12`
- Baseline: `08add5043c2c1e9298cef1cb9860697d79d813ec`
- Adoption decision: `accepted-with-limitations`
- Control strength: `report_only`
- Authority effect: `none`

The candidate is accepted as a source-managed report-only architecture for
agent Knowledge Projection binding and dynamic-agent blueprinting. It is not
accepted as proof of runtime agent quality or as a hard dispatch gate.

## Implemented Architecture

### Reusable knowledge

`knowledge:operation:agent-role-persona-dynamic-composition` records the
separation of responsibility, authority, non-authority, persona, instructions,
knowledge use, decision policy, capability, validation, and lifecycle. It maps
claims to accessible primary sources and records the user-requested WikiDocs
page as unavailable rather than inventing its contents.

### Framework governance and contracts

- Agent Knowledge-role Governance defines registered-profile coverage,
  Projection binding, instruction assembly, tradeoff, dynamic synthesis,
  runtime placement, validation, expiry, and promotion rules.
- Agent role profiles and composition bindings carry additive persona,
  instruction, knowledge-use, decision-policy, validation, and dynamic reuse
  refs without changing existing authority modes.
- `dynamic-agent-blueprint/v1` records a coverage gap, inherited ceiling,
  effective narrowed authority, persona, instruction source chain, Projection,
  tradeoffs, capability, output, independent validator, lifecycle, provenance,
  and canonical digest.

### Project agents

- `knowledge-projection-curator` produces a bounded Projection binding report.
- `dynamic-agent-composition-designer` recommends a blueprint but cannot
  dispatch, accept, promote, or create authority.
- `knowledge-role-validator` independently validates an immutable blueprint and
  cannot repair or self-approve it.
- Stable source-managed instructions define the operating procedures; runtime
  objectives and assignments remain under `.collab/memory/**`.

### Operating loop

Issue-worktree orchestration v4 now performs Projection binding and registered
profile coverage before dynamic synthesis. An uncovered responsibility follows
designer -> independent validator -> private ephemeral assignment. The loop
prohibits ad hoc prompt-only agents, new authority modes, self-validation,
automatic promotion, and whole-store loading.

## Deterministic Validation

The final candidate passed:

- artifact knowledge and strict Markdown link fitness;
- phase-plan document validation;
- dynamic blueprint example, canonical digest, and four tests including
  authority-expansion and self-validation negatives;
- project agent composition consistency;
- loop package, registry, and strict architecture checks;
- issue intake, bounded lane, and post-completion focused tests;
- central repository fitness, typecheck, formatting, and diff checks.

Focused results were: dynamic contract `4/4`, legacy knowledge contract
`52/52`, issue intake `13/13`, bounded lane planner `9/9`, bounded lane schema
fixtures passed, and post-completion router `24/24`. `npm run fitness` passed.

The first `npm run typecheck` exposed missing untracked declaration outputs for
`@collab/app-admin` and `@collab/app-board` in the fresh child worktree. Both
package builds passed; the unchanged typecheck then passed. Generated build
outputs remain ignored and are not part of this candidate. Dependency setup
reported the repository's existing Node/npm engine mismatch (running Node 26 /
npm 11 versus declared Node 22 / npm 10) and audit inventory; neither altered
source or validation acceptance.

Exact final candidate and settlement digests are retained in private phase
completion evidence after the tree is frozen.

## What Is Proven

- Source placement and links are coherent.
- Existing profiles remain readable and all project profiles map to one
  responsibility/authority entry.
- The schema and checker deterministically reject selected authority expansion
  and self-validation cases.
- The example's integrity digest is canonical and stable across object-key
  order.
- One real loop expresses when the new roles and contract are selected.

## What Is Not Proven

- The WikiDocs page content was not accessible or used.
- A real model, retriever, tokenizer, vector store, or provider adapter was not
  executed.
- Registered-profile coverage, semantic truth, prompt-injection resistance,
  context sufficiency, or task success cannot be proven by the schema.
- No latency, token, cost, routing-accuracy, escalation-quality, or reuse-value
  measurements exist yet.
- Report-only profiles and checks are not hard authorization or acceptance
  gates.

## Runtime Pilot Follow-up

Before stronger adoption, run distinct low-, moderate-, and high-risk tasks and
measure:

1. registered-profile coverage false positives and false negatives;
2. protected-claim omission and context sufficiency;
3. instruction-lineage and retrieved-instruction violations;
4. authority-expansion attempts and correct escalations;
5. independent-validator agreement with authorized owners;
6. latency, context size, model/tool cost, and coordination overhead;
7. dynamic instance expiry and absence of accidental reuse;
8. repeated responsibility/output stability before any promotion proposal.

Promotion requires owner acceptance, false-positive review, migration,
rollback, and a separate lifecycle transition. One successful pilot is
insufficient.

## Rollback

Remove the v4 loop policy/bindings, the three report-only profiles, and the
dynamic contract registration; then supersede the new reusable knowledge and
governance pages. Preserve predecessor Projection contracts and all runtime or
validation evidence. Do not rewrite existing profile meanings or accepted
history.
