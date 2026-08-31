# Population Shard Planning

- Contract: `engineering-workset-population-shard-plan/v1`
- Owner: Engineering Workset Simulation Loop
- Status: report only
- Authority effect: none

This algorithm assigns every canonical identity in one frozen Workset
population to one neutral logical shard. It is provider-neutral: a Harbor
dataset id, repository issue id, local task id, or synthetic unit id is just an
opaque canonical identity at this boundary. Inputs must be trimmed Unicode NFC
strings. Their case is significant and is preserved exactly; this algorithm
never case-folds, applies compatibility normalization, or otherwise invents a
provider canonicalization rule.

The implementation sorts shard ids, hashes each item id with SHA-256, interprets
the first 64 bits as an unsigned integer, and applies modulo shard count. The
full identity digest is retained for verification. Input order, provider page
order, task popularity, domain, route, mode, Workflow Pattern, Architecture,
Swarm, and reward class never affect assignment.

The result is population scheduling evidence only. It does not claim a queue
item, select an Agent, admit a model trial, or grant provider, authority,
acceptance, or source effects. Queue Coordination consumes the resulting shard
id only after a separate runtime owner creates revision-bound queue items.

One operation materializes this plan once and binds the exact request and plan
file digests. Every lane consumes that same plan and verifies its assigned
members; a lane must not scrape, normalize, or recompute its own competing
population. Independent provider re-observation is validation evidence only.
If it disagrees with the frozen plan, hold the affected claim and create a
successor population revision instead of silently moving work between shards.

Any change to the canonical population identity set or shard identity set must
use a changed request and population revision. Do not append to a frozen plan
or preserve an assignment by silently overriding the algorithm. A provider
identity policy belongs to the population-freeze producer; its output must
retain the exact observed and canonical identities so case changes remain
observable.
