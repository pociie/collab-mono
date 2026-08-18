# Report Interpretation

## Portable Boundary

Only `loop-operation-model-report/v1` is eligible for a tracked review or
handoff. It must declare:

- `authorityEffect: none`;
- `stateMutationPerformed: false`;
- `runtimeIntegrationAuthorized: false`;
- exact target revision and candidate fingerprint when an input candidate is
  evaluated;
- one bounded operation-specific result;
- limitations and normalized diagnostics or gate decisions.

Keep raw CLI output, absolute paths, local executable locations, and command
arguments in the local execution envelope. Never publish credentials, runtime
handles, prompts, transcripts, private reasoning, or replayable approvals.

## Operation Meaning

| Operation | Non-blocking outcome | Blocking/negative outcome | Never means |
| --- | --- | --- | --- |
| `capabilities` | selected CLI surface is available | capability unavailable or unsupported | assignment/tool authority |
| `graph_inspect` | no error diagnostic | one or more error diagnostics | document acceptance |
| `phase_candidate_evaluate` | candidate is topologically and policy admissible | illegal topology or a denied gate | canonical transition occurred |

`wouldTransition` describes a pure candidate calculation. The report must also
say `stateMutationPerformed: false`.

## Handoff

Bind the report to its exact target and send it to a distinct validator. An
actionable finding includes reproduction, causal evidence and unknowns, at
least two alternatives, an owner-bound recommendation, acceptance tests, and
residual risk. A corrected candidate receives a new fingerprint and a distinct
revalidator.
