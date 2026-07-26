# dependency-cruiser Governance Report

## Purpose

This tool collects report-only import graph evidence for governance fitness.
It complements the boundary-map-driven checks under `governance/**`.

## Command

```sh
npm run fitness:dependency-cruiser:report
```

## Output

```text
.tmp/governance/dependency-cruiser/report.json
```

## Promotion Rule

Findings must remain report-only until they are compared with existing
module-boundary, DDD, public-surface, and hexagonal fitness scripts. Promote
only a specific rule family after duplicate or conflicting enforcement is
resolved.
