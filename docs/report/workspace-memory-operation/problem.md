# Workspace Memory Operation: Problem Report

## Observation Boundary

- Observed: `2026-08-14`, after creating the dedicated
  `agent/collab-memory-operation` worktree from
  `origin/integration@bee98fbc6f4e6cb5d85251fd39bc52cec37b0e37`.
- Sources: `git worktree list --porcelain`, Orca 1.4.180 status/worktree
  observations, and metadata-only traversal of each canonical
  `<worktree>/.collab/memory` root.
- Evidence manifest: local ignored
  `.collab/archive/worktree-memory/baseline-2026-08-14/manifest.json`.
- Privacy: this report includes counts, sanitized source refs, relative paths,
  and digest prefixes only. It contains no file content or matched sensitive
  values.

The manifest is time-bound evidence, not a runtime ledger, work-completion
decision, or permission to resume a session.

## Baseline

| Observation                           |  Result |
| ------------------------------------- | ------: |
| Git worktrees                         |      55 |
| worktrees with `.collab/memory`       |      25 |
| regular memory files                  |     248 |
| observed bytes                        | 850,905 |
| JSON files                            |     240 |
| Markdown files                        |       8 |
| database files                        |       0 |
| same-relative-path collisions         |       8 |
| divergent-digest collisions           |       8 |
| files with sensitivity finding codes  |      27 |
| high-confidence restricted candidates |       0 |
| stable during observation             |     248 |
| volatile during observation           |       0 |

The main checkout held 19 files and 65,050 bytes, only a fraction of the local
history. The largest observed root held 36 files and 234,428 bytes. A current
checkout-only inspection therefore cannot answer which historical runtime
evidence exists locally.

## Divergent Relative Paths

Every collision had different content digests:

| Relative path                                                                         | Variant sources and digest prefixes                                                                  |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `backend-platform-adoption/phase-3/shared-worktree-preflight-phase3a-doc-writer.json` | `backend-platform-phase3@cc10ba368e02`; `backend-platform-phase3-decisions@4f811c926b82`             |
| `backend-platform-adoption/phase-3/worktree-settlement-phase3a-doc-writer.json`       | `backend-platform-phase3@869c4fae8fca`; `backend-platform-phase3-decisions@09a0ac59daef`             |
| `domain-work-category-role-operations/worktree-settlement-input.json`                 | `main@f8a57139bb12`; `domain-work-category-role-operations@94a3cb1731b3`                             |
| `six-mode-engineering-operation/phase-0/baseline-packet.json`                         | `instruction-execution-admission-writer@ec1fa48c2b94`; `six-mode-engineering-operation@9ff21fbe7816` |
| `six-mode-engineering-operation/phase-0/no-mutation-evidence.json`                    | `instruction-execution-admission-writer@2e0f1846497e`; `six-mode-engineering-operation@5688891624aa` |
| `six-mode-engineering-operation/phase-0/predecessor-decision.json`                    | `instruction-execution-admission-writer@2b19a58a45c7`; `six-mode-engineering-operation@d56d16fb413a` |
| `six-mode-engineering-operation/phase-0/tool-readiness.json`                          | `instruction-execution-admission-writer@8e52cae9f7bf`; `six-mode-engineering-operation@cd4768cec376` |
| `six-mode-engineering-operation/phase-0/worktree-settlement.json`                     | `instruction-execution-admission-writer@53e26009ca0`; `six-mode-engineering-operation@98aec5d1f55c`  |

Flattening these roots would require silent overwrite or ad hoc renaming. A
timestamp-based winner would still lack session, causality, ownership, and
acceptance evidence.

## Problems

### P-WMO-001 — Active-root locality was mistaken for workspace history

`.collab/memory` is ignored and worktree-local. Git shares repository objects
and refs across linked worktrees, but not a unified ignored runtime root. The
project had no deterministic cross-worktree inventory, so earlier inspection
depended on ad hoc shell traversal and current-checkout visibility.

### P-WMO-002 — Same path did not mean same fact

Eight path collisions were all divergent. Several were phase readiness and
settlement records, exactly the kind of file whose source/revision must remain
visible. Copying by relative path would erase evidence and could present a
rejected or predecessor record as current.

### P-WMO-003 — Runtime facts and loose projections were not distinguishable locally

No observed root contained `session.db`; all 248 files were JSON or Markdown.
This does not prove the runtime ledger is absent from every environment, but it
does mean this local collection cannot claim canonical event/session coverage.
The observed files must be treated as unproven projections or task artifacts
until joined to accepted runtime facts.

### P-WMO-004 — Lifecycle axes were easy to collapse

Orca worktree status, terminal presence, Git branch, HEAD reachability,
worktree cleanliness, memory-file presence, contribution integration, and
canonical session state are separate. Historical worktrees included completed,
in-review, and in-progress control-plane states, while branch reachability and
memory roots varied independently. No single label safely answered “done”,
“current”, or “resume here”.

### P-WMO-005 — Privacy classification preceded neither collection nor publication

The old ad hoc inventory found marker-like words but had no bounded value-free
classification contract. The new structured scan found 27 candidate files and
zero high-confidence restricted candidates. Candidate counts are useful, but a
broad marker may be a schema field or policy word; values must never be logged
to disambiguate them casually.

### P-WMO-006 — Future runs lacked a direct route

The repository described canonical runtime sessions, checkpoints, handoffs,
and worktree settlement, but did not tell a newly started Codex run how to
route a request to collect or compare `.collab/memory` across worktrees. That
made the same unsafe “copy everything together” interpretation likely to recur.

## Root Causes

- Runtime-session governance owned the active root, while no contract owned
  cross-worktree discovery and preservation.
- Worktree settlement owned source/lifecycle eligibility, while no manifest
  joined its evidence to memory file provenance.
- Checkpoint/handoff contracts owned accepted recovery, while collection had no
  explicit non-authority boundary.
- Knowledge governance owned sanitized publication, while raw ignored history
  had no classification and local retention path.
- Root instruction routing did not name the missing responsibility.

## Risk If Unchanged

- overwrite or loss of divergent runtime evidence;
- resuming the wrong phase/session from a stale projection;
- treating an Orca/Git state as completion authority;
- copying credentials or raw execution material into tracked artifacts;
- repeated expensive rescans with inconsistent counts and criteria;
- retiring a worktree or archive before its only recovery evidence settles.
