variable "GIT_SHA" {
  default     = ""
  description = "Exact 40-character lowercase Git commit for image labels and the SHA tag alias."

  validation {
    condition     = can(regex("^[0-9a-f]{40}$", GIT_SHA))
    error_message = "GIT_SHA must be an exact 40-character lowercase hexadecimal commit."
  }
}

variable "IMAGE_REPOSITORY" {
  default     = "ghcr.io/pociie/collab-reporting"
  description = "Registry-shaped image name. Phase 3B targets do not publish it."
}

group "default" {
  targets = ["reporting-local"]
}

target "reporting" {
  context    = "."
  dockerfile = "apps/components/generic-sub-domain/reporting/composition/container/Dockerfile"
  platforms  = ["linux/amd64"]
  args = {
    GIT_SHA = GIT_SHA
  }
  labels = {
    "org.opencontainers.image.source"   = "https://github.com/pociie/collab-mono"
    "org.opencontainers.image.revision" = GIT_SHA
  }
  tags = ["${IMAGE_REPOSITORY}:sha-${GIT_SHA}"]
}

target "reporting-local" {
  inherits = ["reporting"]
  output   = ["type=docker"]
}

target "reporting-oci" {
  inherits = ["reporting"]
  attest = [
    "type=sbom,generator=docker/buildkit-syft-scanner:stable-1@sha256:79e7b013cbec16bbb436f312819a49a4a57752b2270c1a9332ae1a10fcc82a68",
    "type=provenance,mode=max",
  ]
  output = ["type=oci,dest=.tmp/reporting-image-${GIT_SHA}.tar"]
}
