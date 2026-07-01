# Loop Composition Guide

## Purpose

This guide explains how common loop architecture, context-specific loop packages, and skills are combined during work.

## Composition Order

Use this priority order:

1. Latest user request.
2. Context-specific loop package entry document.
3. Common loop architecture documents.
4. Local skills from the context package.
5. Discovered source evidence.
6. Historical plans or supporting notes.

The latest user request may narrow or redirect the loop.
It should not silently override hard guardrails without explicit approval.

## Common Documents

Common loop documents provide mechanics:

- [Loop Governance](./loop-governance.md)
- [Loop Execution Guardrails](./loop-execution-guardrails.md)

They should not contain context-specific architecture rules.

## Context Package Documents

Context package documents specialize loop mechanics for a work context.

They may define:

- context boundary;
- local guaranteed references;
- refactor, planning, testing, or execution guardrails;
- local skill selection;
- local reporting expectations.

They should not store transient current task status.

## Skill Selection

Choose skills by the current work:

- loop operation skill for continuing, auditing, or updating loops;
- loop plan generation skill for repeatable plan creation;
- loop skill improvement skill for improving skills from loop evidence;
- skill extraction skill for turning repeated behavior into a reusable skill;
- context package skills for domain, structure, test, or implementation support.

Use the minimal skill set that covers the request.

## Conflict Resolution

When guidance conflicts:

1. Ask whether the conflict is due to the latest user request.
2. Prefer context-specific guardrails over common loop suggestions.
3. Prefer common loop mechanics over ad hoc behavior.
4. Treat missing evidence as a reason to pause or audit, not to guess.
5. If a public boundary or model change is required, stop and explain.

## Composition Report

When a composed loop is used, report:

- which context package was used;
- which common loop document was used;
- which skills were used;
- which source evidence was discovered;
- which rule decided the next action.

