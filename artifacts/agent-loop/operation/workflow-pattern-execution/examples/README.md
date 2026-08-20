# Checked Workflow Pattern Examples

These fixtures provide one human-readable, checker-accepted record for each
canonical workflow pattern. They demonstrate representation parity; they do
not recommend a pattern, activate work, grant authority, or prove runtime
completion.

| Pattern                   | Example                                                                      | Select only when                                                                           | Do not select merely because                     |
| ------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `pipeline`                | [pipeline.example.json](pipeline.example.json)                               | outputs must become ordered later inputs                                                   | the task has several checklist items             |
| `fan_out_fan_in`          | [fan-out-fan-in.example.json](fan-out-fan-in.example.json)                   | at least two independent bounded lanes share immutable input and need lossless aggregation | several people, agents, or domains are mentioned |
| `expert_pool`             | [expert-pool.example.json](expert-pool.example.json)                         | one capability-specific specialist must be selected from alternatives                      | several specialists are available                |
| `generator_validator`     | [generator-validator.example.json](generator-validator.example.json)         | a bounded candidate needs independent validation and finite revision                       | ordinary review follows implementation           |
| `supervisor`              | [supervisor.example.json](supervisor.example.json)                           | assignments must change from observed runtime events within fixed caps                     | one coordinator assigns a static plan            |
| `hierarchical_delegation` | [hierarchical-delegation.example.json](hierarchical-delegation.example.json) | genuine nested ownership needs local synthesis at each level                               | a document has nested sections                   |

Selection belongs to pre-route resolution. Execution consumes an accepted
candidate, and every later lifecycle, validation, delivery, and settlement
decision remains separate.
