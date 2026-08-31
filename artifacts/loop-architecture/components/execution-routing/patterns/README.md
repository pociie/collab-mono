# Execution Routing Patterns

Each child directory owns one routing policy unit used by the
`execution-routing` Component. The native `routing-policy.json` binds back to
that Component and its local route-resolution algorithm.

Supporting policy projections may live beside the native descriptor, but they
must not become a catalog or a second decision owner.
