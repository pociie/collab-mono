# Work Coordination Assurance Agent Authority Implementation Plan

Document role: `bounded_phase_4_correction_plan`.

Status: `implementation-complete-awaiting-independent-verification`.

Selected phase contract:
[Phase 4 — Promotion Evidence Implementation](./phases/phase-4-promotion-evidence-implementation.md).

This plan does not create another operational phase or select the control
activation roadmap. It is the single bounded correction selected by the user to
make the Phase 4 assurance roles executable through project agent profiles while
preserving external roots of authority.

## Outcome

Represent independent knowledge verification, reviewer qualification issuance,
safety and architecture review, and bounded governance delegation as distinct
agent responsibilities with digest-bound authority and runtime receipts. Orca
may coordinate the DAG and verify decision gates, but worker completion,
terminal identity, agent labels and repository-local policy text remain
non-authoritative.

## Exact Baseline And Worktree

- predecessor candidate: `60ca683ebdb379fa5eeaa65bc89b932fbd01ba4f`;
- predecessor tree: `dc25bb8162b3a26b4cb8f8f6972ca9c4ae77bab6`;
- work branch: `judangs/work-coordination-agent-authority`;
- execution worktree: isolated child
  `work-coordination-agent-authority`;
- preflight decision: `allow_single_writer`;
- integration and external delivery: excluded until independent acceptance.

## Owned Scope

- `artifacts/agents/assurance/**` reusable profiles and policies;
- project agent authority map and framework responsibility/binding vocabulary;
- reusable knowledge for agent identity, qualification and delegated risk;
- one provider-neutral assurance-agent-authority contract, schema, checker,
  fixtures and focused tests;
- Phase 4 roadmap/report traceability.

`apps/components/core-domain/agent-runtime`, Six-mode transition, canary or
release rollout, GitHub ruleset mutation, credentials, push and pull-request
delivery are outside this plan.

## Responsibility And Authority Model

1. `independent-knowledge-verifier` validates exact knowledge, source, policy
   and candidate digests without source mutation.
2. `reviewer-eligibility-issuer` evaluates reviewer competence and relation
   evidence under a separately approved qualification policy; it does not
   perform the review.
3. distinct `safety-assurance-reviewer` and
   `architecture-assurance-reviewer` roles consume valid eligibility receipts
   and emit exact-candidate recommendations.
4. `bounded-governance-delegate` may prepare or, only with a current external
   delegation, accept risk within `report_only + shadow + fail_open`.
5. `work-orchestration-coordinator` routes Tasks and verifies receipts; its
   authority remains `coordination_only`, and `worker_done` has no acceptance
   effect.

Reusable role and policy definitions live in `artifacts/agents`. Named durable
people/team stewardship remains in `docs/human-resources`; live assignments and
claims remain in `.collab/memory`; sanitized immutable receipts remain in
`.collab/artifacts`.

## Implementation Sequence

1. Publish source-backed knowledge and this execution plan.
2. Add the assurance agent package and register report-only authority modes.
3. Extend composition/profile contracts with qualification and delegation
   evidence without making them provider bindings.
4. Implement a pure admission checker that fails closed on self-verification,
   self-issuance, candidate mutation, shared/unknown undisclosed correlation,
   stale authority, missing external delegation, reviewer reuse or
   stronger-than-delegated control profiles.
5. Add synthetic accepted and adversarial fixtures plus orchestration-DAG
   guidance.
6. Run focused, loop, knowledge, formatting and repository fitness checks.
7. Freeze one candidate commit and runtime evidence packet; do not fabricate
   independent verification or governance acceptance.

## Implementation Record

- five reusable assurance profiles and their authority/policy references are
  registered in the project authority map;
- qualification issuance and bounded risk acceptance are explicit report-only
  responsibility and authority modes;
- the provider-neutral admission schema, pure evaluator, CLI and synthetic
  example are implemented;
- 15 focused tests cover exact binding, self-conflict, source mutation,
  reviewer reuse, stale authority, correlation, orchestration non-authority and
  delegation-envelope failures;
- strict package, loop architecture, knowledge, agent-composition and repository
  fitness checks pass;
- actual independent knowledge verification, eligibility issuance, safety and
  architecture review, and governance acceptance remain external successor
  evidence and are not claimed by this implementation owner.

## Completion Contract

- every required role resolves through the authority map to a profile and named
  output contract;
- qualification issuance and bounded risk delegation are explicit framework
  responsibilities, remain report-only candidates and require external policy
  evidence;
- the checker proves that coordinator or worker completion cannot substitute
  for verification, eligibility, review or governance decisions;
- negative fixtures cover every non-compensatory independence and authority
  failure;
- strict loop/package/knowledge/repository validation passes;
- the committed candidate remains blocked at independent knowledge verification
  until a separate agent produces a current exact-candidate receipt.

## Stop, Replan And Rollback

Stop on another writer, target or authority-policy drift, a profile that embeds
live identities, a repository-local policy treated as its own root of trust, or
an automatic envelope above `report_only + shadow + fail_open`. Rollback is one
revertable phase-atomic commit; existing `60ca683e` remains the preserved
predecessor. Rejection keeps Phase 4 selected and creates at most one bounded
correction for a changed finding fingerprint.

## Validation

```sh
python3 -m unittest discover \
  -s artifacts/loop-architecture/package/assurance-agent-authority-contract/scripts \
  -p 'test_*.py'
python3 artifacts/loop-architecture/scripts/check_loop_package.py \
  artifacts/loop-architecture/package/assurance-agent-authority-contract --strict
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py --strict
node governance/documentation/artifact-knowledge-fitness.mjs
node artifacts/loop-architecture/scripts/check_agent_composition.cjs
npm run fitness
git diff --check
```
