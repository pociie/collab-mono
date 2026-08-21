# Loop Architecture Scripts

## Purpose

Scripts provide deterministic report-only checks for loop architecture and context-specific loop packages.

They support the hook protocols in [../hooks](../hooks/README.md).

## Report-Only First

All checks start as report-only.
Use `--strict` only after a rule has been accepted through lifecycle hardening.

## Standard Commands

Check common loop architecture:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
```

Check one context package:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_package.py <package-path>
```

Check markdown links:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts
```

Check registry consistency:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_registry.py
```

Check local skills:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_skills.py <package-path>
```

Check framework, project and loop-local agent composition bindings:

```sh
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
node artifacts/loop-architecture/scripts/test_check_agent_composition.cjs
```

The composition checker verifies complete project profile mapping; project
profile lifecycle, evidence, skill, stop, model/cost and reporting fields;
fixed and loop-local profile coverage; authority modes; delegation budgets;
coordinator mode; project sources; and human gates. Conditional knowledge,
dynamic-agent, validator and assurance bundles remain human-reviewed until
their report-only rules have representative runtime evidence.

Check a dynamic-agent blueprint, its authority narrowing, knowledge binding,
instruction order, independent validation, lifecycle, and canonical digest:

```sh
node artifacts/loop-architecture/package/dynamic-agent-composition-contract/scripts/check_dynamic_agent_blueprint.cjs \
  <dynamic-agent-blueprint.json>
node --test \
  artifacts/loop-architecture/package/dynamic-agent-composition-contract/scripts/test_check_dynamic_agent_blueprint.cjs
```

The checker is report-only. It does not prove that a coverage gap is true,
create or dispatch an agent, accept a Projection, or promote a profile.

Check one source-managed agent capability package and ensure the legacy
personal-agent tree stays retired:

```sh
python3 artifacts/loop-architecture/package/agent-capability-package/scripts/check_agent_capability_package.py \
  --package artifacts/agents/work-area --strict
python3 artifacts/loop-architecture/package/agent-capability-package/scripts/test_check_agent_capability_package.py
```

This validates source references and default-deny MCP shape. It does not load a
provider, execute initialization scripts, or grant assignment authority.

Check report-only AI execution mode, capability, evidence, coordinator, and
architecture-pattern references:

```sh
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
node artifacts/loop-architecture/scripts/test_check_ai_execution_contract.cjs
```

This checker validates catalog consistency only. It does not prove runtime
support, grant capabilities, select agents, or promote report-only policy.

Check Git operation readiness:

```sh
python3 artifacts/loop-architecture/scripts/check_git_operation.py --base origin/main --format markdown
```

Check an explicit same-repository, fork, or external-repository delivery target:

```sh
python3 artifacts/loop-architecture/scripts/check_git_operation.py \
  --base <base-remote>/<base-branch> \
  --base-repository <owner/repository> \
  --base-remote <base-remote> \
  --expected-base-sha <full-base-commit> \
  --push-remote <push-remote> \
  --head-repository <owner/repository> \
  --head-branch <integration-branch> \
  --pr-repository <owner/repository> \
  --pr-base <base-branch> \
  --all-worktrees \
  --format markdown
```

Passing any delivery-target option activates completeness checks for the whole
contract. The checker verifies local refs, exact base identity, remote URLs,
head-branch identity, worktree status, and branch policy. It remains
provider-neutral: existing PR lookup, repository permission, review state, and
CI status require separate provider evidence.

Test the Git operation and delivery-target checker:

```sh
python3 artifacts/loop-architecture/scripts/test_check_git_operation.py
```

Validate a provider-neutral knowledge context packet and proposed change set:

```sh
python3 artifacts/loop-architecture/package/knowledge-context-contract/scripts/check_knowledge_contract.py \
  --context <knowledge-context.json> \
  --change-set <knowledge-change-set.json> \
  --format markdown
python3 artifacts/loop-architecture/package/knowledge-context-contract/scripts/test_check_knowledge_contract.py
```

The checker validates identities, source-backed claims, freshness selection,
portable locators, optimistic update rules, role separation, and the
non-authority boundary. It performs no retrieval or publication.

Decide whether a writer may use the current worktree and report interruption
or retirement settlement:

```sh
python3 artifacts/agent-loop/operation/shared-worktree-coordination/scripts/worktree_settlement.py \
  --repo-root . \
  --input <worktree-settlement-input.json> \
  --format markdown
```

The settlement checker reads actual Git state and captured provider-neutral
Orca/runtime evidence. It reports routing and recovery decisions but does not
create children, transfer claims, close terminals, integrate commits, or remove
worktrees.

Check worktree, Run, canonical session, worker, gate, projection, delivery, and
activation convergence from a normalized public snapshot:

```sh
python3 artifacts/loop-architecture/scripts/check_runtime_operation_convergence.py <snapshot.json>
python3 artifacts/loop-architecture/scripts/check_runtime_operation_convergence.py <snapshot.json> --format json
python3 artifacts/loop-architecture/scripts/test_check_runtime_operation_convergence.py
```

The snapshot contract is defined by
[Runtime Operation Convergence Contract](../package/runtime-operation-convergence-contract.md).
Adapters assemble it from public runtime read APIs and CLI JSON. The checker
does not read raw SQLite, edit projections, settle tasks, release workers,
resolve gates, close sessions, or change activation.

Check the report-only work-history, checkpoint, and recovery vocabulary:

```sh
python3 artifacts/loop-architecture/scripts/check_work_history_contract.py
```

Check how source contributions and their invariants reached an integration
candidate:

```sh
python3 artifacts/loop-architecture/scripts/check_semantic_contribution_reconciliation.py \
  <semantic-contribution-reconciliation.json>
python3 artifacts/loop-architecture/scripts/test_check_semantic_contribution_reconciliation.py
```

The semantic contribution checker verifies terminal dispositions, full commit
refs, stronger-current evidence, invariant-to-target and validation mappings,
decision or follow-up authority, privacy-safe fields, and readiness consistency.
It does not inspect hidden reasoning, choose conflict outcomes, modify Git, or
promote a pull request.

Check that a planned roadmap, current completion state, dormant representative
run, problem dispositions, and solution ledger do not contradict one another:

```sh
python3 artifacts/loop-architecture/scripts/check_completion_successor_reconciliation.py \
  --plan-directory docs/plan/agent-operation/hitl-optimization-gates-architecture \
  --readiness docs/report/hitl-optimization-gates-architecture/phase-50-calibration-manifest.json \
  --representative-run docs/report/hitl-optimization-gates-architecture/phase-50-representative-calibration-run.json \
  --problem-report docs/report/hitl-optimization-gates-architecture/problem.md \
  --solution-report docs/report/hitl-optimization-gates-architecture/solution.md \
  --pretty
python3 artifacts/loop-architecture/scripts/test_check_completion_successor_reconciliation.py
```

The reconciliation checker is report-only. It rejects fabricated formal phase
execution, dormant successors presented as remaining work, implicit collection
selection, and stale `planned` problem dispositions after requested-scope
completion. It grants no phase, review, collection, freeze, delivery, or
adoption authority.

Check one post-completion successor and reusable agent/persona architecture:

```sh
node artifacts/loop-architecture/package/successor-activation-contract/scripts/check_successor_activation.cjs \
  artifacts/loop-architecture/package/successor-activation-contract/examples/successor-activation.example.json
node --test \
  artifacts/loop-architecture/package/successor-activation-contract/scripts/test_check_successor_activation.cjs
```

The successor checker rejects generic continuation as selection,
planned-as-unfinished and dormant-as-remaining recurrence, persona-human
substitution, incompatible review-role collapse, premature freeze, and
implicit collection, Git, runtime, provider, or hard-gate effects. It grants no
selection, participant, review, source, Git, provider, runtime, or acceptance
authority.

Check a revision-bound objective-change envelope and its per-assignment
delivery/acknowledgement convergence:

```sh
python3 artifacts/loop-architecture/package/work-objective-change-contract/scripts/check_work_objective_change.py \
  --input <work-objective-change.json> --format markdown
python3 artifacts/loop-architecture/package/work-objective-change-contract/scripts/test_check_work_objective_change.py
```

The checker validates identities, revision freshness, delivery receipts,
acknowledgement coverage, ready-state lifecycle evidence, and sensitive-field
exclusion. It is report-only and performs no transport or orchestration action.

Check canonical engineering terms, ambiguous aliases, and provider mappings:

```sh
python3 artifacts/loop-architecture/scripts/check_engineering_ubiquitous_language.py
python3 artifacts/loop-architecture/scripts/test_check_engineering_ubiquitous_language.py
```

Check a selected external-tool adapter or procedural-extension manifest:

```sh
python3 artifacts/loop-architecture/package/tool-adapter-contract/scripts/check_tool_adapter_manifest.py \
  --input <tool-adapter-manifest.json>
python3 artifacts/loop-architecture/package/tool-adapter-contract/scripts/test_check_tool_adapter_manifest.py
```

Check a portable external-tool operation binding and its ambient versus exact-
recipient event boundary:

```sh
python3 artifacts/loop-architecture/package/tool-adapter-contract/scripts/check_external_tool_operation_binding.py \
  --input artifacts/loop-architecture/package/tool-adapter-contract/examples/external-tool-operation-binding.ambient-notice.example.json
python3 artifacts/loop-architecture/package/tool-adapter-contract/scripts/check_external_tool_operation_binding.py \
  --input artifacts/loop-architecture/package/tool-adapter-contract/examples/external-tool-operation-binding.targeted-lifecycle.example.json
python3 artifacts/loop-architecture/package/tool-adapter-contract/scripts/test_check_external_tool_operation_binding.py
```

These checks are narrow and report-only. They validate contract structure,
ambient non-actionability, exact lifecycle recipients, operation gates,
authority ceilings and portable privacy boundaries. They do not scan all prose,
resolve an adapter, route an event, execute a tool or activate an effect.

Check an operational observation snapshot against the common metric catalog:

```sh
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/check_operational_observation.py \
  --input <operational-observation-snapshot.json> --strict
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/test_check_operational_observation.py
```

The checker validates population, catalog, ratio, distribution, source,
data-quality, privacy, signal, and authority boundaries. It does not query
runtime providers, mutate operation state, or activate a threshold.

Check a high-cardinality workflow-pattern observation before projecting bounded
metrics:

```sh
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/check_workflow_pattern_observation.py \
  --input <workflow-pattern-observation.json> --strict
python3 artifacts/loop-architecture/package/operational-observability-contract/scripts/test_check_workflow_pattern_observation.py
```

This checker separates selection, activation, completion, acceptance, and
convergence; verifies pattern-specific bindings and completion-delivery
receipts; and rejects token/cost attribution through incomplete joins. It is
report-only and performs no lifecycle reconciliation.

Check a GitHub work-item graph snapshot without calling GitHub or Orca:

```sh
python3 artifacts/loop-architecture/package/github-work-item-contract/scripts/check_github_work_item_graph.py \
  --input <graph.json> --format markdown
python3 artifacts/loop-architecture/package/github-work-item-contract/scripts/test_check_github_work_item_graph.py
```

The checker keeps GitHub, execution, contribution, authority, and external
effect states separate. Add `--strict` only for an accepted packet or gate.

Review one plan for execution-readiness and cost signals:

```sh
python3 artifacts/loop-architecture/scripts/review_plan_readiness.py <plan-path>
python3 artifacts/loop-architecture/scripts/review_plan_readiness.py <plan-path> --format json
```

Smoke-test the analyzer:

```sh
python3 artifacts/loop-architecture/scripts/test_review_plan_readiness.py
```

Run combined fitness:

```sh
python3 artifacts/loop-architecture/scripts/loop_fitness.py <package-path>
```

## Script Boundaries

- Scripts may report missing files, stale links, shape issues, and suspicious context leakage.
- Scripts may report branch, worktree, dirty-checkout, remote-base, push, and pull request readiness signals.
- Scripts may report runtime-view convergence, stale startup evidence,
  acceptance-gate binding, immutable decision projection parity, and activation
  ordering from normalized public snapshots.
- Scripts must not choose architecture direction.
- Readiness metrics and thresholds are advisory; a coordinator owns the active
  slice and readiness decision.
- Scripts must not hard-code one context package as the default rule.
- Context-specific hard gates belong in the context package, not in common scripts.
