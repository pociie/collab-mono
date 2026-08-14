# GitHub Desired State

This directory contains provider-facing desired state. It projects accepted
repository semantics into GitHub; it does not own domain language, staffing,
review acceptance, integration authority, or product decisions.

`project-ui.json` is the tracked source for the organization Project header,
required fields, saved views, visible fields, filters, and workflow intent.
`team-responsibility-registry.json` maps the same GitHub team and Project values
to durable responsibility, bootstrap stewards, source responsibility, and each
team's current knowledge home.

Semantic ownership remains outside this provider directory:

- `docs/human-resources/**` owns people, teams, bootstrap responsibility, and
  knowledge-home structure;
- `docs/project-management/**` owns mutable work routing, scheduling,
  reconciliation, and per-work-item translation/mediation;
- GitHub Issues and Project items own current assignment and schedule values.

The registry intentionally does not contain a fixed provider-consumer matrix.
Cross-domain relations are inferred from current work and selected team
knowledge, recorded as a proposal in the Issue/PR, and confirmed by the named
human owner. Neither this directory nor an adapter grants a role or silently
changes team knowledge.

Use the report-only fitness check before any provider effect:

```sh
node governance/github/github-ui-fitness.mjs
node governance/github/human-resources-project-management-fitness.mjs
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
