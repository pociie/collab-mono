---
name: project-structure-reorg
description: Use when Codex must plan, review, or execute monorepo project-structure reorganization work involving workspace boundaries, package placement, import and export boundaries, TypeScript project references, Turborepo filters, app/domain/shared/tool placement, compatibility wrappers, or behavior-preserving file moves.
---

# Project Structure Reorg

Use this skill to reorganize monorepo structure while preserving current
behavior, public package contracts, and validation evidence.

## Core Rules

- Start from current repository evidence before naming a target layout.
- Treat package names, public exports, runtime entrypoints, and deployment
  scripts as contracts until a model change is approved.
- Choose one bounded structural slice at a time.
- Separate inventory, target-layout decisions, file moves, import rewrites, and
  validation hardening into reviewable commits or branches.
- Keep generated folders such as `dist/`, coverage, `.turbo/`, and
  `node_modules/` out of source-architecture decisions.
- Use compatibility exports or wrappers when moving source that has external
  consumers.
- Prefer existing workspace, TypeScript, and Turborepo patterns over a new
  layout vocabulary.

## Workflow

1. Inspect Git state, worktree ownership, and selected branch scope.
2. Read the project-structure governance document and common loop architecture
   source-control rules.
3. Inventory current structure:
   - root `package.json` workspaces;
   - package names;
   - root and package `tsconfig.json` references;
   - Turborepo tasks and filters;
   - import graph signals;
   - public exports;
   - runtime entrypoints and smoke commands.
4. Classify directories by role:
   - application runtimes;
   - core domain features;
   - generic service subdomains;
   - shared engines or libraries;
   - tools;
   - infrastructure and config;
   - artifacts and plans.
5. Identify drift:
   - duplicated placement vocabulary;
   - deep imports across package boundaries;
   - package names that no longer match location;
   - TypeScript references that exclude active workspaces;
   - runtime entrypoints coupled to old paths;
   - test or fitness gaps for a proposed move.
6. When the selected slice uses role-based fan-out/fan-in, prepare a shared
   inventory or evidence packet before role review starts.
7. Produce one finding packet for each selected reviewer role, or record that
   role as `declared_not_executed` with the reason and next slice.
8. Fan in the selected findings before implementation decisions are called
   complete. The fan-in report must classify accepted, rejected, deferred, and
   unresolved findings.
9. Select the smallest behavior-preserving structural slice.
10. Update imports, exports, project references, workspace lists, and filters
    only when they belong to the selected slice.
11. Run the validation ladder that matches the slice.
12. Report changed boundaries, preserved contracts, role packets used, fan-in
    decisions, validation evidence, residual risk, and next migration target.

## Validation

- For artifact-only changes, run loop package fitness and markdown link checks.
- For inventory-only changes, run search checks that prove the inventory still
  matches current files.
- For role-based execution, validation must name the shared evidence packet,
  selected finding packets, fan-in report, and any role declared but not
  executed.
- For file moves, run targeted import searches before and after the move.
- Run `npm run typecheck` after changing TypeScript source locations, exports,
  or references.
- Run affected Turbo build or test filters when a package boundary changes.
- Run `npm run fitness` before claiming a broad structure slice is ready for
  review.
- State explicitly when the local Node/npm version differs from the repository
  engine requirement.

## Avoid

- Do not move files only because the directory tree looks uneven.
- Do not combine package renaming, app relocation, import normalization, and
  behavior changes in one slice.
- Do not remove old exports before consumer migration is proven.
- Do not hard-code one module name as a permanent governance rule.
- Do not promote current branch status into this skill.
- Do not call a structure slice complete without validation evidence or a
  recorded validation limitation.
- Do not claim an agent architecture was used when the required role output
  contracts were not produced and synthesized.
