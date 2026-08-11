# Knowledge Discovery Hook

## Trigger

Apply before context selection, plan/issue synthesis, material design decisions,
or source mutation when reusable knowledge may exist outside the immediate
request. Reapply when the target HEAD, catalog digest, owner source, or task
objective changes.

## Procedure

1. State the task objective, bounded scopes, retrieval cues, required knowledge
   types, freshness policy, and maximum item/context budget.
2. Resolve the store adapter through composition and capture one catalog
   snapshot/digest. Do not assume `docs/reference/**` is the only store.
3. Retrieve direct IDs and relationships first; then tags, paths, symbols,
   aliases, questions, and semantic matches.
4. Read metadata before full content. Record explicit exclusions for stale,
   superseded, duplicate, unrelated, unsafe, or budget-deferred candidates.
5. Verify source records and distinguish facts, inferences, decision context,
   procedures, and observations. Preserve contradictions and unknowns.
6. Assemble `knowledge-context/v1`, verify selected IDs and content digests, and
   run the report-only contract checker.
7. Bind the packet digest into the consuming issue, plan, assignment, or
   decision evidence without granting that consumer new authority.

## Stop Conditions

Stop material use when the catalog changed during composition, a required
source cannot be verified, freshness is unknown for a critical claim, selected
claims contradict without a visible conflict, or the packet contains sensitive
or non-portable values.

## Output

Record the query, catalog snapshot, selected/excluded IDs, source and content
digests, freshness, composition rationale, unknowns, packet digest, checker
result, and consuming reference.
