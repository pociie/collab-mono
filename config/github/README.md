# GitHub Desired State

This directory contains provider-facing desired state. It projects accepted
repository semantics into GitHub; it does not own domain language, staffing,
review acceptance, integration authority, or product decisions.

`project-ui.json` is the tracked source for the organization Project header,
required fields, saved views, visible fields, filters, and workflow intent.
Use the report-only fitness check before any provider effect:

```sh
node governance/github/github-ui-fitness.mjs
node config/github/scripts/reconcile-project-ui.mjs
```

Applying a plan is an explicit external effect and requires the exact target:

```sh
node config/github/scripts/reconcile-project-ui.mjs \
  --apply \
  --confirm pociie/collab-mono#1 \
  --output .collab/memory/github-ui-reconciliation/latest.json
```

The adapter always reads before and after mutation. It is not transactional and
does not create people, assign roles, delete fields/views, configure UI-only
grouping/sorting/WIP, or infer readiness. See the operator runbook for manual
surfaces and rollback.
