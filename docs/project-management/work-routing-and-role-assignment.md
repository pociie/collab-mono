# Work Routing And Role Assignment

## Routing Outcome

Every executable work item has one primary Domain Team, one Work Category, one
primary Delivery DRI, category-appropriate roles, and the smallest current team
knowledge context needed to explain the assignment.

## Routing Procedure

1. State the beneficiary, bounded goal, terminal outcome, non-scope, and
   prohibited effects.
2. Read the module boundary map and candidate team knowledge homes. Routing cues
   are search evidence, not deterministic ownership.
3. Propose one primary team whose language, invariant, or public contract owns
   the terminal outcome. Record other candidates as affected teams.
4. Choose the Work Category by terminal evidence: discovery, decision, plan,
   implementation, validation, integration, operation, or recovery.
5. Apply the category-role matrix and effect/integration conditions.
6. Resolve bootstrap candidates from the human-resources registry, then bind
   actual roles explicitly in the GitHub Issue/Project/PR.
7. When more than one team contributes meaning, compose a team knowledge
   mediation record before execution.
8. Set Role Readiness. Only Ready or a current approved Exception may enter an
   Iteration.
9. Freeze exact base, paths, semantic domains, validation, stop conditions, and
   settlement before Orca dispatch or source writing.

## Bootstrap Assignment Policy

The current GitHub Organization member is `@judangs`.

- Every team has bootstrap Domain Steward `@judangs`.
- A selected Issue may assign primary Delivery DRI `@judangs`.
- Product Decision Owner, Integration Owner, and Effect Owner use `@judangs`
  only when the exact decision/delivery/effect requires and records the role.
- The accountable human contributor may be `@judangs`; Codex remains a runtime
  executor referenced through Orca/Git evidence.
- Review Partner remains vacant when `@judangs` authored the exact candidate.

Do not globally assign all open Issues merely because only one person exists.
Assignee means accountable work ownership, not a staffing placeholder.

## Category Role Gate

Use the matrix in the Domain Team operating model. In the one-member bootstrap:

- `Discover and frame` can be Ready when DRI, Steward, Contributor, and Product
  Decision Owner are explicitly bound.
- `Plan and coordinate` can be Ready when no conditional review/integration/
  effect requirement applies and all present conditions are bound.
- Categories requiring independent review remain Partial/Blocked or use an
  explicit scoped/expiring exception. Automated checks do not become approval.

## GitHub Projection

- Primary team: Project `Domain Team`
- Category: Project `Work Category`
- Role completeness: Project `Role Readiness`
- Delivery DRI: primary Issue assignee
- Contributor: Issue/PR author, co-author, and contribution evidence
- Other roles: Project text fields plus Issue/PR contract
- Schedule: Iteration, Target Date, Estimate

The Project adapter may expose fields and report drift. It must not infer or
bulk-assign role values, priority, readiness, estimate, or schedule.

## Orca And Git Binding

After GitHub produces an executable handoff, bind these refs without flattening
their state:

```text
Issue / Project item
  -> selected plan and phase
  -> Orca assignment and exact worktree
  -> Git branch and immutable candidate commit/tree
  -> pull request and exact-current-head review
  -> integration/effect/settlement receipts
```

Issue metadata does not dispatch Orca. Orca completion does not integrate Git.
CI success does not provide independent review or effect authority.
