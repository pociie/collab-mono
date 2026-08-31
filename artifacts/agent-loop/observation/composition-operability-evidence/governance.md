# Composition Operability Evidence Loop

## Responsibility

This report-only observation Loop turns one exact Composition operation into a
portable, metadata-only evidence envelope. It joins a native working-memory
binding with selected reusable Artifact refs, Workflow and topology decisions,
attributed parallel contributions, deterministic checks, reward dimensions,
and per-resource settlement.

The Loop owns the evidence contract, non-compensatory reduction, privacy scan,
and explicit gap classification. It does not own the Workflow order, the
Component algorithms, Agent or Swarm responsibilities, provider execution,
runtime assignment, acceptance, integration, publication, or settlement.

## Memory And Evidence Boundary

`.collab/memory/<work>/<run>/` remains the one mutable runtime workspace. Keep
the current cursor, contributor delivery state, private task material, and
recovery checkpoints there. A sanitized immutable projection may be written to
`.collab/artifacts/<work>/<run>/composition-operability-evidence.json` only
after this Loop's checker passes.

The projection binds `workingMemory.bindingRef`, namespace, cursor,
checkpoints, retention, and invalidation. It never copies memory content and
never interprets a checkpoint, worker exit, commit, file, Harbor result, or
Orca state as acceptance or settlement by itself.

The envelope `digest` is the SHA-256 of canonical compact JSON with sorted
keys and the top-level `digest` field omitted. The checker recomputes it so a
metadata change cannot retain an earlier passing receipt. Nested digests bind
their private source packet or selected source set and remain opaque because
those bodies are intentionally not copied into the projection.

## Evidence Lifecycle

1. Freeze scope, source revisions, digests, and the working-memory binding.
2. Collect separate memory, Workflow/topology, and evaluator observations.
3. Fan in all selected contributor packets without averaging, dropping
   dissent, or rewriting source identity.
4. Check the exact Pattern–policy–Architecture–Swarm tuple and the complete
   pattern qualification → Swarm extraction → topology selection →
   coordination plan → coordination closure → Workflow frontier path.
5. Reduce the mandatory rubric with `all_pass`; a single missing or failed
   mandatory dimension fixes root reward at zero.
6. Reconcile every Task, Dispatch, worktree, verifier, and retained evidence
   resource before reporting settlement.
7. Supersede or invalidate the projection when any bound revision, digest,
   cursor, topology, evaluator, privacy, or resource state changes.

## Parallel Operation

The default reusable topology is the existing source-grounded research Agent
Architecture and Agent Swarm. The Workflow binds it as an exact
`fan_out_fan_in` tuple. Runtime providers may realize that tuple, but their Run,
Task, and Dispatch identifiers are non-authoritative evidence refs. The fan-in
owner must preserve every selected, rejected, deferred, dissenting, missing,
and unresolved contribution.

## Validation

```sh
python3 artifacts/agent-loop/observation/composition-operability-evidence/scripts/check_composition_operability_evidence.py \
  artifacts/agent-loop/observation/composition-operability-evidence/examples/orca-parallel-operation.example.json

python3 -m unittest \
  artifacts/agent-loop/observation/composition-operability-evidence/scripts/test_composition_operability_evidence.py
```

Passing validation proves only that the evidence envelope is internally
consistent and metadata-safe. It grants no execution, authority, acceptance,
integration, publication, promotion, or settlement effect.
