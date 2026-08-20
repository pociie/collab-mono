# Checked Workflow Pattern Examples

The `v2/` fixtures are the canonical teaching surface. Their pattern,
configuration, lifecycle, state-conditional accounting, responsibility-slot,
strategy, delivery, and example identities resolve from the workflow-pattern
registries. They demonstrate representation parity; they do not recommend a
pattern, activate work, grant authority, or prove runtime completion.

| Pattern                   | Example                                                                         | Select only when                                                                           | Do not select merely because                     |
| ------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `pipeline`                | [pipeline.example.json](v2/pipeline.example.json)                               | outputs must become ordered later inputs                                                   | the task has several checklist items             |
| `fan_out_fan_in`          | [fan-out-fan-in.example.json](v2/fan-out-fan-in.example.json)                   | at least two independent bounded lanes share immutable input and need lossless aggregation | several people, agents, or domains are mentioned |
| `expert_pool`             | [expert-pool.example.json](v2/expert-pool.example.json)                         | one capability-specific specialist must be selected from alternatives                      | several specialists are available                |
| `generator_validator`     | [generator-validator.example.json](v2/generator-validator.example.json)         | a bounded candidate needs independent validation and finite revision                       | ordinary review follows implementation           |
| `supervisor`              | [supervisor.example.json](v2/supervisor.example.json)                           | assignments must change from observed runtime events within fixed caps                     | one coordinator assigns a static plan            |
| `hierarchical_delegation` | [hierarchical-delegation.example.json](v2/hierarchical-delegation.example.json) | genuine nested ownership needs local synthesis at each level                               | a document has nested sections                   |

Selection belongs to pre-route resolution. Execution consumes an accepted
candidate, and every later lifecycle, validation, delivery, and settlement
decision remains separate.

The six top-level v1 JSON fixtures are compatibility-only inputs for the v1
reader and migration tests. They must not be projected as canonical guidance.
The v2 pipeline proves deterministic local execution without prompt or worker
receipts; v2 classified outcomes do not fabricate present output. The
[moderated-debate seam](v2/moderated-debate.example.json) is a context adapter
whose third-party responsibility bindings resolve exactly through the profile
registry. Every selected strategy includes schema-valid capability evidence,
validation uses typed independent evidence bound to candidate digest and
criteria revision, delivery repeats that digest, and settlement binds a
distinct externally referenced resource universe to matching owners and
dispositions. Orca examples correlate each unit's Task, Dispatch, worker,
terminal, claims, and lifecycle receipts without receipt reuse. The
moderated-debate seam is an extension over `generator_validator`, not a
provider or seventh pattern.
