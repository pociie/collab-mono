# Harbor Subject Operation Agent

This provider adapter lets a Harbor trial consume one already selected
`subject-topology-operation-request/v1` and operate its responsibility slots as
distinct Codex sessions. It exists under the Engineering Workset Simulation
Loop because Harbor setup, authentication, task materialization, trial logs,
and benchmark rewards are simulation-provider facts.

It does **not** select or redefine the six-mode route, reasoning envelope,
Workflow Pattern, Agent Architecture, Agent Swarm, Agent Profile, validation,
acceptance, or authority. Those remain native reusable artifacts and are copied
into the trial by exact reference and digest. The adapter only:

1. verifies the materialized request bundle;
2. applies each selected Agent Profile to one distinct Luna-backed Subject
   session;
3. consumes the native deterministic role-context projection and finite
   operation turn plan instead of reconstructing provider-local topology;
4. asks each Subject role to declare its own communication emissions, passes
   only packets addressed to that role, and serializes those declarations
   separately from runtime-observed qualification, assignment, and settlement;
5. performs one terminal aggregation replay only when the native plan binds a
   later return edge to an earlier aggregation owner;
6. emits a content-bound `subject-topology-operation-receipt/v2`;
7. runs the native Subject-operation checker before Harbor's independent
   verifier repeats the check.

The checker accepts JSON and YAML native descriptors after verifying their raw
content digest. This is required because reusable Agent Profiles are YAML; the
adapter must not replace them with generated JSON semantic owners.

Prompt bodies and native session transcripts stay in the Harbor trial's agent
logs. The collected artifact contains profile application, model/thread usage,
role output, packet, workflow, settlement, and receipt evidence only.

Harbor multi-step remains a sequential task mechanism for one configured
Agent and shared environment. It is not used as Swarm evidence. The custom
Agent seam operates the repository-native turn plan, while the native checker
requires exact role-result authorship and target-role consumption for addressed
handoffs.

Actor receipt declarations deliberately use the short, operation-local packet
`sequence` values shown in the role prompt. The adapter requires exact ordered
equality, then resolves the accepted declaration to the runtime-observed packet
digests stored in the role result and runtime attestation. The actor therefore
states what it received without being asked to reproduce a 64-character
transport identifier; the runtime, rather than the model, owns delivery
attestation and content binding. Missing, duplicate, unknown, and reordered
sequence declarations fail closed.

The research pilot projects its complete operability source closure under
`/app/workset/sources/<repository-ref>` and writes
`/app/workset/source-manifest.json` with the exact source refs and content
digests. This lets Subject roles distinguish an absent implementation or test
from a merely flattened filename and prevents benchmark context packaging from
silently deciding architecture readiness.

Use `materialize_pilot.py` to create the two bounded pilot tasks. Run Harbor
from this directory so the custom import path is resolvable:

```bash
python3 materialize_pilot.py --repo-root /absolute/repository/root --output /absolute/runtime/task-root

PYTHONPATH=/absolute/repository/root/artifacts/agent-loop/assessment/engineering-workset-simulation/adapters/harbor/subject-operation-agent \
CODEX_FORCE_AUTH_JSON=true harbor run \
  --agent subject_operation_agent:SubjectTopologyHarborAgent \
  --model openai/gpt-5.6-luna \
  --ak reasoning_effort=medium \
  --path /absolute/runtime/task-root \
  --jobs-dir /absolute/runtime/jobs \
  --n-concurrent 1 --yes
```

A Controller testing a run-private adapter candidate must bind that exact file
explicitly so its digest participates in every task revision:

```bash
python3 materialize_pilot.py \
  --repo-root /absolute/repository/root \
  --adapter-path /absolute/runtime/candidate/subject_operation_agent.py \
  --output /absolute/runtime/task-root
```

The materializer fails when the selected adapter file is absent. Wrapping or
copying the materializer must not rely on Python's `__file__` globals to change
which adapter is fingerprinted.

The generated tasks and jobs are runtime-private and belong under
`.collab/memory/**`. A sanitized run summary may be published under
`.collab/artifacts/prompt-driven-engineering-workset-evaluation/**` after the
workspace-memory publication checks.
