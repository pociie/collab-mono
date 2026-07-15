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
- [Pre-Route Workflow Resolution](./pre-route-workflow-resolution.md) when the
  loop plan needs agent architecture, parallel review, root-cause discovery, or
  token/speed/quality improvement evidence.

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

## Agent Workflow Composition

When a plan needs agent architecture, do not start by assigning agents. First
compose evidence:

1. Identify the loop or workflow boundary.
2. Extract phase candidates from the current plan, prompt, source, package, or
   validation evidence.
3. Detect whether each phase is ordered handoff, independent review,
   capability-specific branching, produce/validate/revise, dynamic worker
   assignment, or multi-level ownership.
4. Select the smallest architecture pattern that fits the evidence.
5. Bind roles only when each role has a distinct output contract.
6. Define communication, fan-in, validation, stop conditions, and report-only
   findings before implementation.

The composition report should state how the selected architecture improves the
current work. Use concrete dimensions such as root-cause discovery, token use,
speed, quality, governance safety, and reusability.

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
- which pre-route workflow pattern was selected when agent architecture was
  part of the plan;
- which token, speed, quality, or root-cause improvement was targeted;
- which rule decided the next action.
