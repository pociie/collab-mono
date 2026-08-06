# Phase 25 Shared Evidence

The generator and critic capabilities are resolved before authorization. One
transaction reserves the combined cost ceiling and separate generator/critic
quotas. Stable logical-unit IDs are written before the production generator or
critic network call can advance.

The v2 file ledger supports v1 migration, cross-runtime locking, exact replay,
observed-unit settlement, interrupted-operation recovery, and stale ledger-only
orphan release. The Design Editor reads only an allowlisted provider/ledger
projection; credentials, environment objects, headers, image payloads, and
per-operation ledger records are not projected.
