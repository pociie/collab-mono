---
name: source-driven-development
description: Use when a loop must make framework-specific, library-specific, or standards-sensitive engineering decisions from current version evidence and official sources instead of memory.
---

# Source-Driven Development

Use this skill to ground engineering decisions in current source evidence.

## Core Rules

- Detect the relevant stack and versions from repository manifests before
  relying on API behavior.
- Prefer official documentation, official migration guides, standards
  references, and runtime compatibility data.
- Treat blog posts, tutorials, AI summaries, and training memory as secondary
  context, not authoritative evidence.
- Surface conflicts between official sources and existing project patterns
  before changing reusable code.
- Mark unverified framework-specific decisions explicitly.
- Do not browse or fetch external sources for stable pure-logic changes unless
  current version behavior matters.

## Workflow

1. Identify the framework, library, runtime, or standard that controls the
   decision.
2. Read package manifests or config files to identify relevant versions.
3. Locate the official source page or local authoritative reference for the
   specific API or pattern.
4. Compare the source guidance with existing project code.
5. Implement, review, or recommend the smallest decision that matches the
   verified evidence.
6. Report sources consulted, decisions verified, conflicts, and unverified
   assumptions.

## Source Hierarchy

Use this order when current external behavior matters:

1. Official API documentation or standards specification.
2. Official migration guide, changelog, or release note.
3. Runtime or browser compatibility reference.
4. Existing project code when the project intentionally uses a local pattern.
5. Non-authoritative examples only as background evidence.

## Local Engineering References

- Use [references/typescript-interface-usecase-design.md](references/typescript-interface-usecase-design.md) when designing TypeScript ports, collaboration interfaces, and use-case contracts.
- Use [references/typescript-idiom-guidelines.md](references/typescript-idiom-guidelines.md) when applying local TypeScript idioms for immutable value objects, discriminated unions, literal invariants, and read models.

## Migration Record

This skill was converted from the former `source-driven-development` code
bundle. Use [references/legacy-source.md](references/legacy-source.md) when
migration rationale is needed.

## Reporting

Report:

- stack or version evidence detected;
- official sources consulted;
- decisions verified by source evidence;
- conflicts between docs and project code;
- unverified decisions and residual risk.
