# Agentic Workspace Runtime Memory

## Knowledge Identity

- Knowledge ID: `knowledge:operation:agentic-workspace-runtime-memory`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `operation of ignored runtime memory across Codex runs, Orca worktrees, Git branches, checkpoints, handoffs, recovery, and reusable publication`
- Owners: `runtime operation governance, worktree lifecycle owner, source-control owner, and knowledge publication owner`
- Tags: `memory, worktree, Orca, Codex, Git, checkpoint, handoff, recovery, archive, privacy`
- Last reviewed: `2026-08-23`
- Review cadence: `90 days or on Codex, Orca, Git worktree, runtime schema, archive, recovery, or privacy-policy change`
- Content revision: `agentic-workspace-runtime-memory/v2`

## Summary

Agentic engineering memory is not one folder and not one model conversation.
It is a responsibility split across canonical runtime facts, replaceable
projections, source-control state, orchestrator observations, immutable
handoffs, ignored local preservation, and sanitized reusable knowledge.

Keep one canonical active `.collab/memory` root per worktree. When history must
be viewed across worktrees, inventory it by source identity and digest, preserve
variants under separate namespaces, and require an explicit recovery or
publication decision before anything becomes active or reusable. Never copy a
peer root over the current root and never let the newest timestamp, Orca card,
terminal, branch, commit, or file count select the resume target by itself.

## Scope And Applicability

Use this page when a task asks to inspect past work, collect `.collab/memory`
from several worktrees, resume interrupted work, transfer work between Codex
runs, retire an Orca worktree, or make recurring instructions durable.

This page supplies operating knowledge. Normative authority remains in the
linked loop-architecture contracts, runtime schema, accepted plan, and current
human or integration decision.

## Knowledge Claims

| Claim ID                                         | Kind           | Statement                                                                                                                                                                                                                         | Confidence | Source refs                                                                                               |
| ------------------------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------- |
| `claim:workspace-memory:instruction-persistence` | fact           | Codex constructs its AGENTS.md instruction chain once per run/session, so concise tracked routing is the supported way to make future runs rediscover project rules.                                                              | high       | `source:openai:agents-md`                                                                                 |
| `claim:workspace-memory:worktree-separation`     | fact           | Worktrees share repository metadata but have separate checked-out files and per-worktree state; ignored files do not automatically become a repository-wide memory store.                                                         | high       | `source:openai:worktrees`, `source:git:worktree`                                                          |
| `claim:workspace-memory:canonical-active-root`   | owner-decision | This project permits only `<workspace>/.collab/memory` as the active runtime root and treats the transactional store as canonical over JSON/Markdown projections.                                                                 | high       | `source:local:runtime-session`                                                                            |
| `claim:workspace-memory:axis-separation`         | owner-decision | Git worktree, contribution, work session, assignment, control-plane, external-effect, archive, and delivery states must be observed separately.                                                                                   | high       | `source:local:worktree-lifecycle`, `source:local:work-history`                                            |
| `claim:workspace-memory:peer-boundary`           | owner-decision | Partial peer memory is not shared truth; only a digest-bound published handoff or context capsule may cross an assignment boundary.                                                                                               | high       | `source:local:runtime-session`, `source:local:handoff-resume`                                             |
| `claim:workspace-memory:archive-role`            | inference      | A local archive can preserve otherwise ignored evidence only when it is outside the active root, namespaced by source, digest-bound, non-overwriting, sensitivity-aware, and explicitly non-authoritative.                        | high       | `source:local:runtime-session`, `source:local:work-history`, `source:local:baseline-2026-08-14`           |
| `claim:workspace-memory:collision-policy`        | inference      | Same-relative-path files from different worktrees must be treated as variants; differing digests are a conflict signal, not an instruction to choose the newest file.                                                             | high       | `source:local:baseline-2026-08-14`, `source:local:workspace-memory-governance`                            |
| `claim:workspace-memory:knowledge-publication`   | owner-decision | Raw runtime content remains local or in an approved classified store; only sanitized, source-linked, reusable claims belong in `artifacts/knowledge/**`.                                                                          | high       | `source:local:knowledge-governance`, `source:local:work-history`                                          |
| `claim:workspace-memory:class-destinations`      | owner-decision | Working, session-episodic, semantic, procedural, and recovery memory have different owners and destinations; a loop may bind their refs but must not collapse them into one writable store.                                       | high       | `source:local:ai-execution-envelope`, `source:local:runtime-session`, `source:local:knowledge-governance` |
| `claim:workspace-memory:promotion-gate`          | owner-decision | A model or tool observation is a sourced context delta first; durable episodic append, reusable semantic publication, procedural instruction change, and recovery checkpoint each require their own destination-owner transition. | high       | `source:local:ai-execution-envelope`, `source:local:work-history`, `source:local:knowledge-governance`    |

## Sources And Provenance

| Source ID                                  | Authority           | Locator                                                                                                                                      | Revision or observation                             | Supports                                                                   | Limitations                                                              |
| ------------------------------------------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `source:openai:agents-md`                  | primary-external    | [Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)                                           | official OpenAI documentation observed 2026-08-14   | instruction discovery and per-run rebuild                                  | Does not define this repository's runtime memory.                        |
| `source:openai:worktrees`                  | primary-external    | [Codex Git worktrees](https://learn.chatgpt.com/docs/environments/git-worktrees)                                                             | official OpenAI documentation observed 2026-08-14   | independent Codex worktree chats, ignored-file and handoff boundaries      | Codex-managed behavior is not Orca behavior.                             |
| `source:git:worktree`                      | primary-external    | [`git-worktree` documentation](https://git-scm.com/docs/git-worktree)                                                                        | official Git documentation observed 2026-08-14      | linked worktree mechanism and shared repository metadata                   | Git does not define session or recovery authority.                       |
| `source:local:orca-cli`                    | runtime-observation | `orca skills get orca-cli`, `orca status --json`, `orca worktree current --json`                                                             | Orca 1.4.180 observed 2026-08-14                    | current selectors, worktree metadata, terminal and lifecycle observation   | Control-plane projection; not canonical runtime or Git authority.        |
| `source:local:runtime-session`             | owner-document      | [Runtime Work Session Governance](../../agent-loop/work/session-handoff-resume/runtime-work-session-governance.md)                           | current branch revision                             | canonical root, ledger, projections, peer boundary, sensitive-content rule | Runtime implementation may lag report-only contracts.                    |
| `source:local:worktree-lifecycle`          | owner-document      | [Worktree Lifecycle Governance](../../agent-loop/work/shared-worktree-coordination/worktree-lifecycle-governance.md)                         | current branch revision                             | state-axis separation, settlement, recovery eligibility                    | Does not materialize snapshots.                                          |
| `source:local:work-history`                | owner-document      | [Work History, Checkpoint, And Recovery Contract](../../agent-loop/work/session-handoff-resume/work-history-checkpoint-recovery-contract.md) | current branch revision                             | append-only history, anchors, recovery modes, privacy                      | Provider-neutral and report-only.                                        |
| `source:local:handoff-resume`              | owner-document      | [Session Handoff And Resume Contract](../../agent-loop/work/session-handoff-resume/contract.md)                                              | current branch revision                             | accepted cross-session transfer                                            | Does not authorize cross-worktree bulk import.                           |
| `source:local:knowledge-governance`        | owner-document      | [Knowledge Governance](../governance/knowledge-governance.md)                                                                                | current branch revision                             | sanitization and reusable publication                                      | Not a raw archive contract.                                              |
| `source:local:workspace-memory-governance` | owner-document      | [Working Memory Governance](../../agent-loop/execution-preparation/working-memory/governance.md)                                             | current branch revision                             | discovery, snapshot, selection, retirement rules                           | Native Loop governance; runtime enforcement remains separate.            |
| `source:local:baseline-2026-08-14`         | runtime-observation | `docs/report/workspace-memory-operation/problem.md`                                                                                          | local Git/Orca/filesystem observation on 2026-08-14 | actual multiplicity, divergent collisions, sensitivity candidates          | Time-bound, local, and sanitized; counts will drift.                     |
| `source:local:ai-execution-envelope`       | owner-document      | [AI Execution Envelope Contract](../../agent-loop/spec/ai-execution-envelope/contract-overview.md#context-tool-and-memory-join)              | current branch revision                             | memory-class destinations, context/tool/memory join, candidate promotion   | Report-only; does not replace runtime, knowledge, or instruction owners. |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `workspace-memory Phase 1 coordinator review`
- Method: `official OpenAI and Git documentation review, version-matched Orca capability observation, local governance reconciliation, deterministic manifest validation, focused safety tests, and one live metadata/copy/hash capture`
- Residual uncertainty: `the local baseline is time-bound, broad sensitivity markers require contextual review, and the production runtime has not yet adopted the report-only manifest as canonical schema`
- Additive v2 review note: `the memory-class and promotion rules align with
current local owners and the new semantic checker, while production
runtime-parity acceptance remains pending`

## Perspectives And Operational Consequences

### Codex execution context

Conversational context is useful for the current run but is not the project
contract for later runs. Put durable routing in a concise tracked `AGENTS.md`;
put accepted reusable content in source-controlled knowledge; put resumable
runtime facts in the canonical ledger. Restart or compaction must not require a
model to reconstruct ownership from prose memory.

### Orca control plane

Orca worktree status, comments, lineage, terminals, and automation history help
locate execution surfaces. They remain observations. Always pair them with the
actual Git path/HEAD/branch and canonical session evidence. A completed card
can coexist with an unintegrated contribution; an in-progress card can coexist
with already merged source.

### Git and worktrees

A Git commit proves a tree is addressable. It does not include ignored runtime
memory, prove session completion, or release a resource claim. Worktree paths,
HEADs, branches, dirty manifests, and reachability form a source-control
checkpoint, not the runtime ledger.

### Runtime and recovery

The active `.collab/memory` root owns current runtime access. A collected
snapshot is evidence only. Resume selects one explicit session and recovery
anchor, rechecks digests and ownership, and then uses the accepted recovery or
handoff contract. Bulk copying cannot perform this transition.

### Privacy and security

Memory often contains prompts, tool output, paths, identifiers, or
configuration-like fields. Inventory tools report candidate codes and paths,
not values. Credentials, replayable grants, raw transcripts, private reasoning,
full environment dumps, and unredacted tool output are excluded from tracked
artifacts and canonical history payloads.

### Knowledge management

Historical bytes are not automatically knowledge. Publish only stable claims
with sources, applicability, limitations, refresh triggers, and a non-authority
boundary. Task-specific evidence remains in the diagnostic or approved local
archive.

### Memory classes and promotion

Treat “memory” as a lifecycle classification, not a single database feature:

| Class            | Active owner and destination                                                                                                          | Write rule                                                           | Typical loop boundary                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------- |
| working          | consumer Execution Context                                                                                                            | ephemeral selection, ordering, and compression only                  | before inference; reassemble on invalidation            |
| session episodic | canonical runtime work-session ledger                                                                                                 | append sourced facts with correlation, causation, and event cursor   | after observation or accepted state transition          |
| semantic         | reusable knowledge store                                                                                                              | propose, validate, sanitize, and publish through the knowledge owner | after a stable reusable claim is demonstrated           |
| procedural       | source-managed instruction or [prompt-engineering contract](../../agent-loop/execution-preparation/prompt-assistance/README.md) owner | propose and pass instruction-admission/publication review            | after repeated evidence shows a reusable operating rule |
| recovery         | digest-bound checkpoint anchor                                                                                                        | create only through the checkpoint/recovery owner                    | before reset, handoff, recovery, risky fan-in, or close |

`context-tool-memory-binding/v1` may reference all five for one consumer and
revision. `loop-step-receipt/v1` records their candidate transitions. Neither
artifact creates a new memory root or permits direct promotion. Portable
tracked artifacts forbid raw prompt, transcript, private reasoning,
credential, runtime handle, and unredacted tool output.

## Operating Model

```text
discover sources
  -> inventory identities, refs, paths, digests, classifications
  -> classify collisions, sensitivity, reachability, lifecycle mismatch
  -> optionally snapshot under source namespaces
  -> select one explicit recovery/publication target
  -> recover through ledger/handoff authority or publish sanitized knowledge
  -> settle archive, worktree, contribution, session, and delivery separately
```

### Inventory

Record capture id/time, repository identity, source worktree id/path class,
full HEAD, actual branch or detached state, memory root, every relative path,
size, digest, file kind, sensitivity classification, and observation stability.
Absolute operator paths may remain in local manifests but are removed from
tracked reports.

### Snapshot

Use `.collab/archive/worktree-memory/<capture-id>` in the selected task
worktree. Never target `.collab/memory`. Refuse overwrite, traversal, symlink
sources, and unacknowledged sensitive candidates. Copy each source to
`sources/<source-id>/memory/...`; verify the copied digest and re-read the
source digest.

### Compare

Group by relative path and digest. Equal digests are duplicate evidence;
differing digests are divergent variants. Compare Git reachability and
lifecycle separately. Timestamp order is descriptive only.

### Select and resume

Selection names the session, anchor, source namespace, authority, owned paths,
claims, base/target, invalidated validation, and freshness. Resume uses Session
Handoff/Resume or Checkpoint Recovery; it does not turn the archive into an
alternate runtime root.

### Retire and publish

Retire a snapshot only after its successor need, sensitivity state, and
recoverability are reviewed. Retire a worktree only through settlement.
Publish reusable learning only after sanitization and knowledge-change review.

## Failure Modes

- `cp -R <peer>/.collab/memory .collab/memory`: destroys source identity and
  can overwrite the canonical root.
- Choosing the newest file: timestamp does not prove causal succession.
- Treating a branch as a session: one branch may host several runs or no active
  runtime session.
- Treating a clean worktree as done: ignored effects and unintegrated commits
  can remain.
- Tracking a raw archive: expands credential, transcript, and machine-path
  exposure.
- Rebuilding state from Markdown: projections are replaceable views, not the
  canonical mutation API.
- Reusing a peer's partial notes: bypasses handoff acceptance, digest checks,
  and ownership transfer.

## Relationships

- `knowledge:operation:git-branching-promotion-strategies`
- `knowledge:operation:post-completion-reconciliation`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:tool:orca-cli`
- `knowledge:tool:codex-cli`
- `knowledge:tool:git`
- [Working Memory Loop](../../agent-loop/execution-preparation/working-memory/loop.yaml)

## Retrieval Cues

`.collab/memory`, collect memory, copy memory, Orca history, Codex history,
worktree memory, resume worktree, ignored runtime files, session.db, checkpoint,
handoff, divergent memory, archive worktree, retire worktree, stale card,
branch history, context compaction.
working memory, episodic memory, semantic memory, procedural memory, recovery
memory, memory promotion, context tool memory binding, loop step receipt.

## Unknowns And Conflicts

The current production runtime schema may not yet implement every report-only
fact family. Orca and Codex worktree behaviors differ. A broad sensitivity
marker can be a field name rather than a secret. A stable file snapshot does
not prove a semantically complete session. These unknowns require explicit
classification rather than optimistic import or completion.

## Invalidation And Refresh

Refresh when the runtime schema or projection API changes; Orca or Codex
changes worktree/session behavior; Git changes relevant worktree behavior; the
archive destination or retention policy changes; a new sensitive-content class
appears; or diagnostics show that source namespaces, digests, or state axes no
longer reconstruct the required decision context.

## Non-Authority Boundary

This page does not authorize reading secret values, copying sensitive content,
mutating `.collab/memory`, resuming a session, transferring ownership, changing
a branch, creating or deleting a worktree, publishing an archive, or declaring
work complete.

## Change History

- 2026-08-23: Added the five-class memory responsibility model, explicit
  destination-owner promotion gates, and the context/tool/memory binding role.
- 2026-08-14: Established the cross-worktree runtime-memory responsibility,
  evidence model, privacy boundary, snapshot pattern, and future-run routing.
