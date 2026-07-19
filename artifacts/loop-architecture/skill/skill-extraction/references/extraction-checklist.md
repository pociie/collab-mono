# Skill Extraction Checklist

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

## Maturity Check

- Note: keep in memo, plan, or review notes.
- Guideline: move to an owning `artifacts/**/skill/` package only when the rule applies across tasks.
- Skill Draft: add trigger, workflow, avoid rules, validation, and references.
- Installed Skill: promote only after repeated use proves it generalizes.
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

## Quality Gate

Before reporting completion, confirm:

- `SKILL.md` has only `name` and `description` in frontmatter;
- the description includes when to use the skill;
- the body changes future behavior, not just understanding;
- references are linked directly from `SKILL.md`;
- scripts are executable and smoke-tested;
- validation limitations are reported honestly.
