# Build configuration

The repository root keeps `Makefile` as the entrypoint expected by local tooling.
Target definitions are grouped here by responsibility:

- `make/local-dev.mk`: local developer commands and service entrypoints
- `make/dapr.mk`: Dapr runtime checks and sidecar profile startup
- `make/pipeline.mk`: build and Turborepo cache commands
- `make/diagnostics.mk`: health checks and cleanup commands
- `processes/mprocs.yaml`: non-Dapr local development process group
- `scripts/dev-setup.sh`: non-Dapr local development bootstrap
