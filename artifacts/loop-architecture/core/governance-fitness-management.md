# Governance Fitness Management

## Purpose

This document defines common governance fitness management for loop
architecture.

Governance fitness is the practice of selecting the right governance strength
for the loop's complexity, risk, context, and responsibility boundary. It keeps
loop operation controlled enough to protect outcomes without turning every loop
run into the same heavy process.

This document defines reusable loop governance. Repository-specific scripts,
module names, current branch status, tool paths, scorecards, and active
violations belong in context packages or plan documents.

## Governance Layers

Use three layers when describing loop governance.

| Layer      | Scope                                                                | Owns                                                                                               | Must Not Own                                                             |
| ---------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Framework  | Common loop architecture shared by all loop packages                 | reusable governance principles, fit vocabulary, promotion rules, waiver rules, scorecard semantics | repository module lists, team status, current task decisions             |
| Team       | A registered context package, workstream, product area, or team loop | context-specific control strength, role ownership, local checks, local skills, validation evidence | hidden conversation state, unrelated framework rules, one-off run status |
| Individual | One loop run by one worker or role                                   | evidence inspected, selected slice, validation run, report output, stop condition                  | permanent governance policy, cross-team exceptions, framework changes    |

The layer determines where information belongs:

- framework-level rules go in `artifacts/loop-architecture/**`;
- team-level rules go in registered context packages such as
  `artifacts/agents/<context>/**`;
- individual run state goes in the active request, execution report, or plan
  record.

## Fit Model

Governance strength should be selected from current source evidence.

Use the smallest control level that protects the loop outcome:

| Size | Use When                                                              | Typical Governance                                                                   |
| ---- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| S    | isolated documentation, inventory, or scriptless cleanup              | self-check, targeted validation, final report                                        |
| M    | one context package, skill, hook, role, or validation surface         | owner review, report-only checks, plan record                                        |
| L    | cross-package loop behavior, shared governance, reusable tools        | central fitness, scorecard evidence, explicit promotion criteria                     |
| XL   | multi-team, multi-repository, security, deployment, or runtime policy | formal exception handling, staged rollout, trend reporting, explicit risk acceptance |

Sizing is not a score of importance. It is a control selection.

When in doubt, start lower with report-only evidence and promote only after the
loop owner accepts the rule.

## Responsibility Model

Each governance rule should name who is responsible for operating it.

Use these responsibility concepts:

| Responsibility | Meaning                                                               |
| -------------- | --------------------------------------------------------------------- |
| Responsible    | performs the check, update, or report                                 |
| Accountable    | accepts the governance decision and owns promotion or waiver approval |
| Consulted      | provides context before changing rule strength                        |
| Informed       | must be able to see the result, status, or exception                  |

Context packages may use a RACI table or a shorter owner matrix. Framework
documents should define the vocabulary, not the team's actual roster.

## Fitness Rule Lifecycle

Loop fitness rules should move through explicit states.

| State       | Meaning                                                                   |
| ----------- | ------------------------------------------------------------------------- |
| Proposed    | candidate rule; source evidence is still being gathered                   |
| Report-only | rule produces evidence but does not block work                            |
| Warning     | rule is visible and expected to be addressed, but still does not block    |
| Strict      | rule failure blocks the owning loop or package                            |
| Hard gate   | rule failure blocks a broader workflow such as release, merge, or rollout |
| Retired     | rule is obsolete, duplicated, or replaced                                 |

Promotion requires:

- a named owner;
- a bounded scope;
- current source evidence;
- known false-positive behavior;
- validation or reporting output;
- a rollback or waiver path;
- loop owner acceptance.

Do not promote a report-only finding solely because a tool can produce it.

## Scorecard Semantics

A scorecard explains governance health. It is not the gate by itself.

Keep these separate:

- `score`: useful trend or quality signal;
- `status`: summary such as healthy, at-risk, or blocked;
- `blockingViolations`: failures that stop work;
- `warnings`: visible but non-blocking findings;
- `waivers`: accepted temporary exceptions with owner and expiry.

A high average score must not hide one blocking violation.

## Waiver And Exception Rules

Waivers are temporary risk records, not silent passes.

Every active waiver should name:

- rule or check id;
- owner;
- reason;
- risk;
- expiry;
- next action;
- evidence;
- approval.

Expired waivers should fail their waiver fitness check or force an explicit
renewal decision.

## Tool-Backed Evidence

External or deterministic tools may support governance fitness when they make
evidence repeatable.

Tool-backed checks should start report-only unless the loop owner has already
accepted the tool, rule scope, false-positive behavior, and failure handling.

For every tool-backed rule, record:

- owner;
- command or runtime requirement;
- output path;
- scope;
- promotion criteria;
- waiver policy;
- relationship to existing checks.

Tools should complement source-backed loop governance. They should not replace
context understanding or move context-specific policy into common architecture.

## Reporting Requirements

Every governance fitness report should include:

- selected governance layer;
- fit size or control strength;
- owner or accountability surface;
- rules evaluated;
- evidence used;
- report-only findings;
- warnings;
- blocking violations;
- waivers or exceptions;
- validation run;
- next action.

## Promotion To Common Architecture

Promote governance guidance into common loop architecture only when:

1. it applies beyond one repository, team, or task;
2. it does not encode current branch status;
3. it can be used by framework, team, and individual layers without hidden
   context;
4. it has an owner and update rule;
5. it does not duplicate a context package's local governance.

Keep current implementation details in the context package or plan that owns
them.
