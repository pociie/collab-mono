# Loop Skill Improvement Protocol

Use this protocol when a skill has been reused in a loop and the loop produced evidence that the skill should improve.

## 1. Gather Evidence

Collect only evidence from actual use:

- repeated user corrections;
- skipped or forgotten loop steps;
- stale or missing reference links;
- duplicated or mirrored skill copies with unclear canonical source;
- validation commands that were repeatedly invented;
- scripts that were repeatedly hand-written;
- unclear trigger boundaries;
- official validation failures;
- forward-test or smoke-test failures.

Avoid using speculative preferences as improvement evidence.

## 2. Classify The Evidence

| Evidence | Likely Change |
|---|---|
| Skill did not trigger for obvious requests | Frontmatter description |
| Agent loaded too much context | Move detail from `SKILL.md` to `references/` |
| Agent repeated a manual checklist | Add a reference hook or checklist |
| Agent rewrote deterministic code | Add or improve a script |
| Agent skipped validation | Add validation rule and smoke command |
| Agent confused loop state with stable rule | Keep state in `plan/`, add avoid rule |
| Same-purpose loops diverged in quality | Add operation hook or quality gate |
| Multiple copies of a skill diverged or appeared in parallel | Pick a canonical source before editing; document mirror/update expectations |

## 3. Choose The Smallest Improvement

Prefer this order:

1. Clarify trigger or avoid rule.
2. Add a focused hook reference.
3. Add a deterministic script.
4. Split an overlong section into a reference.
5. Change the skill boundary only when repeated evidence proves the old boundary is wrong.

When duplicate skill copies exist, do not update all copies automatically. First identify the canonical skill directory for the active loop, then decide whether the other copies are mirrors, migration artifacts, or stale sources that need a separate synchronization task.

## 4. Protect Progressive Disclosure

- Keep `SKILL.md` short enough to load every time.
- Link references directly from `SKILL.md`.
- Put detailed examples and loop-specific protocols in references.
- Keep scripts executable and smoke-tested.

## 5. Update Skill Metadata

- Keep folder name and frontmatter `name` identical.
- Ensure `agents/openai.yaml` default prompt mentions `$skill-name`.
- Do not add extra frontmatter fields.

## 6. Report Improvement

Report:

- source evidence;
- changed skill files;
- which future loop behavior should improve;
- validation result;
- any accepted warning or remaining candidate.
