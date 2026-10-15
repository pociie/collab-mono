---
name: active-work-change-impact-loop-operation
description: Use when a new requirement may affect active repository work; collect owner impacts and prepare a digest-bound HITL replan decision without mutating workers or Git.
---

# Active Work Change Impact Loop Operation

Use this skill when a new or revised requirement arrives while source writers,
integration work, accepted contributions or untracked agent sessions remain
active.

## Required Inputs

- normalized request and digest;
- repository target and immutable Git baseline;
- Orca worktree, Task, Dispatch, worker and terminal inventory;
- exact write paths and semantic conflict domains;
- affected owner acknowledgements;
- proposed plan delta and current human-decision evidence.
- for same-worktree request ingress: current objective/plan revision, intent
  origin/sequence/propagation path, candidate mode/base/delta, read/write
  footprint, mutable resources, dirty origin and enforcement evidence.

## Procedure

1. Read the common contract, request-coordination contract and hook.
2. If the request entered through another session in the same worktree, build
   and evaluate the worktree request-coordination packet before impact fan-out.
   Do not treat a terminal, chat, or physical-worktree count as ownership. A
   second writer may use `shared_disjoint_writers` only after enforced native
   preflight and an atomic conflict-free scoped claim; otherwise use a private
   candidate or enforced broker under `shared_candidate_writers`. Git index/ref,
   integration, workspace-global, and other shared effects remain serialized.
   Inspect the derived typed conflict edges and whole connected component;
   candidate waves remain advisory and must pass ordinary admission.
3. Capture one baseline; derive its assignment-set digest from assignments
   sorted by id with sorted path and conflict-domain claims. Do not repeatedly
   rediscover a changing checkout.
4. Classify tracked/untracked and read-only/writer sessions.
5. Collect one bounded report from every affected current owner.
6. Materialize one canonical review object and compute its digest.
7. Run the report-only checker.
8. If HITL is required, present one consolidated decision packet. Do not
   resolve it without explicit human input, and do not treat successor-only
   approval as authority for a material active-slice delta.
9. Route an approved result to plan readiness and shared-worktree preflight.
10. When a human operational view is requested, construct the closed human-view
    envelope around the unchanged canonical packet and run the package renderer.
    Treat its Markdown as one-way generated evidence only.
11. When evaluating a graph implementation, run only the closed POC snapshot and
    sanitized shadow suite. Treat cycle, drift, dangling-edge, overflow and false-
    completion findings as closed; never convert replay success into runtime
    authority or independent acceptance.
12. When graph facts come from external tools, admit them through the closed
    tool-observation envelope before graph evaluation. Recompute the semantic
    digest locally, require current evidence for every selected fact kind and
    keep provider metadata in a separate evidence digest. Tool failure or
    substitution must not change graph policy.
13. When evaluating stronger control, build the canonical source bundle and run
    the collector-manifest checker and snapshot adapter before graph analysis.
    Require exactly one declared owner for every required collection. Represent partial, unknown,
    stale, unavailable or uncovered collections explicitly and emit no snapshot
    on incomplete evidence or overflow. Bind shadow labels, recovery drills,
    independent safety/architecture reviews and governance acceptance to one
    exact committed candidate. Checker-ready synthetic fixtures never satisfy
    actual review or activation gates.
14. Before independent review, run the deterministic seven-scenario recovery
    drill. Retain its component-evidence boundary; a passing simulation cannot
    claim production incident recovery or replace an operator/provider drill.

## Guardrails

- Do not treat terminal count, filesystem access or worker completion as
  ownership.
- Do not dispatch a source-writing prompt before the current objective, plan,
  target and session-set bindings are known.
- Do not select the latest request by timestamp. Validate monotonic intent
  sequence and reject repeated coordinator paths before dispatch.
- Do not compare only write sets; include active reads invalidated by incoming
  writes and incoming reads of active candidate writes.
- Do not merge dependency, conflict, propagation, capability, provenance and
  convergence edges into one generic graph. Do not treat coloring, matching,
  critical-path or transitive-reduction output as authority.
- Do not let candidate workers stage, change refs or promote running state;
  those remain serialized with the integration owner.
- Do not auto-rebase because Git merges cleanly. Require equivalent intended
  delta, objective/acceptance and validation evidence.
- Withdraw stale assignments and preserve their candidate evidence.
- Freeze promotion when running dirty state has unknown origin.
- Do not retain raw prompt bodies, transcripts or private reasoning in the
  request-coordination packet.
- Do not use ad hoc terminal input for supervised worker coordination.
- Do not bind or consume another coordinator's Run.
- Do not let a current owner approve the global replan.
- Do not transfer ownership or mutate dependencies from checker output.
- Do not let `approve_as_successor` authorize material active-slice changes.
- Do not let ordinary approval override a safety blocker.
- Preserve existing user changes and immutable contributions.
- Do not place raw request prose, terminal transcripts, secrets, hidden
  reasoning, or unchecked refs in the human-view envelope.
- Any stale or unknown view must say
  `재검증 전 실행 금지 / Do not act before revalidation` and must suppress
  positive action language.
- Do not treat `docs/plan/**` or rendered Markdown as current runtime authority.
- Do not import filesystem, process, network, clock, environment or provider SDK
  behavior into the graph kernel or observation boundary. Keep those concerns in
  declared adapters and reject unknown/raw provider fields without reflection.
- Do not translate incomplete collection into an empty edge set, raise a limit
  to make a candidate pass, accept implementation-owner review as independent,
  or infer governance acceptance from a checker decision.
- Do not treat a collector manifest as proof that live collection was complete,
  or a deterministic component drill as a production recovery exercise.

## Output

Return the packet digest, decision, reasons, affected assignments, missing
acknowledgements, unresolved owners, approval freshness, next action and the
report-only graph revision, typed conflict edges, connected components and
candidate-wave proposal.

For a POC evaluation, also return the graph/suite digest, exact finding codes,
per-case result, convergence blockers and the retained `authorityEffect: none`.
For tool-fed evaluation, additionally return the tool-evidence decision,
semantic snapshot digest, separate tool-evidence digest and provider-invariance
result; never return raw provider output.

For promotion-readiness evaluation, additionally return source-bundle and
snapshot digests, incomplete collections, overflow dimensions, shadow false
negative/false-completion counts, recovery coverage, review-lens status,
governance strength and the retained `authorityEffect: none`.

If requested, also return the deterministic bilingual projection on stdout for
the run owner to place under
`.collab/artifacts/active-work-change-impact/<digest>/human-view.md`. Do not
commit that generated output.

Read [Impact Review Protocol](references/impact-review-protocol.md) for packet
construction and Orca coordination guidance.
