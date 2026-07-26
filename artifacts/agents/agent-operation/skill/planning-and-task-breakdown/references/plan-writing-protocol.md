# Plan Writing Protocol

Use this reference when turning broad work into an executable plan document.

## Evidence Collection Order

1. Read the active request and any referenced plan.
2. Inspect current code, configs, tests, and package manifests.
3. Read relevant artifact package governance and local skill references.
4. Inspect generated or historical artifacts only when the current task names
   them.
5. Use external documentation only when current framework or API behavior
   matters.

## Plan Contents

Include:

- purpose and target state;
- current inventory;
- active caller or consumer snapshot;
- ownership or target mapping;
- slice order;
- acceptance criteria;
- validation commands;
- stop conditions;
- non-goals.

## Collaboration Identification

For design/refactor plans, identify:

- the external capability;
- the collaboration required by that capability;
- the module that owns the collaboration;
- public contracts that must remain stable;
- validation evidence needed before completion.

## Question Rules

Ask only for decisions that cannot be discovered safely:

- feature boundary ownership;
- automation level;
- irreversible deletion;
- public API behavior;
- conflicting requirements.

For local technical choices, make a conservative assumption and record it.

## Slice Rules

- Keep public contract changes separate from structural cleanup.
- Prefer behavior-preserving vertical slices.
- Add compatibility before moving consumers when public usage is possible.
- Put deletion last.
- Attach validation to every slice.
