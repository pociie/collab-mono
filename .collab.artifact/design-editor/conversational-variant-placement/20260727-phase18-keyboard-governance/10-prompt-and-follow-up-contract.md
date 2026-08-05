# Prompt And Follow-Up Contract

- Existing immutable selected-image artifact/content/prompt provenance remains
  unchanged.
- Image candidate requests can now carry bounded content-addressed conditioning
  references with MIME, dimensions, byte length, and SHA-256.
- Dispatch rejects conditioning references unless the provider explicitly
  declares `reference-image` support and matching MIME/count/byte limits.
- OpenAI Images continues to receive semantic prompt lineage only and declares
  `conditioning.mode = none`.

This slice adds a truthful routing contract; it does not claim real provider
pixel-conditioning evidence.
