# Loop Skill Improvement Protocol

This is a bundled reference of the reusable-artifact lifecycle Skill.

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
- false-positive, false-negative, or ambiguous trigger behavior;
- adjacent-Skill coexistence conflicts or recall degradation;
- misplaced policy, topology, lifecycle, Gate, Hook, Tool, external fact, or runtime-state ownership;
- security review findings in bundled scripts, filesystem/network use, MCP/tool dependencies, or secret handling;
- version drift, missing owner/consumer, stale evaluation, or supersession/retirement evidence.

Avoid using speculative preferences as improvement evidence.

## 2. Classify The Evidence

| Evidence                                                      | Likely Change                                                                 |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Skill did not trigger for obvious requests                    | Frontmatter description                                                       |
| Skill triggered for adjacent or ordinary work                 | Narrow description and state a discriminating boundary                        |
| Ambiguous requests produce unsafe or broad behavior           | Add bounded clarification/stop behavior and an ambiguous trigger case         |
| Agent loaded too much context                                 | Move detail from `SKILL.md` to `references/`                                  |
| Agent cannot find a needed resource                           | Link it directly from `SKILL.md` or remove/rehome the unused resource         |
| Agent repeated a manual checklist                             | Add a reference hook or checklist                                             |
| Agent rewrote deterministic code                              | Add or improve a script                                                       |
| Agent skipped validation                                      | Add validation rule and smoke command                                         |
| Agent confused loop state with stable rule                    | Keep state in `plan/`, add avoid rule                                         |
| Skill copies another artifact's policy or topology            | Move meaning to the native owner and keep only procedural use guidance        |
| Skill bundles network, filesystem, MCP, or executable effects | Add proportional security/effect review, dependency declaration, and rollback |
| Same-purpose loops diverged in quality                        | Add operation hook or quality gate                                            |
| Multiple copies of a skill diverged or appeared in parallel   | Pick a canonical source before editing; document mirror/update expectations   |
| Adjacent Skills overlap after an update                       | Narrow, split, or consolidate based on coexistence evaluations                |
| Workflow is retired or no accepted consumer remains           | Produce deprecation/retirement candidate with consumer closure and rollback   |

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
- Keep one direct route from `SKILL.md` to each conditional reference; avoid deep reference chains.
- Remove unused resources when evidence shows they are never selected and no consumer requires them.

## 5. Update Skill Metadata And Host Configuration

- Keep folder name and frontmatter `name` identical.
- Ensure `agents/openai.yaml` default prompt mentions `$skill-name`.
- Preserve supported optional frontmatter and existing host invocation/dependency policy unless the change explicitly requires it.
- Do not treat host-specific metadata as the portable Skill contract.

## 6. Evaluate The Exact Candidate

Bind the exact Skill revision to:

- trigger-positive, trigger-negative, and ambiguous prompts;
- coexistence prompts for adjacent active Skills;
- typical, edge, stale/conflicting-context, tool-failure, and adversarial behavior cases;
- deterministic script tests and semantic validation;
- model/host/dependency revisions, evaluator, limitations, and date.

Evaluate observable outcomes and non-compensatory failures. A favorable aggregate score cannot offset unauthorized effects, private-data retention, a missing semantic owner, or broken rollback.

## 7. Report Improvement

Report:

- source evidence;
- changed skill files;
- which future loop behavior should improve;
- validation result;
- selection, coexistence, behavior, and security evaluation result;
- owning Loop or Agent context, intended consumer, lifecycle disposition, and rollback;
- any accepted warning or remaining candidate.
