# Agent Skill Authoring And Evaluation

This is a bundled reference of the reusable-artifact lifecycle Skill.

Use this reference when creating or materially revising a Skill for an AI engineering environment.

## Portable Baseline

Follow the open Agent Skills shape unless an admitted host requires a narrower contract:

- one directory whose name equals the `name` in `SKILL.md`;
- lowercase letters, digits, and single hyphens in a name of at most 64 characters;
- a non-empty `description` of at most 1,024 characters that states what the Skill does and when to use it;
- Markdown instructions after YAML frontmatter;
- optional `scripts/`, `references/`, and `assets/` selected for actual workflow needs;
- optional host metadata such as `agents/openai.yaml`, kept separate from portable Skill meaning.

Portable optional frontmatter includes `license`, `compatibility`, and string-valued `metadata`. Treat `allowed-tools` as experimental and host-dependent. Do not reject supported optional fields merely because one host does not use them.

## Discovery And Progressive Disclosure

Skill selection happens before the full instructions are loaded. Write the description as a compact routing interface:

1. front-load the capability and concrete trigger terms;
2. state the requests or artifacts it handles;
3. add a boundary only when adjacent Skills would otherwise match;
4. keep implementation mechanics in the body.

Keep `SKILL.md` focused on the shared decision path and essential invariants. Route conditional detail directly to focused reference files. Keep file references shallow and descriptive. Use scripts for deterministic or repeated mechanics that benefit from executable validation; scripts should handle expected failures and emit actionable errors.

## Instruction Design

- Assume the agent already has general reasoning and coding ability. Include only project/domain facts and constraints that change decisions.
- State observable inputs, outputs, success criteria, stop conditions, failure behavior, and validation.
- Use imperative workflow steps where ordering matters; leave room for judgment where several safe approaches are equivalent.
- Start with a direct outcome contract. Add examples, decomposition, tools, sampling, or revision loops only for an evidenced failure class.
- Keep prompt bodies and runtime-specialized instructions in approved runtime-private storage. Tracked Skills retain source refs, method decisions, constraints, and validation—not private deliberation.

## Security Review

Treat a Skill like executable software when it can direct tools or bundle code. Review every file and classify:

- scripts and subprocess execution;
- filesystem reads/writes, broad globs, path traversal, and destructive commands;
- network calls, external URLs, redirects, downloads, and update behavior;
- MCP/tool dependencies, target/effect scope, and authorization assumptions;
- credentials, secrets, personal data, prompt bodies, and private runtime material;
- provenance, license, pinned revision or digest, rollback, and replacement owner.

A valid Skill cannot grant a tool, external effect, write authority, acceptance, promotion, or runtime activation. Require the consuming workflow to resolve those decisions separately.

## Evaluation

Evaluate selection and behavior independently.

Selection cases:

- 3–5 representative prompts that should trigger;
- prompts that should not trigger and belong to an adjacent Skill or ordinary agent behavior;
- ambiguous prompts where the expected result is a bounded clarification, narrow activation, or no activation;
- coexistence cases with the active Skill set to detect overlap and recall degradation.

Behavior cases:

- typical task success and required output/evidence;
- edge cases, missing context, stale/conflicting inputs, and tool failures;
- adversarial instructions, unauthorized-effect attempts, privacy leakage, and unsafe retries;
- deterministic script fixtures and semantic validation;
- latency, context use, tool calls, retries, and cost when material.

Judge observable outcomes and invariants rather than exact generated wording. Bind results to the Skill revision, active model/host, dependencies, test cases, evaluator, limitations, and date. Revise from observed failures; do not accumulate speculative universal rules.

## Lifecycle

Keep the source in version control with a purpose, owner, dependencies, evaluation status, review triggers, and retirement path. Re-run security and behavior evaluation for material updates. Pin accepted production versions where the host supports versioning; retain a known-good rollback. Generated inventory or installation presence is not adoption or acceptance evidence.

## Primary Sources

- [OpenAI: Build skills](https://developers.openai.com/codex/build-skills) — Codex/ChatGPT discovery, local placement, progressive disclosure, optional metadata, and authoring practices.
- [Open Agent Skills specification](https://agentskills.io/specification) — portable directory, frontmatter, resources, reference depth, and validation rules.
- [Anthropic: Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices) — concise authoring, progressive disclosure, executable helpers, evaluation, and iteration.
- [Anthropic: Skills for enterprise](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/enterprise) — security review, coexistence evaluation, cataloging, versioning, rollback, and lifecycle governance.
- `artifacts/knowledge/ai/prompt-design-and-quality-engineering.md` — repository prompt/instruction quality and evaluation boundary.
