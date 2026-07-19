---
name: domain-collaboration-refactor
description: Use when planning or reviewing a DDD/hexagonal refactor that must turn broad module responsibilities into bounded contexts, aggregate roots, collaboration interfaces, policies, factories, and validation rules. Trigger for requests about rich domain modeling, aggregate collaboration, DIP-friendly factories, reducing procedural application use-cases, or extracting repeatable refactoring guidance from prior planning work.
---

# Domain Collaboration Refactor

Use this skill to plan refactors where application logic has become procedural and the domain model must express reusable business collaboration.

## Core Rules

- Start from externally visible use cases, not from current classes or folders.
- Separate module responsibility, use-case capability, collaboration domain, bounded context, and aggregate root.
- Choose one root aggregate per bounded context to expose the collaboration interface.
- Let aggregate roots own state transitions and invariants.
- Let policies judge; policies must not mutate state.
- Let domain services coordinate multiple aggregate snapshots or policy results.
- Let factories create or rehydrate aggregate roots only.
- Store cross-aggregate relationships as refs, snapshots, domain events, or value objects.
- Do not let one aggregate mutate another aggregate's internal entities.
- Let aggregate root read methods answer domain questions and return domain-named value objects, snapshots, refs, or decision objects.
- Prefer value objects for reusable module-internal read results; reserve snapshots for persistence, projection, or cross-module delivery.
- Keep application use-cases thin: load collaborators, call policies/services, ask the root aggregate to transition, persist results.

## Workflow

1. Identify the module boundary.
   - State what the module owns.
   - State what the module must not own.
   - Name external modules that should orchestrate or adapt the behavior.

2. List external use cases.
   - Describe what consumers need from the module.
   - Avoid mapping use cases one-to-one to current objects.
   - Phrase each use case as a runtime or business capability.

3. Derive reusable collaboration domains.
   - Group use cases by repeated collaboration, not by implementation files.
   - Name each domain with domain language.
   - Identify which domains participate in each use case.

4. Identify domain objects.
   - For each domain, list candidate aggregate root, entities, value objects, policies, domain services, and events.
   - Record each object's role and responsibility.
   - Mark polymorphic roles only when behavior truly varies.

5. Compose bounded contexts.
   - Keep candidate aggregates separate until collaboration pressure is clear.
   - Group highly related aggregates into bounded contexts when they preserve related invariants.
   - Pick a root aggregate for each bounded context.
   - Add collaboration methods to the root interface instead of exposing internal entities.

6. Define collaboration contracts.
   - Root aggregate methods should describe business collaboration, not data setting.
   - For each root read method, name the returned domain value object and record where it will be reused.
   - Domain services should return value objects or aggregate create input.
   - Factories should return aggregate roots.
   - Policies should return decision value objects.

7. Write implementation guidance.
   - Require private fields and invariant-checking methods.
   - Require side-effect methods to return `void`.
   - Require public read methods to return domain-named value objects, snapshots, refs, or decision objects.
   - Avoid public getters that expose mutable entities, collections, raw status strings, or reusable boolean decisions.
   - Promote reusable public boolean decisions into domain value objects.
   - Prefer guard clauses over nested branching.
   - Move unreadable collection checks into intention-revealing private methods.

8. Add governance and validation.
   - Define allowed imports and public facade boundaries.
   - Define forbidden patterns.
   - Add tests or fitness checks when the rule can be automated.
   - Record manual review questions for domain modeling decisions.

## Detailed References

- Use [references/collaboration-first-modeling.md](references/collaboration-first-modeling.md) before naming aggregate roots, entities, value objects, policies, factories, or domain services.
- Use [references/process.md](references/process.md) for the full extraction process, bounded-context composition patterns, method return rules, and implementation examples.

## Planning Checklist

- Does each bounded context have exactly one root aggregate entry point?
- Does the root expose collaboration methods that match external use cases?
- Are entities owned by their aggregate root?
- Are cross-aggregate links expressed as refs, snapshots, events, or VO decisions?
- Do aggregate root public read methods return domain value objects instead of raw reusable primitives?
- Are policies and domain services separate from factories?
- Are factories limited to root creation or rehydration?
- Is the application use-case still making business decisions that should move into domain objects?
- Are SDK, CLI, filesystem, storage, websocket, or framework details outside the domain?
- Can this plan be validated with tests, fitness functions, or review rules?
