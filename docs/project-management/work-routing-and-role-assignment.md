# Work Routing And Role Assignment

## Routing Outcome

Every executable work item has one primary Domain Team, one Work Category, one
primary Delivery DRI, category-appropriate roles, and the smallest current team
knowledge context needed to explain the assignment.

## Admission Mode

Routing has two modes and the invocation boundary is exact:

| Mode                | Entry                                                  | Team behavior                                                           | Runtime behavior                         |
| ------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------- | ---------------------------------------- |
| `automatic_routing` | explicit `/task-assignment` or `$task-assignment` only | requested team or one unambiguous source-backed routing-cue candidate   | may return `execute_now`; start manually |
| `requester_owned`   | every other request, command string, or implicit match | requester and requester team; requester holds compatible required roles | no automatic Tasks or worker start       |

The explicit command is the user's authorization to run deterministic
assignment admission. It does not authorize provider mutation,
independent-review exceptions, integration, or effects. An unknown or tied
team candidate returns `ask_human` rather than choosing by confidence alone.

## Routing Procedure

1. State the beneficiary, bounded goal, terminal outcome, non-scope, and
   prohibited effects.
2. Read the module boundary map and candidate team knowledge homes. Outside an
   explicit task-assignment invocation, routing cues are search evidence and
   never redistribute work. Inside the explicit invocation, a unique cue score
   may select a candidate while a tie or no match stops for a human choice.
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

Use the deterministic
[Team Work Admission Contract](../../artifacts/agent-loop/work/issue-worktree-orchestration/team-work-admission/contract.md)
for the final admission decision. Do not duplicate its logic in an Issue form,
GitHub Action, webhook handler, or prompt.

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

For a non-command request, `@judangs` keeps Domain Steward, Delivery DRI,
Contributor, Product Decision Owner, Integration Owner, and Effect Owner only
when each role is applicable and compatible. Review Partner remains vacant for
an authored candidate. A missing required role or bounded capacity follows the
staffing-gap path; it is not silently waived.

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

Issue metadata does not dispatch Orca. `execute_now` only admits a manual local
start through the selected Run, Task, and worktree procedure. Orca completion
does not integrate Git. CI success does not provide independent review or
effect authority. GitHub webhook execution is intentionally absent from the
current operation.
