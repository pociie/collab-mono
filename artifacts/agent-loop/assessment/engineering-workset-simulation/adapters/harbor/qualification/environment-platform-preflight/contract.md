# Harbor Environment Platform Preflight

This provider-specific preflight binds one task-image digest to its observed
manifest platforms, the host platform, requested target platform, and an
explicit native or qualified-emulation path before a Harbor job starts.

Missing manifest evidence yields `require_context`. A target absent from the
image manifest, a cross-platform native request, or unqualified emulation
yields `hold`. Only a native platform match or separately qualified emulator
receipt yields `qualified`. The decision grants no provider, phase, or source
authority.
