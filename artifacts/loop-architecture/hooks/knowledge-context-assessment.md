# Knowledge Context Assessment Hook

## Trigger

Apply after provider-neutral retrieval and Knowledge Projection/Execution
Context validation, and before a material consumer relies on the context. Reapply
when the need, target revision, catalog digest, Projection, Execution Context,
freshness, conflict, safety, or privacy evidence changes.

## Procedure

1. Bind the exact `knowledge-context-assessment/v1` need, Projection, Execution
   Context, catalog, and opaque adapter receipt refs.
2. Require one typed retrieval outcome; never interpret an empty response as
   both no-match and availability success.
3. Give every need requirement exactly one covered, partial, missing, or blocked
   disposition and bind only selected claim refs.
4. Preserve excluded claims, stale claims, material conflicts, unknowns,
   omissions, safety, privacy, and limitations.
5. Keep relevance, rank, keyword, tag, frequency, and agreement separate from
   confidence, normativity, applicability, authority, capability, and acceptance.
6. Resolve `sufficient`, `insufficient`, `blocked`, or `unknown`, then recommend
   `continue`, `request_context`, or `stop` according to the contract.
7. If need coverage, transformation fidelity, representation, omission, or
   consumer fitness needs semantic judgment, bind one
   `knowledge-lifecycle-rubric-assessment/v1` at `retrieval_selection` or
   `execution_context_assembly`. Use the exact profile and target digests,
   preserve the active protected union, and treat its route as report-only.
   The context assessment remains the owner of sufficiency.
8. Record checker revision, exact subject digests, reason codes, evidence refs,
   and `authorityEffect: none`.

## Stop Conditions

Stop or request context when a required claim is missing or stale, a material
conflict is blocked, a source or binding digest cannot be verified, retrieval
is unavailable/denied/invalid/stale, a lossy transformation lacks lineage, a
provider-private field is present, or safety/privacy is not cleared.

## Output

One report-only context assessment bound to the exact need and context digests,
plus an optional exact lifecycle-rubric assessment ref when semantic stage
judgment was material. Neither assessment can publish knowledge, select the
context, accept a phase, admit execution, or grant an effect.
