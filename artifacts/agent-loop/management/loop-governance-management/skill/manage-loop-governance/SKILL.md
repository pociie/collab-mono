---
name: manage-loop-governance
description: Use when a bounded set of reusable Loops needs an applicability-aware governance baseline, control-strength review, or drift disposition.
---

# Manage Loop Governance

1. Freeze exact target Loop refs, revisions, and the management reason.
2. Resolve rules from their semantic owners; never build a central copy of
   rule bodies.
3. Classify each rule as applicable, not applicable, or unresolved and bind
   its control strength, Checker refs, Hook refs, exceptions, and invalidation.
4. Run the local deterministic baseline checker on the frozen output.
5. Have a distinct validator preserve failures and limitations.
6. Emit the baseline or a typed held/report-only gap.

Stop when target identity, rule ownership, applicability, or external
acceptance authority is unresolved.
