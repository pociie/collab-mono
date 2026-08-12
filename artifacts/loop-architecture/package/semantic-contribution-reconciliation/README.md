# Semantic Contribution Reconciliation Contract

## Purpose

This package defines the structured, report-only contract for proving how each
source contribution reached an integration target. It complements Git history:
Git records patches and ancestry, while this contract records accepted intent,
invariants, semantic resolution, target implementation, and validation.

## Record Kind

The canonical transfer shape is:

```text
semantic-contribution-reconciliation/v1
```

One packet describes one frozen integration candidate and contains one or more
contribution records. Revisions are immutable and may reference a prior packet
through `supersedesRecordRef`.

## Evidence Claims

Every evidence claim declares one source class:

- `observed`: directly verified from source, Git, tests, or runtime evidence;
- `declared`: required by a user, issue, plan, or accepted contract;
- `decided`: selected by an authorized decision owner;
- `inferred`: synthesized from several refs and requiring validation.

An inference cannot be the only support for a terminal disposition.

## Contribution Contract

Each contribution records:

- stable contribution id and source worktree identity;
- workspace-manager lineage and actual Git base separately;
- source branch, full commits, changed paths, and retained evidence ref;
- semantic conflict domains and governing contract refs;
- problem statement, non-goals, and accepted invariant ids;
- disposition and closed reason codes;
- invariant-by-invariant target mapping;
- target commits, paths, symbols, tests, and validation refs;
- differences, residual risks, and follow-up ownership.

## Operating Context

The packet also binds the integration decision to canonical terminology,
durable work items, objective and plan revision, active-work change evidence,
A2A coordination receipts, reusable agent profiles, selected tool adapters,
approved procedural extensions, and source attributions. These refs preserve
why the implementation context changed and which coordination contract applied.

Per-contribution `problem`, `governingRefs`, `reasonCodes`, invariant evidence,
target refs, and validation refs preserve why an implementation exists and how
it was adapted. A commit message or clean patch application is not sufficient
implementation rationale.

## Invariant Mapping

Each invariant has one target state:

- `preserved`;
- `strengthened`;
- `ported`;
- `replaced`;
- `rejected`;
- `deferred`;
- `unresolved`.

`preserved`, `strengthened`, `ported`, and `replaced` require target refs and
validation refs. `rejected` requires a decision ref. `deferred` requires an
owner and follow-up ref. `unresolved` blocks readiness.

## Reference Rules

- Commit refs use full object ids.
- Source material that may become unreachable also records a retained ref or
  content digest.
- Code refs include a path and symbol; blob ids are recommended.
- Line numbers are optional hints only.
- Test refs name a repository path and test title or stable invariant id.
- External sources include a version or retrieval date when their content can
  change.

## Privacy And Safety

Records contain bounded facts, decision summaries, closed reason codes, and
evidence refs. They must not contain raw prompts, private deliberation,
chain-of-thought, credentials, tokens, or copied sensitive untracked content.

## Readiness Decision

The packet declares `draft`, `ready`, or `blocked`.

- `draft`: incomplete mappings are visible and work continues;
- `ready`: every discovered contribution has a terminal disposition and every
  accepted invariant has valid target or decision evidence;
- `blocked`: an unresolved contribution, owner, source, or target prevents safe
  delivery.

The checker remains report-only until fixture coverage, false-positive review,
recovery behavior, and an explicit promotion decision exist.

## Files

- [Schema](./schemas/semantic-contribution-reconciliation.schema.json)
- [Vocabulary](./vocabularies/contribution-disposition-vocabulary.json)
- [Report Template](./templates/semantic-reconciliation-report.md)
- [Issue 42 Canonical Example](./examples/issue-42-pr-57-semantic-reconciliation.json)
- [Issue 42 Human Projection](./examples/issue-42-pr-57-semantic-reconciliation.md)
- [Issue 67 / PR 68 Bounded-Lane Example](./examples/issue-67-pr-68-bounded-lanes-semantic-reconciliation.json)
- [Issue 67 / PR 68 Human Projection](./examples/issue-67-pr-68-bounded-lanes-semantic-reconciliation.md)
