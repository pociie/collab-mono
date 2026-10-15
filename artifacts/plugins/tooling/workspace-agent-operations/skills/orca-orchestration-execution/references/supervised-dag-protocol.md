# Supervised DAG Protocol

## Purpose

Map an already admitted logical workflow DAG to the installed Orca
orchestration surface without copying a provider command manual into tracked
architecture.

## Guide Refresh

Before each mutation window, retrieve both installed version-matched guides
through the public Orca discovery surface and observe current agent context and
status. The guide owns exact syntax, fields and recovery behavior. Record only
the sanitized app/version, advertised contract and observation time in
portable evidence.

Stop when the manifest compatibility fingerprint and installed observation do
not match, a required operation is absent, or the provider result shape cannot
be normalized without guessing.

## Preflight Packet

Freeze these refs before creating provider resources:

| Field      | Requirement                                                                                                           |
| ---------- | --------------------------------------------------------------------------------------------------------------------- |
| route      | one six-mode decision and exact catalog revision                                                                      |
| phase      | source and canonical phase projections plus current transition gate                                                   |
| graph      | finite nodes, acyclic dependencies, ready roots and named fan-in                                                      |
| assignment | owner, intended worker, instruction digest, output and validator                                                      |
| tool       | current context, pilot adapter fingerprint and required capabilities                                                  |
| source     | exact worktree, HEAD/tree, read/write paths, domain/resource/output claims, Tool effect class and settlement decision |
| budget     | maximum workers, attempts, stage deadlines and no-progress fingerprint                                                |
| resources  | release-by-default or explicit retention owner/reason/wake condition                                                  |

Provider handles and exact instruction text stay in the local execution
envelope, not this packet.

## Runtime Sequence

1. Bind one Run and reread its exact context.
2. Create the complete Task inventory and dependency edges.
3. Confirm ready roots and worker capacity.
4. Place one worker per ready Task and bind its Dispatch attempt.
5. Require the worker to acknowledge the exact Task instruction digest before
   treating the assignment as executing.
6. Wait on lifecycle events; answer exact worker questions through the
   owner-defined orchestration message flow.
7. Validate output delivery, then accept one completion signal for one
   Dispatch and observe its terminal state.
8. Activate newly ready dependents. Run named fan-in validation after all
   predecessors settle.
9. Capture and validate required output, then verify preserved archive
   evidence before release.
10. Release or explicitly retain terminals/resources before blocking again.
11. Reconcile runtime convergence, worktree settlement and repository status.

Never synthesize a missing event from terminal output. A bounded wait timeout
is a liveness checkpoint unless its stage-specific deadline and policy make it
terminal. Never stop or release a worker merely because it appears quiet.
Never create equivalent replacement Tasks for an unchanged rejected
fingerprint.

## Probe Classification

For bootstrap or compatibility probes record exactly:

Use every lifecycle stage in `tool-adapter-qualification/v1`: process start,
session report, protocol initialization, capability negotiation, agent
readiness, input acceptance, Task acknowledgement, execution, output
verification, completion observation, Dispatch closure, evidence archive and
resource release. Placement maps to process/session evidence; it does not
prove readiness. Input transport acceptance does not prove acknowledgement.
Release is verified independently from archive.

Use `failed` for an observed rejection and `unknown` when evidence is missing
or an external outcome is uncertain. Record who stopped observation, whether
provider failure is confirmed, and whether root cause is confirmed, suspected,
or unproven. Only a complete exact-fingerprint probe may support later
admission; it never grants authority.

## Codex And Worktree Use

Model-directed subagents may support independent bounded analysis inside one
assignment, subject to their own tool and cost policy. They do not create Orca
Tasks, dependency edges or durable release evidence. Likewise, a worktree is a
placement and recovery boundary, not a global writer lock: only native scoped
claims admit source writes, and conflicting or shared-resource effects still
serialize. Worktrees do not assign work or determine Run/Task state.

## Storage

- `.collab/memory/**`: active envelopes, handles, instructions, messages, raw
  observations and retry state;
- `.collab/artifacts/**`: sanitized immutable probe/validation result, only
  after metadata and repository fitness;
- tracked source/docs: contracts, mappings and fake-safe examples only.
