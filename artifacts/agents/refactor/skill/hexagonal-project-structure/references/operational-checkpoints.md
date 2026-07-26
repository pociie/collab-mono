# Hexagonal Operational Checkpoints

Use these checkpoints when design guidance should become repeatable project
governance.

## Design To Governance Trigger

Turn design guidance into a structure or fitness check when:

- the same boundary violation appears in more than one module;
- a rule protects public contracts or dependency direction;
- a refactor loop repeatedly asks whether a file belongs in domain,
  application, adapters, or composition;
- the rule can be verified by import search, facade checks, file layout checks,
  or focused tests.

## Before Creating A Check

- Confirm the rule is stable and not a temporary migration preference.
- Decide whether current violations are allowed as migration targets.
- Start with report-only output unless the team has accepted the rule as hard
  governance.
- Keep checks close to the owner of the rule. Repository-wide structural rules
  belong in governance or project-structure checks; module-local rules should
  explain why they are not yet common.

## During Refactor Planning

- Describe the collaboration boundary before naming folders.
- Name domain concepts and public capabilities before choosing file paths.
- Preserve external imports through public facades when compatibility matters.
- Separate compatibility construction, consumer migration, and old-surface
  removal into different slices.

## During Implementation

- Move one behavior-preserving slice at a time.
- Keep concrete implementation choice in composition.
- Keep domain judgment in aggregates, policies, or domain services.
- Validate with focused tests and structure checks before broadening.

## Hard Gate Readiness

A structural check may become a hard gate only when:

- the replacement path is documented;
- current violations are either fixed or explicitly grandfathered;
- false positives have been reviewed;
- the check has a clear owner and validation command;
- completion criteria state how future agents should resolve failures.
