---
name: loop-skill-improvement
description: Improves an existing Agent Skill from observed reuse evidence. Use when a Skill mis-triggers, overlaps another Skill, loads unnecessary context, misses an artifact ownership boundary, repeats manual work, fails validation or security review, or needs a versioned reuse, coexistence, supersession, or retirement decision.
---

# Loop Skill Improvement

Improve reusable skills from real loop evidence without turning temporary loop state into permanent rules.

This Skill belongs to reusable-artifact lifecycle improvement. It does not own
framework-wide Loop Architecture semantics or lifecycle authority.

## Core Rules

- Start from evidence produced by actual loop use: skipped steps, repeated mistakes, stale references, validation gaps, or duplicated explanations.
- Improve the skill only when the change will help the same-purpose loop run better next time.
- Recheck whether the Skill is still the correct artifact kind and whether its owning Loop or Agent context is explicit. Route policy, topology, lifecycle, Gate, Hook, Tool, MCP, knowledge, external facts, and runtime state back to their native owners.
- Keep loop state in plans; extract only stable guidance, hooks, scripts, or reference material into the skill.
- Prefer tightening trigger descriptions, progressive-disclosure routing, core rules, validation, and deterministic scripts over adding long background.
- Preserve the skill's existing purpose unless the evidence proves the skill boundary is wrong.
- Treat trigger accuracy, task outcome, coexistence, safety, privacy, latency/context cost, and maintainability as separate evaluation dimensions.
- Treat installation, registry presence, shape validation, and one successful use as evidence only; none proves adoption, quality, or promotion.
- Record accepted warnings when a skill intentionally remains broad or migration-friendly.

## Workflow

1. Identify the skill being improved and the loop evidence that motivated the change.
2. Identify the canonical skill directory when duplicate or mirrored copies exist.
3. Audit the Skill with `scripts/loop_skill_audit.py <skill-dir> [--loop-dir <plan-dir>]` and run the portable shape checker.
4. Classify findings with [references/improvement-protocol.md](references/improvement-protocol.md), including artifact ownership, trigger, behavior, resource, security, and lifecycle findings.
5. Compare the Skill against adjacent active Skills and its owning Loop/Agent artifacts. Decide whether to retain, clarify, split, consolidate, supersede, retire, or move misplaced meaning to its native owner.
6. Decide whether to update `SKILL.md`, revise a focused reference, revise a deterministic script, update optional host metadata, or leave the evidence in plans/runtime records.
7. Apply the smallest improvement that changes future behavior without widening the Skill's authority or duplicating a semantic owner.
8. Run trigger-positive, trigger-negative, ambiguous, coexistence, representative behavior, failure, and adversarial cases appropriate to the change.
9. Validate against [references/reuse-quality-gates.md](references/reuse-quality-gates.md). Promote, deprecate, or retire only through a separately owned lifecycle decision with compatibility and rollback evidence.
10. Report evidence, exact Skill revision/files, expected behavior change, validation/evaluation results, canonical source, owner/consumer binding, mirror status, lifecycle disposition, and remaining risks.

## Scripts And Hooks

- Use `scripts/loop_skill_audit.py` before editing a skill that has already been used in a loop.
- Use [references/reuse-quality-gates.md](references/reuse-quality-gates.md) before marking an improved skill ready for future loops.
- Use [references/improvement-protocol.md](references/improvement-protocol.md) to decide whether evidence belongs in `SKILL.md`, `references/`, `scripts/`, or plan documents.
- Use the `skill-extraction` authoring and artifact-boundary references when the improvement changes Skill purpose, placement, or ownership.

## Validation

- Run the audit script on the changed skill.
- Run any new or changed skill scripts with a representative smoke test.
- Run `../skill-extraction/scripts/check_skill_shape.py <skill-dir>` when available.
- Run the containing collection check when the description or Skill boundary changes.
- Evaluate selection and observable task outcomes; do not use exact generated wording as the acceptance oracle.
- Re-audit bundled code, network/filesystem behavior, MCP/tool dependencies, secrets, runtime-private content, and rollback for material changes.
- Run official OpenAI/Codex and open Agent Skills validation when available; otherwise report missing validators separately.

## Avoid

- Do not promote one-loop status or exact implementation history into a skill.
- Do not expand `SKILL.md` when a reference file or script would preserve context better.
- Do not reclassify a policy, Gate, Workflow activity, or reconciliation Loop as a Hook merely because it runs near a checkpoint.
- Do not change a skill's trigger boundary just to cover unrelated work.
- Do not mark a Skill improved from shape validation alone or after testing only trigger-positive prompts.
- Do not auto-edit mirrors, generated registries, installed copies, or consumers without an explicit migration/synchronization decision.
