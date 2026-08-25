# Knowledge Change Publication Hook

## Trigger

Apply when a worker discovers durable reusable knowledge, detects an incorrect
or stale item, replaces an identity, or proposes archival. Apply again before
publishing a change drafted in another session, branch, or worktree.

## Procedure

1. Apply Knowledge Discovery to the target and related items. Classify the
   operation as `add`, `update`, `supersede`, or `archive`.
2. Capture the catalog base and expected target digests. Name new/changed
   claims, sources, relationships, refresh rules, exact target locator, and
   semantic conflict domains.
   Classify placement before drafting: reusable cross-task knowledge belongs in
   the store; project-purpose selection and owner-source binding belongs in the
   reference adapter. Do not publish copied theory into both.
3. Inventory related drafts, commits, and change sets across relevant
   worktrees, including peers outside the selected Orca lineage.
4. Keep the draft private and construct `knowledge-change-set/v1`. Transfer it
   across sessions only through a digest-bound handoff.
5. After deterministic page/link/digest/privacy checks pass, construct a
   `knowledge-lifecycle-rubric-assessment/v1` at `pre_publication`. Bind the
   exact target, profile, metric catalog, context and active protected union.
   A `publication_candidate` is evidence for the next owner, not publication.
6. Obtain independent validation for traceability, applicability, freshness,
   contradiction handling, replacement direction, sensitive content, and
   non-authority. Where agents contributed, record correlation, sealed dissent,
   and observed input/capability/delivery readiness rather than agent count.
7. Run worktree settlement and shared-document publication governance. One
   publication owner acquires the exact target claim and reconciles any drift.
8. Publish through the store adapter, re-read the result, refresh indexes and
   reverse relationships, and retain a publication receipt.
9. Notify affected issues, plans, or assignments with the new knowledge ID and
   digest. Route material active-work impact through the objective-change hook.

## Stop Conditions

Stop on catalog/target drift, overlapping ownership, missing independent
validation, unresolved contradiction, unsafe content, broken replacement
links, or any attempt to infer task/effect authority from publication.

## Output

Record the change-set digest, operation dispositions, validator and publication
owner refs, target claim, drift decision, validation, publication receipt,
re-index evidence, affected consumers, and unresolved gaps.
