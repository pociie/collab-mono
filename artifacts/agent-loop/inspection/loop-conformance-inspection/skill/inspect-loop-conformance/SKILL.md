---
name: inspect-loop-conformance
description: Use when one exact reusable Agent Loop revision needs read-only structural, reference, role, Gate, Checker, Hook, or settlement diagnosis.
---

# Inspect Loop Conformance

1. Bind the exact Loop ref, revision, and governance baseline.
2. Confirm the request is read-only and the target is under
   `artifacts/agent-loop/**`.
3. Run the local inspection script against the exact target.
4. Preserve every passing, failing, held, and unresolved finding with the
   target fingerprint and checker identity.
5. Independently validate the frozen report without repairing it.
6. Emit the report or a typed capability/evidence gap and settle resources.

Stop when the target changes, the baseline is stale, inspection would require
a write, or a result needs external acceptance or promotion authority.
