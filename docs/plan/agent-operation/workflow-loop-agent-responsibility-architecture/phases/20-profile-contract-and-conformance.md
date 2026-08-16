# Phase 2 — Profile Contract And Conformance

## Entry Gate

- Phase 1 responsibility definitions and inventory are accepted at one digest;
- current `agent-responsibility-catalog.json`, project authority map, mapped
  profiles, and loop manifests are captured from one candidate tree;
- one isolated writer owns the exact profile, catalog, checker, and routing
  paths.

## Owned Scope

- add machine-readable component boundaries and profile conformance policy;
- strengthen the reusable profile contract with core and conditional levels;
- extend deterministic composition checks to profile lifecycle, responsibility,
  evidence, skill, stop, cost, and reporting fields;
- migrate every mapped project profile to the core lifecycle and model/cost
  contract, then prioritize agent-operation and engineering for deeper
  conditional-contract review;
- leave all new enforcement report-only.

## Completion Contract

- every mapped project profile has core lifecycle and model/cost metadata;
- every mapped profile is audited against the same core contract;
- conditional knowledge, dynamic-agent, validation, and assurance requirements
  are represented without partial-bundle ambiguity;
- existing ids, authority mappings, and output contracts remain unchanged;
- checker fixtures cover missing core metadata and invalid lifecycle values.

## Validation

```sh
node artifacts/loop-architecture/scripts/test_check_agent_composition.cjs
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts
```

## Retry And Replan

Allow one correction for each distinct parser, shape, or profile-reference
fingerprint. If a profile needs a responsibility or output rename, stop and
create a compatibility decision rather than forcing it through this phase.

## External Blocker Policy

A missing package manager dependency may defer the executable JavaScript check
only when static inspection and all Python/document checks run. The phase cannot
be accepted until the exact checker executes in a supported environment.

## Successor

Phase 3 receives the report-only checker output, grandfathered profile list,
representative loop candidates, and rollback baseline.

## Rollback

Revert catalog, checker, profile metadata, and documentation routes as one
atomic candidate. Profile ids and output contracts remain stable throughout.

## Evidence

- changed profile list and authority-map comparison;
- checker JSON result and tests;
- link and loop-architecture reports;
- compatibility and residual conditional-bundle gap report.
