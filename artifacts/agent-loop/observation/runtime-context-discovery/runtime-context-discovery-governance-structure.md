# Runtime Context Discovery Loop Governance Structure

## Purpose

This package defines a reusable, report-only loop for discovering agent, skill,
MCP, and loop capability evidence from a bounded repository and progressively
disclosing only the material needed for a runtime request.

It separates four decisions that must remain independently observable:

1. what capability evidence exists in the selected workspace;
2. what a model or deterministic fallback recommends as relevant;
3. what deterministic policy admits within safety and budget limits;
4. what content was actually materialized and judged sufficient.

A recommendation never grants authority. Disclosure never activates a tool,
MCP server, agent assignment, workspace write, approval bypass, delegation,
commit, or external effect.

## Artifact Layout

```text
artifacts/agent-loop/observation/runtime-context-discovery/
  loop.yaml
  runtime-context-discovery-governance-structure.md
  skill/
    runtime-context-discovery-loop-operation/
      SKILL.md
      references/
        discovery-and-disclosure-protocol.md
```

Runtime reports belong in a caller-selected run artifact or canonical session
ledger. They do not belong inside this reusable source package.

## Context Boundary

Use this loop when a runtime would otherwise preload broad agent, skill, MCP,
or loop instructions, or when current context sufficiency cannot explain which
additional repository evidence is needed.

The loop accepts:

- a workspace root and immutable source revision or digest basis;
- a request summary or runtime purpose;
- repository/module policy references;
- explicit discovery and disclosure budgets;
- current context coverage when the loop is a reload round.

The loop does not accept credentials, raw environment maps, executable MCP
commands, private reasoning, or authority-bearing runtime tokens.

## Governance

Operate the loop in this order:

1. Resolve the workspace root, revision, policy refs, and budgets.
2. Discover only supported sources inside the root and emit sanitized
   `inventory` or `descriptor` records.
3. Give a selector opaque ids and descriptors, never executable source fields.
4. Treat selector output as untrusted candidates.
5. Apply deterministic id, level, duplicate, digest, safety, and budget rules.
6. Materialize only admitted refs and revalidate the source digest.
7. Evaluate sufficiency from the request plus current materialized context.
8. Repeat only while the round and materialization budgets remain.
9. Settle as sufficient, insufficient, exhausted, stale, or blocked and retain
   rejected/unresolved evidence.

An active product plan decides scanner formats, numeric budgets, model adapter,
trace destination, and rollout. This package supplies the reusable ordering and
authority boundary only.

## Disclosure Levels

| Level        | Content                                         | Use                   |
| ------------ | ----------------------------------------------- | --------------------- |
| `inventory`  | opaque id, kind, display name                   | establish what exists |
| `descriptor` | sanitized purpose, summary, tags, source digest | choose relevance      |
| `body`       | admitted instruction excerpt or schema summary  | support reasoning     |

Execution is not a disclosure level in this loop. Existing runtime capability,
approval, sandbox, and tool policy remain the only execution authority.

## Agent Composition

The loop uses the common framework responsibility catalog and project authority
map. `runtime-context-discovery-orchestrator` owns coordination and final
settlement. `context-curator` may recommend a smaller evidence boundary.
`source-evidence-reviewer` independently checks containment, digest, and
sanitization evidence.

The two project profiles are conditional. Neither may mutate source, activate
materialization, grant a tool, create a commit, or widen user/project policy.
Runtime user selection may only narrow these bindings.

## Role Separation

- The orchestrator orders phases, owns deterministic admission application,
  and settles the report. It cannot infer runtime or tool authority.
- The context curator recommends the smallest useful descriptor/body boundary.
  It cannot activate materialization or mutate repository sources.
- The source evidence reviewer validates containment, digest, and sanitization
  evidence independently. It cannot rewrite the recommendation or accept its
  own source changes.
- Product composition remains responsible for concrete scanner, selector,
  materializer, trace, approval, and effective execution policy choices.

## Governance And Guardrail Separation

Governance defines the discover, recommend, admit, materialize, review, and
settle lifecycle and the reports produced at each transition.

Guardrails reject or stop unsafe transitions:

- a path or symlink escapes the declared workspace root;
- the source revision or digest changes between discovery and materialization;
- a candidate id is unknown or duplicated;
- a requested disclosure level exceeds the descriptor ceiling;
- a body, item, round, byte, or token budget would be exceeded;
- a descriptor contains command, environment, credential, authorization, or
  secret-like material;
- a model recommendation attempts to express authority or execution arguments;
- sufficiency cannot be settled within the bounded rounds.

## Guaranteed And Discovered References

Guaranteed local references:

- [loop manifest](./loop.yaml)
- [loop operation skill](./skill/runtime-context-discovery-loop-operation/SKILL.md)
- [discovery and disclosure protocol](./skill/runtime-context-discovery-loop-operation/references/discovery-and-disclosure-protocol.md)
- `artifacts/agents/spec/policy/agent-responsibility.policy.json`
- `artifacts/agents/agent-authority-map.json`

Discovered source evidence:

- active request, plan, workspace root, and source revision;
- current agent profiles, skill packages, MCP descriptors, loop manifests;
- source-specific repository instructions and public runtime contracts;
- current context coverage, validation, and trace evidence.

Do not add current product paths as required package files. A repository adapter
discovers them for each run.

## Governance Fitness

Framework governance owns the common binding contract, lifecycle rules, and
report-only promotion model. Project governance owns profile authority and
module boundaries. The individual run owner supplies root, budget, and output
destination and records stop conditions.

Initial control strength is report-only. A check may become strict only after:

- the replacement path and rollback are documented;
- current formats and intentional exceptions are represented;
- false positives and redaction behavior are reviewed;
- parity evidence proves no authority or public-contract regression;
- a named owner accepts the hard-gate policy.

Run package fitness with:

```sh
python3 artifacts/agent-loop/spec/scripts/check_loop_package.py artifacts/agent-loop/observation/runtime-context-discovery
python3 artifacts/agent-loop/document/documentation-surface/scripts/check_loop_links.py artifacts/agent-loop/observation/runtime-context-discovery
node artifacts/agents/spec/scripts/check_agent_composition.cjs
```

## Reporting

Every completed run reports:

- workspace/revision identity without secret-bearing absolute data;
- discovered counts by kind and disclosure level;
- selector source, candidate ids, confidence, and sanitized reasons;
- admitted/rejected candidates with deterministic reason codes;
- materialized refs, source digests, and size/token estimates;
- sufficiency result, round count, terminal reason, and unresolved evidence;
- policy refs, budgets, validation refs, and report-only status.

Reports contain no private reasoning, credential values, executable command
arguments, or replayable authority.

## Update Rules

- Keep task status and product rollout decisions in active plans, not here.
- Add a source format only with a sanitized descriptor contract and focused
  redaction/containment tests.
- Add a disclosure level only after updating the domain policy, report schema,
  and lifecycle hardening evidence.
- Reuse project agent profiles by reference; do not copy or rename them into
  this package.

## Completion Criteria

The package is ready for report-only use when its manifest resolves the common
and project profile references, the operation protocol is usable without
conversation history, governance and guardrails are distinct, and loop fitness
passes. This does not authorize effective prompt mutation.
