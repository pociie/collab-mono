# Loop Plan Document Template

This is a bundled reference of the plan-execution-readiness document Loop.

Use this template when writing a repeatable loop plan. A loop plan should let another Codex continue the work from current repository evidence without relying on prior conversation.

## Recommended Outline

1. Title
2. Purpose
3. Source Documents And Skills
4. Module Role
5. Non-Responsibilities
6. Current Pressure
7. Target State
8. Capability Or Collaboration Classification
9. Contract Placement And Ownership
10. Refactor Rules
11. Agent Workflow Architecture, when the plan needs agent roles, parallel work,
    or explicit improvement dimensions
12. Phase Plan
13. Slice Rules
14. Stop Conditions
15. Validation Commands
16. Plan Generation And Execution Readiness
17. Source Control And Delivery
18. Governance And Fitness Rules
19. Completion Criteria

## Section Guidance

Purpose:

- State what loop the plan governs.
- State what behavior, public contract, or architecture rule must be preserved.

Source Documents And Skills:

- Link local plan documents, skill documents, and source files that were inspected.
- Prefer direct evidence over conversation memory.

Module Role:

- Describe what the module owns in external use-case language.
- Avoid describing the module as a list of current files.

Non-Responsibilities:

- List what the module must not own.
- Call out forbidden cross-module dependencies and orchestration leakage.

Current Pressure:

- Describe the structural or behavioral problem from current files.
- Separate symptoms from the underlying collaboration problem.

Target State:

- Describe the desired collaboration and public boundary.
- Include expected directory shape only when it protects the collaboration.

Capability Or Collaboration Classification:

- Classify by external capability, domain collaboration, application capability, governance concern, or validation loop.
- Avoid mapping one current class to one plan item unless the class already represents the capability.

Contract Placement And Ownership:

- Identify reusable values that belong to the module's domain language, such as refs, value objects, snapshots, records, views, decisions, or settlements.
- Identify inbound command/result shapes that belong to application ports because they represent an exposed use-case capability.
- Identify outbound request/result shapes that belong to application ports because they describe adapter collaboration.
- Identify external feature concepts that must be imported from explicit public surfaces rather than redefined locally.
- Name forbidden neutral shared-contract directories, barrel aliases, or type warehouses that would hide ownership.
- Include search evidence or planned search checks for these boundaries.

Refactor Rules:

- State whether the work is behavior-preserving.
- Identify public facades, inbound ports, read models, and composition boundaries that must remain stable.
- State how domain logic, policies, factories, and application use cases should cooperate.

Agent Workflow Architecture:

- Use this section when the work asks for agent architecture, parallel
  execution, root-cause discovery, or token/speed/quality improvement.
- Record work purpose, high-level AI execution mode, capability requests,
  evidence tier, policy refs, unresolved outcome, and execution surface as
  separate fields. None of these fields grants authority.
- Extract phase candidates from current evidence before assigning roles.
- Select architecture patterns from evidence signals, not phase names.
- Define role output contracts so each agent has a distinct responsibility.
- Add an agent composition table with binding id, responsibility class, source
  layer/profile, activation, authority mode, outcome/output, parent, validator,
  decision and non-authority scopes, delegation, commit boundary and escalation.
- Name the coordinator mode and integration owner. User agent settings may
  select a provider or narrow authority, but cannot widen project policy.
- List product direction, security, data migration, destructive operation and
  other required human or orchestrator gates.
- Define fan-out, fan-in, aggregation, disagreement, and final synthesis rules.
- State the improvement targets that matter for this plan: root-cause
  discovery, token use, speed, quality, governance safety, or reusability.
- Keep workflow findings report-only unless lifecycle hardening promotes a hard
  gate.
- Use
  [pre-route-workflow-plan-section.md](pre-route-workflow-plan-section.md) for
  the detailed section template.

Model Cost Policy for model-backed phases:

- Record workload facts, role bounds, quality class, reasoning effort, service
  class, provider catalog ref, price snapshot ref, and cost envelope.
- Define required usage observations, expected cost-per-success metric, one
  bounded escalation, direct human-input conditions, and rollback behavior.
- Keep mode, role, model selection, capability authority, and spending approval
  as separate decisions. Do not create a separate readiness document for this
  block.

Phase Plan:

- Each phase should have intent, work, risk, stop conditions, and validation.
- Prefer small slices that can be reviewed independently.

Slice Rules:

- Keep file moves separate from semantic changes when practical.
- Add compatibility wrappers only when required by public contracts.
- Remove wrappers once all imports are migrated and validation passes.

Stop Conditions:

- Stop and propose a model change if a public contract must change.
- Stop if the work requires a new bounded context not represented in the plan.
- Stop if a feature dependency crosses module ownership.
- Stop if behavior cannot be preserved without changing the target model.
- Stop if tests reveal an existing behavior that conflicts with the proposed collaboration.

Validation Commands:

- Include focused tests for the changed slice.
- Include typecheck or build commands for affected packages.
- Include full test or e2e commands when the blast radius crosses module boundaries.
- Include fitness checks when structural governance is part of the plan.

Plan Generation And Execution Readiness:

- Keep a newly written or revised plan in `draft_pending_readiness` until its
  document checks and readiness review complete.
- Record document role, generation evidence refs, document-validation refs,
  readiness revision cycle, and prior review ref.
- Run the report-only readiness analyzer after the plan is materialized.
- Record whether the fast or full review path was selected and why.
- Link the latest readiness artifact and decision from the plan or active work
  order.
- Enable only the active slice accepted by `ready` or
  `ready_with_warnings`.
- For `rescope`, update the plan, rerun document validation and the analyzer,
  and repeat readiness review.
- For `blocked`, record the condition required before another review.

Source Control And Delivery:

- Name the expected remote base branch when it is not `origin/main`.
- Prefer a dedicated worktree for parallel or long-running slice work.
- State whether commits should be separated by phase, slice, or validation boundary.
- Require push and pull request creation when a slice is ready for review.
- Require pull request evidence: plan refs, changed artifacts, validation, compatibility status, and residual risk.

Governance And Fitness Rules:

- Define import boundaries.
- Define allowed root-level files and public facades.
- Define forbidden internal imports.
- Define forbidden shared-contract folders or alias-only port barrels when ownership must stay explicit.
- Define directory-depth or layer rules when structure must remain stable.

Completion Criteria:

- Tie completion to evidence: passing commands, removed forbidden imports, updated public facades, or documented stop condition.
- Avoid saying the loop is complete only because the plan was written.

## Capability Classification Questions

- What external capability does this plan protect?
- Which module owns this capability?
- Which module must not own this capability?
- Which public contracts must remain stable?
- Which domain collaboration or application capability is being strengthened?
- What current files are symptoms, and what underlying collaboration do they represent?
- What validation proves the loop can continue safely?
- Which workflow architecture pattern exposes root causes better than a simple
  linear loop?
- Which work can run in parallel, and what fan-in contract synthesizes it?
- Which token, speed, quality, or governance target is improved by the selected
  agent architecture?
- Which source-control base, branch, commit, push, and pull request evidence prove the slice is reviewable?
- Which delivery adapter resolves each primary, nested, context-defined, or
  inferred architecture, and who owns aggregation, commit, recovery, and final
  reporting?

## Phase Item Pattern

````markdown
### Phase N. <Capability Or Collaboration>

Intent:

- ...

Work:

1. ...
2. ...

Risk:

- ...

Stop if:

- ...

Validation:

```sh
npm --prefix <package> run typecheck
npm --prefix <package> test -- <focused-tests>
npm --prefix <package> test
npm run fitness
```
````

## Branch Operation Contract Section

```markdown
## Branch Operation Contract

- Base branch: `origin/main`
- Work branch: `<prefix>/<task-slug>`
- Source-control mode: `new_worktree_from_remote_base` | `continue_current_branch`
- Worktree policy: use a dedicated worktree for parallel or long-running work
- Branch scope: one bounded slice only
- PR target: `main`
- Update policy: merge `origin/main` into a published branch; do not rebase without explicit approval
- Commit policy: split by reviewable meaning
- Required checks: Woodpecker PR checks, loop validation, affected package checks
- PR evidence: plan refs, changed artifacts, validation commands, compatibility status, residual risk
- Merge policy: PR merge only; no direct push to `main`
- Post-merge: verify main smoke/deploy status and clean temporary resources
```

Plans that may edit files, create commits, push, or open a pull request should
include this section before implementation begins.

## Plan Generation And Execution Readiness Section

```markdown
## Plan Generation And Execution Readiness

- Plan status: `draft_pending_readiness` | `ready` | `ready_with_warnings` | `rescope` | `blocked`
- Document role: roadmap | execution_plan | work_order | proposal | checklist | other
- Generation evidence refs:
- Document-validation refs:
- Readiness analyzer ref:
- Review path: fast | full
- Revision cycle:
- Prior readiness review ref:
- Latest readiness review ref:
- Accepted active slice:
- Warning owners and containment:
- Blocker or re-review trigger:
```

Plan generation writes the draft and fills the handoff fields. Readiness review
owns the decision and review artifact. Do not set `ready` merely because the
plan exists or document formatting passes.

## Plan Quality Checklist

- Does the plan start from module role and external use cases?
- Does it separate current symptoms from target collaboration?
- Does it preserve public contracts?
- Does it say where reusable contracts, domain values, and adapter collaboration shapes belong?
- Does each phase have validation?
- Does the materialized plan hand off to readiness review and link its latest
  accepted review artifact before execution?
- Do `rescope` and `blocked` route back to revision or stop instead of enabling
  implementation?
- Does agent architecture, when present, have evidence-based pattern selection,
  distinct output contracts, fan-in rules, and improvement metrics?
- Does each model-backed phase carry a bounded model-cost policy with versioned
  pricing, usage observations, escalation/HITL, and rollback rules?
- Are stop conditions explicit?
- Are governance rules included when structural consistency is requested?
- Is the branch operation contract clear enough for another worker to continue,
  validate, push, and review?
- Could another Codex continue from this document without prior conversation?
