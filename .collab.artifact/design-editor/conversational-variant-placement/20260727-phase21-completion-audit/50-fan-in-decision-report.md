# Phase 21 Fan-In Decision Report

## execution matrix

| Role                     | Expected artifact                           | Execution mode                      | Task or agent ref                      | Status               | Synthesis decision                               |
| ------------------------ | ------------------------------------------- | ----------------------------------- | -------------------------------------- | -------------------- | ------------------------------------------------ |
| coordinator              | shared evidence, fan-in, implementation log | local coordinator                   | `/root`                                | coordinator_executed | accepted                                         |
| chat-workflow-agent      | `10-chat-workflow-finding-packet.md`        | Orca review + coordinator synthesis | `task_5bfb785c606d / ctx_af3b16218cc5` | completed            | local protocol closed; deployment smoke external |
| prompt-strategy-agent    | `15-prompt-strategy-finding-packet.md`      | Orca review + coordinator synthesis | `task_5bfb785c606d / ctx_af3b16218cc5` | completed            | provider P0/P1 gaps accepted                     |
| variant-experience-agent | `20-variant-experience-finding-packet.md`   | Orca review + coordinator synthesis | `task_b9a75f642724 / ctx_6df9bfdd0981` | completed            | pointer/focus evidence gaps accepted             |
| visual-system-agent      | `25-visual-system-finding-packet.md`        | Orca review + coordinator synthesis | `task_b9a75f642724 / ctx_6df9bfdd0981` | completed            | tray/status matrix gap accepted                  |
| preview-placement-agent  | `30-preview-placement-finding-packet.md`    | Orca review + coordinator synthesis | `task_b9a75f642724 / ctx_6df9bfdd0981` | completed            | initiating-pointer gap accepted                  |
| source-safety-agent      | `40-source-safety-finding-packet.md`        | local coordinator carry-forward     | `phase21-source-safety-carry-forward`  | coordinator_executed | no source mutation selected                      |
| validation-agent         | requirement audit and global matrix         | Orca review                         | `task_0b0ab5d03d91 / ctx_321d91752d06` | completed            | completion remains unproven                      |

## accepted decisions

1. Do not perform a credentialed provider run until transactional restart
   recovery, actual-start accounting, and critic governance are locally closed.
2. Select restart reconciliation of the operation artifact and governance ledger
   as the first bounded implementation slice.
3. Treat initiating-pointer ownership as a separate interaction slice; do not
   mix it into provider governance.
4. Backfill the canonical role packet and global validation contracts in this
   run instead of describing Phase 18–20 evidence as globally complete.
5. Keep deployed Chat Gateway, paid provider, manual screen-reader, physical
   touch, and manual high-contrast evidence external with concrete owner/slice
   assignments.

## rejected decisions

- Rejected marking the loop complete from unit tests and mock HTTP alone.
- Rejected treating missing operational evidence as proof of a local product
  defect.
- Rejected source apply or real provider calls as audit shortcuts.
- Rejected a single mixed implementation slice spanning governance, pointer
  lifecycle, UI focus, and diagnostics.

## conflicts and resolution

The requirement audit found no demonstrated local product defect, while the two
specialist audits found concrete local safety gaps. There is no contradiction:
the requirement audit ranked the evidence visible before specialist
source-level analysis; the specialist findings identify narrower untested crash
and pointer windows. The coordinator accepted the directly cited source-level
findings.
