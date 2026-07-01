# Hexagonal Module Design Operational Checkpoints

Use these checkpoints when moving from design discussion to repeatable governance.

## Design To Governance Trigger

Turn design guidance into a structure or fitness check when:

- the same boundary violation appears in more than one module;
- a rule protects public contracts or dependency direction;
- a refactor loop repeatedly asks whether a file belongs in domain, application, adapters, or composition;
- the rule can be verified by import search, facade checks, file layout checks, or focused tests.

## Before Creating A Check

- Confirm the rule is stable and not just a temporary migration preference.
- Decide whether current violations are allowed as migration targets.
- Keep the first check report-only unless the team has accepted it as hard governance.

## During Refactor Planning

- Describe the collaboration boundary before naming folders.
- Name domain concepts and public capabilities before choosing file paths.
- Prefer preserving external imports through public facades over deep-import migration by force.

## During Implementation

- Move one behavior-preserving slice at a time.
- Keep concrete implementation choice in composition.
- Keep domain judgment in aggregates, policies, or domain services.
- Validate with focused tests and structure checks before broadening.
