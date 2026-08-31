---
name: route-loop-architecture-requirement
description: Operate the loop-architecture-requirement-routing Loop for one exact workflow handoff.
---

# route-loop-architecture-requirement

1. Bind the exact input subject, revision, digest, owner, and unresolved facts.
2. Apply the Loop-local policy and produce only the declared output port.
3. Validate the frozen output without repairing or accepting it.
4. Return the output or a typed held/report-only gap disposition.

Stop when the subject changes, required evidence is unavailable, or a decision
belongs to an external authority owner.
