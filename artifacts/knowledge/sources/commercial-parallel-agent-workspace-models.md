# Commercial Parallel Agent Workspace Models

## Knowledge Identity

- Knowledge ID: `knowledge:source:commercial-parallel-agent-workspace-models`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `commercial agent products and distributed coordination controls relevant to concurrent writers, shared workspaces, session UI and prompt routing`
- Owners: `agent-operation knowledge owner and independent architecture reviewer`
- Tags: `agent, worktree, workspace, parallel-session, isolation, lease, locking, UI, orchestration`
- Last reviewed: `2026-08-14`
- Review cadence: `60 days or on a cited provider concurrency, session, worktree or sandbox contract change`
- Content revision: `official source comparison observed 2026-08-14`
- Reuse role: `supporting isolation, UI and capacity evidence; not the primary conflict-propagation model`

## Summary

Commercial coding-agent products support parallel work primarily by isolating
writers into worktrees, branches, cloud sandboxes or virtual machines. Some
products also provide a central session list, task list, coordinator/teammate
messages and per-session change review. These are useful UI and orchestration
patterns, but they do not establish that two autonomous sessions can safely
mutate one dirty checkout.

The bounded project inference is therefore: use provider isolation for
independent contributions; if a product deliberately supports writers in one
checkout, add project-owned admission, exclusive resource claims, optimistic
freshness checks, dirty-change attribution, repository-global command
serialization and one integration owner. A chat/session identifier or a lease
row without enforced conditional acquisition is not sufficient.

This page does not model request replacement, withdrawal, read/write conflict,
propagation loops or intended-to-operational convergence. Use
`knowledge:source:network-control-plane-conflict-propagation-models` as the
primary source analysis for those concerns.

## Scope And Applicability

Use this analysis when selecting isolation versus same-worktree coordination,
designing a session/work UI, defining prompt/task ingress, or evaluating claim,
lease, locking and backpressure controls. It compares current official product
and coordination-system documentation, not implementations or wire protocols.
Apply it through the current project owner contracts and fresh runtime/Git
evidence. It cannot establish that a cited product or this repository currently
enforces same-checkout writer isolation.

## Commercial Product Comparison

| Product model                     | Parallel execution boundary                                                   | Coordination and UI                                                                 | Transfer/integration shape                              | Applicable lesson                                                          | Important limitation                                                                                          |
| --------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| OpenAI Codex worktrees            | separate Git checkout and branch per task/chat                                | project worktree selection and independent chat context                             | changes return through Git branch/worktree flow         | prefer filesystem isolation for independent writers                        | does not define safe concurrent mutation inside one checkout                                                  |
| Claude Code parallel agents/teams | subagents, independent sessions and worktrees depending on collaboration need | lead, teammates, shared task list and messages                                      | explicit task ownership and result fan-in               | central coordination and independent assignments make progress legible     | agent teams are experimental; shared task state does not itself enforce file ownership                        |
| Cursor agents                     | isolated worktrees/branches or isolated cloud VMs for parallel tasks          | background/cloud task status and handoff                                            | branch-based review and integration                     | isolate execution and make handoff an explicit state                       | local agents can still conflict or compete for resources; sandboxing adds compatibility and operational cost  |
| GitHub Copilot agents             | local repo/worktree or temporary firewalled cloud environment                 | agent session surfaces, changes and pull-request review                             | branch and pull request with human oversight            | constrained branches, review and permission boundaries reduce blast radius | PR isolation defers semantic conflicts to review/integration and is not same-checkout enforcement             |
| VS Code agent sessions            | separate or shared workspace/worktree, including multiple independent chats   | central session list, active session, chat, changes/files and side-by-side sessions | session-specific review, validation and commit surfaces | one canonical session UI can separate status, context and changed files    | same-workspace chats are a product capability, not documented hard exclusion over path/domain/resource claims |

The comparison is based on official [Codex worktree documentation](https://learn.chatgpt.com/docs/environments/git-worktrees),
[Claude Code parallel agent guidance](https://code.claude.com/docs/en/agents),
[Claude Code agent teams](https://code.claude.com/docs/en/agent-teams),
[Claude Code worktrees](https://code.claude.com/docs/en/worktrees),
[Cursor multitask/worktree notes](https://cursor.com/changelog/04-24-26),
[Cursor agent isolation analysis](https://cursor.com/blog/agent-computer-use),
[Cursor sandboxing analysis](https://cursor.com/blog/agent-sandboxing),
[GitHub Copilot agent responsible-use guidance](https://docs.github.com/en/copilot/responsible-use/agents),
and [VS Code Agents window documentation](https://code.visualstudio.com/docs/agents/run/agents-window).

## Coordination-Control Comparison

Commercial agent UI is not the only relevant production precedent. Systems
that protect shared mutable state expose stricter controls:

| Control model                          | Production behavior                                                                                                                                              | Project translation                                                                                                                               |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kubernetes Lease and `resourceVersion` | holder identity, acquire/renew time, duration and transitions are stored; concurrent acquisition uses optimistic version checks so one update succeeds           | bind a writer claim to holder, epoch, claim digest, expiry and observed version; reject stale acquisition rather than trusting the latest message |
| Terraform state locking                | write-capable operations acquire a backend lock; failed acquisition stops the operation; lock IDs guard unlock and unsafe force-unlock is explicitly discouraged | repository-global resources need fail-closed locks, opaque ownership receipts and no automatic stealing or forced release                         |
| Central operation queue                | HCP Terraform can queue operations while a prior run awaits approval                                                                                             | admit writers according to reviewer/integration capacity, not available agent slots                                                               |

Sources are the official [Kubernetes Lease concept](https://kubernetes.io/docs/concepts/architecture/leases/),
[coordinated leader election](https://kubernetes.io/docs/concepts/cluster-administration/coordinated-leader-election/),
[Kubernetes API resource-version semantics](https://kubernetes.io/docs/reference/using-api/api-concepts),
[Terraform state locking](https://developer.hashicorp.com/terraform/language/state/locking),
[state-store locking requirements](https://developer.hashicorp.com/terraform/plugin/framework/state-stores/implementation),
and [remote state teamwork guidance](https://developer.hashicorp.com/terraform/language/state/remote).

## Knowledge Claims

| Claim ID                                         | Epistemic kind | Reusable roles     | Statement                                                                                                                                                                                 | Confidence  | Source refs                                                                                                                    |
| ------------------------------------------------ | -------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `claim:parallel-workspace:isolation-default`     | fact           | rule, constraint   | Compared coding-agent products predominantly isolate independent writers with worktrees, branches, sandboxes or VMs.                                                                      | high        | `source:openai:codex-worktrees`, `source:anthropic:parallel-agents`, `source:cursor:isolation`, `source:github:copilot-agents` |
| `claim:parallel-workspace:ui-not-authority`      | inference      | interface, risk    | A session list, task list, terminal panel or change view improves observability but does not prove exclusive mutation ownership.                                                          | high        | `source:vscode:agents-window`, `source:anthropic:parallel-agents`, `source:local:request-contract`                             |
| `claim:parallel-workspace:shared-checkout-gap`   | inference      | risk, constraint   | Same-workspace chat support cannot be generalized into safe same-checkout parallel writes without a separate enforcement and attribution contract.                                        | high        | `source:vscode:agents-window`, `source:local:shared-worktree`                                                                  |
| `claim:parallel-workspace:lease-conditional`     | fact/inference | interface, rule    | A useful claim lease needs holder, freshness and conditional acquisition evidence; an expiry timestamp alone is not exclusive ownership proof.                                            | high        | `source:kubernetes:lease`, `source:kubernetes:resource-version`, `source:terraform:state-locking`                              |
| `claim:parallel-workspace:global-serialization`  | inference      | rule, constraint   | Git index/ref mutation, dependency graph changes, generators, migrations and root formatting behave as shared resources and should remain single-owner even when file edits are disjoint. | high        | `source:terraform:state-locking`, `source:local:shared-worktree`                                                               |
| `claim:parallel-workspace:capacity-backpressure` | fact/inference | constraint, metric | Parallel writer admission should be bounded by review and integration capacity; central queues are a safer response to saturation than unbounded starts.                                  | medium-high | `source:terraform:remote-state`, `source:local:engineering-model`                                                              |

## Sources And Provenance

| Source ID                            | Authority        | Locator                                                                                                                                                                                       | Observation                                            | Supports                                                       | Limitations                                                         |
| ------------------------------------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------- | ------------------------------------------------------------------- |
| `source:openai:codex-worktrees`      | primary-external | [Codex Git worktrees](https://learn.chatgpt.com/docs/environments/git-worktrees)                                                                                                              | official OpenAI documentation, observed 2026-08-14     | independent chats, separate checkout/branch                    | OpenAI product behavior, not project mutation authority             |
| `source:anthropic:parallel-agents`   | primary-external | [Run agents in parallel](https://code.claude.com/docs/en/agents), [agent teams](https://code.claude.com/docs/en/agent-teams), [worktrees](https://code.claude.com/docs/en/worktrees)          | official Anthropic documentation, observed 2026-08-14  | collaboration selection, tasks/messages, worktree isolation    | teams are experimental and provider-specific                        |
| `source:cursor:isolation`            | primary-external | [Multitask changelog](https://cursor.com/changelog/04-24-26), [agent isolation](https://cursor.com/blog/agent-computer-use), [sandboxing](https://cursor.com/blog/agent-sandboxing)           | official Cursor pages, observed 2026-08-14             | worktree/VM isolation and sandbox tradeoffs                    | product/blog description, not a formal ownership protocol           |
| `source:github:copilot-agents`       | primary-external | [Responsible use of Copilot agents](https://docs.github.com/en/copilot/responsible-use/agents)                                                                                                | official GitHub documentation, observed 2026-08-14     | session environments, branch/PR review and human oversight     | cloud/local agent capabilities vary                                 |
| `source:vscode:agents-window`        | primary-external | [VS Code Agents window](https://code.visualstudio.com/docs/agents/run/agents-window)                                                                                                          | official Microsoft documentation, observed 2026-08-14  | shared-workspace sessions, active UI session and changes view  | does not document hard per-path write enforcement                   |
| `source:kubernetes:lease`            | primary-external | [Leases](https://kubernetes.io/docs/concepts/architecture/leases/) and [coordinated leader election](https://kubernetes.io/docs/concepts/cluster-administration/coordinated-leader-election/) | official Kubernetes documentation, observed 2026-08-14 | holder, renewal, duration, transition and conditional election | distributed controller coordination, not filesystem writes          |
| `source:kubernetes:resource-version` | primary-external | [Kubernetes API concepts](https://kubernetes.io/docs/reference/using-api/api-concepts)                                                                                                        | official Kubernetes documentation, observed 2026-08-14 | change detection and optimistic freshness token                | API-object consistency semantics require a project adapter          |
| `source:terraform:state-locking`     | primary-external | [State locking](https://developer.hashicorp.com/terraform/language/state/locking) and [state stores](https://developer.hashicorp.com/terraform/plugin/framework/state-stores/implementation)  | official HashiCorp documentation, observed 2026-08-14  | fail-closed write locks, lock ID and consistency               | serializes a state object rather than multiple disjoint file claims |
| `source:terraform:remote-state`      | primary-external | [Remote state and teamwork](https://developer.hashicorp.com/terraform/language/state/remote)                                                                                                  | official HashiCorp documentation, observed 2026-08-14  | central queue and approval backpressure                        | commercial Terraform workflow, not agent session UI                 |
| `source:local:request-contract`      | owner-document   | [Worktree Request Coordination Contract](../../agent-loop/work/shared-worktree-coordination/worktree-request-coordination-contract.md)                                                                           | repository candidate 2026-08-14                        | request/objective/session fan-in                               | remains report-only                                                 |
| `source:local:shared-worktree`       | owner-document   | [Shared Worktree Coordination Contract](../../agent-loop/work/shared-worktree-coordination/contract.md)                                                                             | current repository revision                            | physical/semantic claims and integration boundary              | enforcement adapter is outside this source analysis                 |
| `source:local:engineering-model`     | owner-document   | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)                                                                                                      | current repository revision                            | correctness, recoverability and bounded concurrency priorities | not runtime or acceptance authority                                 |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `request-coordination implementation owner against official provider and coordination-system documentation`
- Method: `official-source comparison, capability-versus-guarantee separation, contradiction preservation and local authority review`
- Residual uncertainty: `provider implementations can change; same-checkout mutation enforcement is not proven for the cited agent UIs; no project runtime capability has been promoted`

## Bounded Supporting Implications

- Independent work with separate review or commit identity remains isolated.
- Same-logical-worktree parallelism needs a project-owned control plane and
  private candidate/write-broker boundary; commercial chat concurrency alone
  does not provide either.
- Current dirty paths must be attributable to active claims; an unowned change
  freezes the cohort without automatic revert.
- Lease expiry causes `stale` and human/coordinator recovery. It does not grant
  another session authority to steal or erase the old contribution.
- One integration owner serializes repository-global commands, freezes the
  cohort, validates the combined diff and creates the bounded contribution.

## Relationships

- `knowledge:operation:worktree-multi-session-request-coordination`
- `knowledge:operation:bounded-parallel-lane-planning`
- `knowledge:operation:event-driven-orchestration`
- `knowledge:source:network-control-plane-conflict-propagation-models`
- [Worktree Request Coordination Contract](../../agent-loop/work/shared-worktree-coordination/worktree-request-coordination-contract.md)
- [Shared Worktree Coordination Contract](../../agent-loop/work/shared-worktree-coordination/contract.md)
- [Same-Worktree Parallel Writer Plan](../../../docs/plan/agent-operation/worktree-request-coordination/same-worktree-parallel-writer-model-plan.md)

## Retrieval Cues

`commercial agent parallel sessions`, `Codex worktree`, `Claude agent team`,
`Cursor cloud agent`, `Copilot agent sandbox`, `VS Code multiple chats same
worktree`, `same checkout writers`, `lease`, `resourceVersion`, `state lock`,
`writer cohort`, `dirty attribution`.

## Unknowns And Conflicts

- The cited products expose different identities, trust boundaries and
  delivery semantics; similar UI labels are not API compatibility.
- VS Code documents shared-workspace sessions, while other products emphasize
  isolation. This is a capability difference, not proof that either product
  supplies this project's claim enforcement.
- Filesystem monitors can observe a mutation after it occurs. Without a
  pre-mutation capability boundary they provide detection, not prevention.
- Path claims cannot detect every semantic dependency. Domain/resource claims
  and combined validation remain necessary and can still be incomplete.

## Invalidation And Refresh

Refresh when a cited provider changes session isolation, worktree, sandbox,
task/message, review or write-enforcement behavior; when Kubernetes or
Terraform changes the cited concurrency semantics; or when this project
promotes a runtime claim-enforcement capability.

## Non-Authority Boundary

This analysis cannot start or stop an agent, acquire or release a claim, send a
prompt, mutate source or Git, approve a goal change, accept a contribution, or
promote same-worktree parallel writing.

## Change History

- 2026-08-14: Added the commercial agent workspace comparison, production
  locking precedents, limitations and selected project implications.
- 2026-08-14: Corrected its role to supporting isolation/UI evidence and routed
  propagation, read/write conflict and convergence design to the network
  control-plane source analysis.
