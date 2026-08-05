# EM0 Shared Evidence

## Outcome

`PASS` for EM0 evidence collection. This packet freezes the current source baseline for
EM1 owner-contract review. It authorizes no source behavior, public contract, workspace
authority, gate relaxation, or mode activation.

## Run Identity

- `run_id`: `20260805-em0-baseline`
- `observed_on`: `2026-08-05 Asia/Seoul`
- `branch`: `judangs/orca-harness-plugin`
- `revision`: `046c8a6891e201a950ec4f6cba16aedafc846404`
- `origin_main_merge_base`: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- `plan_commit`: `046c8a6 docs(harness): plan execution mode routing rollout`
- `execution_mode`: `local_coordinator_only`
- `product_files_written`: `none`

## Scope

- Conversation route types, judgement, topology, model, tool, approval, control-plane,
  governance, and public read-model projection.
- Chat Gateway route consumers, runtime claim selection, posture mapping, workspace
  readiness, cancellation/session lifecycle, Socket/CLI/public DTO boundaries, and current
  workflow UI events.
- Agent Runtime model/reasoning consumers, dynamic workflow materialization, capability
  aliases, phase-pattern read models, and hard enforcement posture.
- React route DTO copy, live run events/store, dynamic workflow selector, and current
  workflow navigator.
- Current gate-rebootstrap Decision A, Decision B, and G3 status.

## Non-Scope

- No purpose/mode/profile source contract.
- No public Socket/CLI/read-model change.
- No React UI change.
- No provider, tool, MCP, network, sandbox, filesystem, or workspace-authority grant.
- No `development_open` activation and no G3/G3.5 advancement.
- No correction of the gate-rebootstrap Decision B packet.

## Baseline Findings

1. Conversation currently owns runtime decisions through `AgentWorkflowRouteContract` and
   `LlmRouteJudgement`: topology, selected agents, model tier, tool policy, approval,
   governance, control surfaces, and trace are one contract.
2. Deterministic Conversation routing selects `orchestrator_worker` for UI/workspace edit
   targets and `evaluator_optimizer` for other workspace-edit plans.
3. `DesignAlternativeNeed` automatically creates three design-image expectations produced
   by `ui_designer_subagent` for matching UI plan/edit signals.
4. Chat Gateway `requestedWorkAreas()` maps `workspace_edit_plan` to `['front', 'back']`
   and uses those work areas to select a team agent and `autoRoute` declarations.
5. Agent Runtime maps legacy `front`, `frontend`, `backend`, `implementation`, `design`,
   and `ui` capability aliases to expected output kinds. This is a capability
   normalization concern but is currently adjacent to effective materialization.
6. Gateway gate posture mapping requires `workspaceRoot` for a matched
   `development_open` campaign; absence falls back to `enforced` with
   `gate_workspace_root_missing`.
7. Production/default workspace composition binds
   `UnavailableWorkspaceWriteAuthoritySourceService`; the positive path is not available.
8. Gateway has explicit cancellation and route-session closure paths. Mode/session work
   must preserve stop-on-cancel and close-once behavior.
9. React currently duplicates route/topology DTO vocabulary and consumes orchestrator,
   sub-agent, trace, and status snapshot events. Its live graph is not yet a versioned
   mode/loop/pattern observation contract.

## Gate-Rebootstrap State

- Decision A record `132`: `yes`, semantics only; source implementation and positive
  authority remain unauthorized.
- Current Decision B packet `133` SHA-256:
  `4d01258a25eed032e37dcbc98554ca7895feb11743f4913370774996640796ca`.
- Security review `134` SHA-256:
  `61330c9c699f2f19e6c94d849db43035c86d43f0cafafeb8811d6f94552ed41c`;
  verdict `RETURN`, reviewed earlier packet hash
  `07261a1e9257f3d923ec933ac143c814b3a42c755d0d47b4bfbd2fea9aeb4953`.
- Boundary review `135` SHA-256:
  `35264c77c2b237624257e260269d48c47b63ab912b7f924f55a5b211d3748795`;
  verdict `RETURN`, reviewed the same earlier packet hash.
- Therefore current packet `133` has no fresh exact-byte independent security and boundary
  PASS. Decision B is not settled, positive workspace authority is not authorized, and G3
  remains `not_started`.

## Commands

```sh
git status --short --branch
git rev-parse HEAD
git merge-base HEAD origin/main
rg -l "AgentWorkflowRouteContract|LlmRouteJudgement|routeContract|reasoningEffort" \
  apps/components/core-domain/conversation \
  apps/components/generic-sub-domain/chat-gateway \
  apps/components/core-domain/agent-runtime \
  apps/web/react
rg -n "requestedWorkAreas|workspace_edit_plan|DesignAlternativeNeed|ui_designer_subagent|front|back|design" \
  apps/components/core-domain/conversation \
  apps/components/generic-sub-domain/chat-gateway \
  apps/components/core-domain/agent-runtime
shasum -a 256 \
  tmp/harness/gate-policy-rebootstrap/20260727-g3-activation/13{2,3,4,5}-*.md
```

## Known Environment Limitation

`governance/harness/harness-engineering-fitness.mjs` invokes Python compilation. On this
host the default macOS Python cache location is not writable in the sandbox. Validation
must set `PYTHONPYCACHEPREFIX=/tmp/<bounded-cache>`. This is an execution-environment
limitation, not permission to replace or skip the fitness check.

## Output Contracts For EM1

Each owner review receives this packet and `01-consumer-inventory.md`, then produces one
finding packet with:

- reviewed evidence and owner boundary;
- keep/move/compatibility-only/remove classification;
- public compatibility and dependency-direction findings;
- stop conditions and vetoes;
- accepted, rejected, unresolved, and residual-risk findings;
- executor, task/agent ref, timestamps, files written, and provenance check.
