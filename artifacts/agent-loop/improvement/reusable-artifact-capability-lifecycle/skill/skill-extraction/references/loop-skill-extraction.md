# Loop Skill Extraction

This is a bundled reference of the reusable-artifact lifecycle Skill.

Use this when extracting a skill from long-running loop work such as refactors, governance work, architecture migration, or test design.

## Source Review

- Start from the active loop documents and current source files.
- Read the owning Loop's `loop.yaml`, governance, requirements, ports, role refs, Gate bindings, and local checker/Hook bindings before extracting procedure text.
- Separate stable rules from loop state.
- Keep operating/current/next/checklist/work-order/proposal documents in the repository-selected plan boundary.
- Extract only the reusable operation, validation, or judgment pattern.
- If the source is an existing resource skill package, identify the canonical `SKILL.md`, linked `references/`, executable `scripts/`, and `agents/openai.yaml` metadata before extracting or updating.
- Choose one canonical source for extraction and treat other copies as mirrors or migration artifacts until a separate sync task updates them.
- Preserve the Loop as primary functional-requirement and lifecycle owner. The extracted Skill may reference Loop ports and policy but must not copy their meaning.

## What Usually Becomes A Skill

- repeated loop operation protocol;
- plan generation structure;
- a bounded procedure for applying architecture or module governance;
- behavior-preserving test strategy;
- deterministic validation scripts;
- checkpoint hooks that prevent repeated mistakes.

## What Usually Stays In Plans

- current slice status;
- exact file inventory for one module;
- unresolved model-change proposal;
- historical decisions;
- temporary migration ordering;
- diagrams unless the skill is specifically about visual generation.

## Resource Selection

- Put compact trigger and workflow rules in `SKILL.md`.
- Put detailed hook protocols in `references/*hooks.md`.
- Put long templates in `references/*template.md`.
- Put deterministic checks in `scripts/`.
- Add assets only when the skill needs reusable output material.

## Resource Skill Package Shape

- `SKILL.md` is the canonical executable instruction source.
- `references/` contains detailed hooks, templates, examples, and checklists linked from `SKILL.md`.
- `scripts/` contains deterministic checks or repeatable helpers that are smoke-tested before reporting completion.
- `agents/openai.yaml` contains agent/runtime metadata and should reference the skill token when present.
- host metadata is optional and does not become the portable Skill contract.
- Do not infer behavior from unlinked notes or duplicate copies. First identify the canonical skill directory, then update mirrors only through a separate sync task.

## Loop-Derived Skill Checks

- Does the skill still help if the original module name changes?
- Does it tell Codex what to do before editing, before validating, and after a slice?
- Does it avoid turning old loop status into permanent doctrine?
- Does it include enough validation to keep future loops honest?
- Does it state how to handle duplicate copies, mirrors, or migrated shapes without silently editing the wrong artifact?
- Does it name the owning Loop/Agent context, supported application port or capability gap, outputs, stops, failures, and authority non-effect?
- Does it avoid copying requirements, Workflow topology, Agent responsibility, Gate policy, Hook timing, or mutable runtime evidence?
- Does it include positive, negative, ambiguous, and coexistence trigger cases plus representative behavior cases?
