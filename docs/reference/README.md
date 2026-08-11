# Reference Material

This directory keeps durable research and source material that helps a future
work session understand an issue without turning the issue into a research dump.

## Boundary

Reference documents may contain:

- source and revision identities;
- terminology, inventories, comparisons, and research conclusions;
- links to authoritative local or external sources;
- assumptions, unknowns, applicability limits, and invalidation conditions;
- sanitized evidence needed to reconstruct why work was requested.

They do not own executable scope, priority, assignment, live status, acceptance,
or authority. Those belong respectively to the GitHub work item, repository
plans, Orca runtime records, Git contribution evidence, and explicit decision
receipts.

Never store credentials, private reasoning, raw prompts, unredacted tool output,
personal data, mutable worker ids, or replayable authority here. Record a safe
execution brief in the issue; keep provider-specific runtime values in their
own ledgers.

## Layout

```text
docs/reference/
  README.md
  work-items/
    <issue-or-topic>-<slug>.md
```

Use `work-items/` when material directly supports one or more GitHub issues.
Name the observed date or source revision when the content can become stale.

## Minimum Header

Every reference document should identify:

- purpose and supported work items;
- authoritative sources and observed revisions;
- extracted facts and open questions;
- applicability and non-authority boundary;
- invalidation or refresh trigger.

An issue links the smallest relevant reference set. Do not require an executor
to read every reference document in this directory.
