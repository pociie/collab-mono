# Independent Review Results — Non-runtime Candidate v2

## Review subject

- Candidate: `project-knowledge-operation/non-runtime-candidate-v2`
- Base commit: `3654f42ee903f703cd3b08aa76855ce5a88cd6c9`
- Manifest: `artifacts/review/project-knowledge-operation/non-runtime-candidate-v2.sha256`
- Manifest SHA-256: `5aef22d1f82d67756bc95bcdc5b2d364bbedc3e739f04da6e0aa981e4156c4dd`
- Subject verification: three reviewers independently confirmed `74/74` entry hashes before review and confirmed that they modified no files.
- Run: `run_b3910c24007e`
- Decision: `revise`
- Authority effect: `none`

The three assignments used separate fresh read-only sessions but the same Codex
provider/model family. This is independent-session evidence with a disclosed
model-correlation limitation, not provider-diverse assurance.

## Knowledge review

- Task: `task_97ba86941f38`
- Dispatch: `ctx_5d835cae4ad2`
- Decision: `revise`

Resolved from v1: `PKO-KNOW-001`, `PKO-KNOW-002`, `PKO-KNOW-003`,
`PKO-KNOW-005`, and `PKO-KNOW-006`.

- `PKO-KNOW-004` — high, remains open: portable nested free-text fields such as
  `reasonCodes` and `limitations` can contain provider/query/workspace semantics
  because provider-value detection is limited to ref/id/namespace/locator keys.
- `PKO-KNOW-007` — medium, new: the review packet still describes v2 review
  assignments as pending against candidate v1.

Residual uncertainty remains for semantic truth and external eligibility or
authority behind syntactically valid acceptance references.

## Privacy review

- Task: `task_38eceaf93d18`
- Dispatch: `ctx_2d5fd73103d3`
- Decision: `revise`

Resolved from v1: `PRIV-NRC-001`.

- `PRIV-NRC-002` — high, reopened: source-to-single-item lookup can allow a
  tombstoned source to retain an earlier projected item.
- `PRIV-NRC-003` — high, reopened: synthetic secret shapes, embedded Windows or
  UNC paths, closed-schema bypass fields, and missing recursive scans remain
  accepted in some portable checkers.
- `PRIV-NRC-004` — medium, reopened: unrelated `projectionBinding` and
  `workspaceMemoryBinding` identities and digests can be combined.

The frozen subject contains no high-confidence secret, credential, prompt or
transcript body, private reasoning, operator-local absolute path, runtime
handle, or replayable approval. Static patterns cannot prove absence of every
disguised sensitive value.

## Architecture review

- Task: `task_194b96c0dff9`
- Dispatch: `ctx_c56cdd0d77ae`
- Decision: `revise`

Resolved from v1: `ARCH-PKO-002`.

- `ARCH-PKO-001` — high, remains open: permissive opaque ref/locator values and
  incomplete recursive value checks still accept provider, dense-query,
  endpoint, tenant-workspace, storage/index, and embedding-model semantics.
- `ARCH-PKO-003` — medium, new: the review packet and solution ledger contain
  stale candidate-v1/pending-review identity text in current-state sections.

The artifact knowledge, project reference, plan, report, derived corpus, and
runtime-memory lifecycles remain distinct. All seven phases remain planned with
zero selected phases and no transition record.

## Required successor correction

Before another candidate can be frozen:

1. scan every portable string value recursively for provider-private and
   sensitive/local-path patterns, and reject undeclared fields before semantic
   evaluation;
2. enforce tombstone disposition over every item associated with a source;
3. bind workspace-memory and projection references plus digests to one exact
   source namespace and subject;
4. add adversarial regressions for nested free text, secret shapes, Windows and
   UNC paths, multiple items per source, unknown fields, and mismatched bindings;
5. update current-candidate language without rewriting v1 or v2 evidence.

No reviewer issued phase, publication, runtime, integration, merge, settlement,
or acceptance authority. Runtime/provider/corpus/workspace-memory execution
remains excluded.
