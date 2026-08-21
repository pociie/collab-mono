# Loop Documentation Information-Architecture Review

## Review Status

`changes_required_before_integration`

This is an author-run, report-only architecture review. It identifies the
corrections implemented by the accompanying plan but cannot independently
accept them.

## Findings

| Id      | Severity | Finding                                                                                                                                                                   | Required correction                                                                            |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| DSI-001 | high     | Root navigation combines a directory tour, two long reading orders, and operating guidance in one 597-line entry point.                                                   | Replace the default path with compact intent routes and generated deeper views.                |
| DSI-002 | high     | The flat registry lists reusable entry points without lifecycle, authority, audience, disclosure, or canonical-owner metadata.                                            | Add an exact machine-readable surface projection and lifecycle view.                           |
| DSI-003 | high     | Package standards prohibit current state in reusable entry documents, while the research README exposes current improvement and review evidence as guaranteed references. | Classify candidate evidence separately and remove it from default guaranteed context.          |
| DSI-004 | high     | Six workflow patterns are executable in schema/tests, but only fan-out/fan-in has a committed full example.                                                               | Add one checked example per canonical pattern and a comparison index.                          |
| DSI-005 | high     | Research guidance materializes lanes before selecting a workflow shape.                                                                                                   | Analyze dependency and independence, select a pattern, then materialize pattern-specific work. |
| DSI-006 | medium   | Common prose uses `fan-in` both as one topology and as a synonym for general aggregation.                                                                                 | Reserve `fan-in` for the pattern and use neutral common vocabulary.                            |
| DSI-007 | medium   | Machine test coverage is broader than human-discoverable example coverage.                                                                                                | Make representation parity a deterministic fitness invariant.                                  |
| DSI-008 | medium   | Current-state exclusion has no replacement current-state view, causing status to leak back into package references.                                                       | Provide lifecycle/candidate projections without turning them into authority.                   |
| DSI-009 | medium   | Selection, execution, observation, and delivery are split across roots without a compact lifecycle route.                                                                 | Add intent routes with exact owner and next-contract refs.                                     |
| DSI-010 | medium   | Registration and link checks detect structural drift but not role, lifecycle, default-context, or canonical-owner conflicts.                                              | Add report-only semantic-structure checks with adversarial fixtures.                           |

## Architectural Decision

Keep existing owner boundaries. Context Documentation Governance remains the
normative owner of documentation roles. The new contract is a deterministic
projection and checker. The Markdown registry remains the compatibility
identity source in version 1; generated views must never become independently
editable authority.

Keep the common workflow execution envelope and six discriminated pattern
contracts. Do not create a fan-out-specific execution loop. Correct the human
representation and vocabulary instead.

## Author Implementation Evidence

All dispositions below are `implemented_author_unverified`; independent review
remains required.

| Findings                  | Implementation evidence                                                                                                       |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| DSI-001, DSI-008, DSI-009 | root `Start Here` and progressive-disclosure rules; generated `registry/start-here.md`, `by-intent.md`, and `by-lifecycle.md` |
| DSI-002, DSI-010          | `documentation-surface-contract/v1`, deterministic generator/checker, and adversarial tests                                   |
| DSI-003                   | `Candidate Evidence (Not Default Context)` separated from the architecture-domain package's guaranteed references             |
| DSI-004, DSI-007          | six committed workflow-pattern fixtures, the checked example index, and exact representation coverage                         |
| DSI-005, DSI-006          | pattern selection before materialization; neutral result reconciliation in common/root/research/execution prose               |

The author observed passing package, pattern, link, registry, loop architecture,
formatting, and repository fitness checks. Those reports are supporting
evidence only and do not change this review's status.

## Residual Risks

- Lifecycle classifications are candidate assertions until an independent
  owner reviews them.
- A generated catalog cannot prove semantic clarity or real reader success.
- Pattern examples prove structural conformance, not runtime quality or
  suitability for a particular objective.
- The stacked predecessor and target remain separate integration decisions.

## Independent Review Requirement

An independent reviewer must bind the final commit and tree, inspect all ten
finding dispositions, compare generated and source views, validate pattern
neutrality without weakening semantics, and rerun the full validation ladder.
