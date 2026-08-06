# Placement Safety Findings

Keyboard placement does not accept a selector from free-form UI input. It:

1. refreshes the preview-host handshake,
2. filters registered zones by the validation-pinned selector, capability, and
   `replace` mode,
3. freezes the handshake layout revision in the placement session,
4. creates a centered normalized intent through the existing placement domain,
5. refreshes the registry immediately before commit, and
6. rejects any zone, selector, capability, mode, or revision drift.

The browser lane applies a reversible style preview without pointer input and
retains the pointer-driven recipe placement lane inside a live scrolled iframe.
The smoke exposed and closed a reset race by completing the prior-preview reset
before refreshing and freezing the new placement handshake revision.
