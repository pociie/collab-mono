# Skill Extraction Checklist

This is a bundled reference of the reusable-artifact lifecycle Skill.

Use this checklist before creating or updating a skill.

## Candidate Criteria

Treat the source material as a skill candidate when at least three conditions are true.

| Condition        | Question                                                               |
| ---------------- | ---------------------------------------------------------------------- |
| Repetition       | Has a similar request or failure appeared more than once?              |
| Procedure        | Is there an order of operations that affects success?                  |
| Judgment         | Are good and bad outcomes separated by clear criteria?                 |
| Context          | Does local project, domain, tool, or organization context matter?      |
| Risk             | Would mistakes be expensive, confusing, or hard to unwind?             |
| Compression      | Can long repeated explanation become short rules and references?       |
| Validation       | Are there commands, scripts, checks, or review criteria?               |
| Transfer         | Can the guidance apply beyond one file or one incident?                |
| Canonical Source | Is it clear which skill copy or instruction artifact should be edited? |

The threshold is evidence for further review, not permission to create a Skill. Also require all of these:

- the residual responsibility is a bounded repeatable procedure rather than another artifact family's semantic responsibility;
- one owning Loop or Agent context and intended consumer are known;
- inputs, outputs, stop/failure behavior, validation, lifecycle owner, and authority non-effect are expressible;
- reuse, composition, or improvement of an existing artifact does not close the gap.

## Maturity Check

- Note: keep in memo, plan, or review notes.
- Guideline: move to an owning `artifacts/**/skill/` package only when the rule applies across tasks.
- Skill Draft: add trigger, workflow, avoid rules, validation, owner/consumer binding, and references.
- Installed Skill: installation is distribution evidence only; promote after representative use, security review, and evaluation prove it generalizes.
- Improving Skill: update after failures, stale scripts, or missing validation.

## Keep Out Of Skills

- one-off implementation plans;
- bug fix history;
- volatile code details;
- generic knowledge Codex already has;
- long background without an action path;
- preference statements without validation;
- project-specific examples that do not generalize.
- unsynchronized duplicate skill copies unless the extraction explicitly includes a mirror/sync plan.
- semantic policy, Loop/Workflow topology, Agent responsibility, Gate meaning, Hook timing, or external facts owned elsewhere;
- prompt bodies, private reasoning, transcripts, credentials, mutable runtime handles, assignments, approvals, and run evidence.

## Quality Gate

Before reporting completion, confirm:

- `SKILL.md` has valid portable frontmatter; optional fields are used only when they change portability, licensing, or host behavior;
- the description includes what the Skill does and when to use it, with likely trigger terms front-loaded;
- the body changes future behavior, not just understanding;
- references are linked directly from `SKILL.md`;
- scripts are executable and smoke-tested;
- positive, negative, and ambiguous trigger cases are recorded or executed;
- representative behavior and failure cases test observable outcomes rather than exact prose;
- security/effect signals and validation limitations are reported honestly;
- the Skill does not duplicate another artifact family's meaning or treat a generated registry as owner evidence.
