# Main Local Smoke Service Authority Roadmap

## Objective

Restore the post-merge `main-local-smoke` gate after Chat Gateway startup began
requiring explicit least-privilege Admin and Board service identities.

## Phase

- [Service Authority Provisioning](phases/10-service-authority-provisioning.md)

The phase is complete only when the focused identity tests pass, the local
smoke starts Chat Gateway with matching ephemeral credentials, and the repair
PR receives successful Woodpecker checks before merge.
