# Tool Readiness And Validation Protocol

## Baseline Preflight

Run the least expensive checks that distinguish existing debt from new work:

- format or document style where relevant;
- focused type, test, build, link, or fitness checks;
- branch and worktree ownership;
- mutable files, fixtures, locks, ports, processes, external repositories, and
  generated outputs;
- cache and clean-run behavior when output freshness matters.

For every baseline failure, choose separate correction, explicit ratchet, or
stop. Do not silently inherit unattributed failures.

## Tool Capability Preflight

For each tool that the plan depends on, record:

- required capability;
- smallest smoke operation;
- expected success and completion signal;
- side effects and cleanup;
- fallback mode;
- stop condition.

Probe runner semantics that affect acceptance, such as keyboard delivery,
viewport control, fixture reset, output materialization, or worker completion.

After a systemic capability failure, do not repeatedly create equivalent tasks.
Retry once when transient failure is plausible, then switch the remaining slice
to the predefined fallback or stop.

## Validation Ladder

| Level | Scope                                           | Typical trigger                          |
| ----- | ----------------------------------------------- | ---------------------------------------- |
| 1     | changed artifact or focused behavior            | every local correction                   |
| 2     | owning package, component, or document package  | before slice fan-in                      |
| 3     | affected integration boundary                   | after contract or shared-fixture changes |
| 4     | repository, release, or complete acceptance set | stable integration and final delivery    |

Record which level validates each completion criterion. Broad gates should not
replace focused proof.

## Correction Retry Policy

After a failed check:

1. classify product defect, fixture defect, runner limitation, baseline debt, or
   evidence-contract mismatch;
2. correct the owning layer;
3. rerun the failed row and directly affected neighbors;
4. escalate only if the correction changes shared code, fixtures, configuration,
   or harness semantics;
5. run one clean full acceptance set at the final integration boundary when
   required.

Automate matrices whose setup, interaction, and classification repeat. Preserve
raw machine evidence separately from concise human review output.
