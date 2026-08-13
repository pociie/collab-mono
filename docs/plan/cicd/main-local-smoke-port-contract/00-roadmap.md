# Main Local Smoke Port Contract Roadmap

## Objective

Restore the post-merge `main-local-smoke` gate after pipeline 107 proved that
Chat Gateway could receive valid service authority yet still bind its default
port instead of the deployment target's declared port.

## Phase

- [Service Port Projection](phases/10-service-port-projection.md)

The phase is complete only when the target validator accepts the explicit port
environment binding, focused projection tests pass, Chat Gateway is healthy on
the target's declared port, and the repair PR receives successful exact-head
Woodpecker checks before merge.
