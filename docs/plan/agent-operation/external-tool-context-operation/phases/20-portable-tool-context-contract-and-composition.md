# Phase 2: Portable Tool Context Contract And Composition

## Outcome

Define and validate `external-tool-context/v1`, then publish the Collab-mono
project composition that tells later workers how to select and progressively
disclose Orca, Git, and GitHub information.

## Entry Gate

- Phase 1 knowledge pages are accepted at exact revisions;
- tool adapter and knowledge context owner boundaries are current;
- project source-control, branch, worktree, GitHub issue, and agent workflow
  owners are available;
- privacy and portable/runtime storage boundaries are known.

## Owned Scope

- external-tool context schema, checker, tests, and example in
  `tool-adapter-contract`;
- tool-adapter package README;
- `docs/reference/operations/external-tool-context-operation.md` and reference
  index;
- related tool integration and knowledge discovery contract text.

## Contract Requirements

The record binds objective/target revision, risk, tool/profile revisions,
chosen surface, required/observed/missing capabilities, evidence classes,
freshness, exact portable target refs, effect intent, provider-reread policy,
fallback, limitations, gaps, unknowns, readiness, invalidation, privacy, and
checker identity. It always has `authorityEffect=none`.

The checker fails when:

- required capability coverage is incomplete;
- evidence lacks reusable, owner, installed, or project sources;
- a ready decision uses stale evidence;
- a mutation lacks an exact target;
- an external mutation lacks provider reread;
- a blocking gap/unknown remains ready;
- gap search/disposition evidence is incomplete;
- credentials, absolute paths, mutable handles, or raw output appear.

## Validation

- validate JSON syntax and schema shape;
- run `check_external_tool_context.py` on the example;
- run all checker unit/adversarial tests;
- test missing capability, stale evidence, ambiguous mutation target, missing
  provider reread, blocking gap, path leakage, and handle leakage;
- run artifact/reference knowledge fitness and `git diff --check`;
- review that the contract represents evidence, not adapter activation.

## Completion Contract

The example passes, every adversarial fixture fails for the intended reason,
the project reference is indexed and reconstructable, local links resolve, and
no product source or runtime-only value is required by the portable contract.

## Retry And Replan Limits

One failed-only correction attempt is allowed per checker fingerprint. A second
identical schema/checker mismatch stops patching and requires a contract owner
decision. Do not weaken privacy or blocking-gap semantics to make a fixture
pass.

## Rollback And Settlement

Keep the schema/example/checker versioned. If adoption is rolled back, retain
the report-only contract and mark its use inactive; do not reinterpret old
records under a changed schema. Settle generated caches separately.

## Successor

[Phase 3](30-pre-route-adoption-and-bounded-verification.md) connects the
accepted contract to the workflow and exercises a bounded consumer scenario.
