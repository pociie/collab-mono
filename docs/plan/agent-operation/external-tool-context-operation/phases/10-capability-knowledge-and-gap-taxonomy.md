# Phase 1: Capability Knowledge And Gap Taxonomy

## Outcome

Publish reusable, version-aware capability profiles for Orca, Git, and GitHub,
plus one external-tool acquisition and gap-resolution procedure that later
tasks can discover by stable ID.

## Entry Gate

- consumer objective and selected tool families are explicit;
- `artifacts/knowledge` policy, index, template, and tool integration owner are
  available;
- installed observations may be collected read-only without retaining secrets;
- official or version-matched owner sources can be reviewed;
- one knowledge publication owner is selected.

## Owned Scope

- `artifacts/knowledge/tools/orca-cli-capability-profile.md`;
- `artifacts/knowledge/tools/git-capability-profile.md`;
- `artifacts/knowledge/tools/github-provider-cli-mcp-capability-profile.md`;
- `artifacts/knowledge/operations/external-tool-context-acquisition-and-gap-resolution.md`;
- artifact knowledge routing README and index.

## Required Work

1. Separate stable product semantics from local installed observations.
2. Record source authority, revision/date, applicability, and limitations for
   every material claim.
3. Map capability families to read/write effect, preconditions, evidence,
   failure/recovery, refresh, and non-authority boundaries.
4. Define missing-information classes and bounded dispositions.
5. Define the progressive disclosure levels and persistence boundary.
6. Explicitly state the consumer/product-source boundary.
7. Cross-link Orca, Git, and GitHub so no owner-system state is inferred from
   another.

## Validation

- `node governance/documentation/artifact-knowledge-fitness.mjs`;
- strict local-link and formatting checks where available;
- privacy scan for credentials, absolute paths, handles, and raw output;
- source review against version-matched Orca guidance and official Git/GitHub
  primary sources;
- independent semantic review before publication in the integration branch.

## Completion Contract

All four knowledge pages are indexed, structurally valid, source-traceable,
accepted or accepted-with-limitations, and retrievable by task cues. Every
known documentation/capability gap is explicit. No page grants authority or
contains runtime-private material.

## Retry And Replan Limits

One correction attempt may follow a fitness/source-review rejection. Repeating
the same missing official source produces a gap/change request rather than
another identical search. A source contradiction routes to a curator/owner and
cannot be resolved by majority wording.

## Rollback And Settlement

Mark an invalid profile draft/stale/superseded and preserve its history. Do not
erase a dated observation to make the profile look certain. Settle overlapping
knowledge-page ownership before integration.

## Successor

[Phase 2](20-portable-tool-context-contract-and-composition.md) consumes the
accepted stable IDs and gap taxonomy.
