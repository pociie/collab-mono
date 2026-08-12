#!/bin/sh

set -eu

script_directory=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
repository_root=$(CDPATH= cd -- "${script_directory}/../../../../.." && pwd)
cd "$repository_root"

if [ -n "$(git status --porcelain=v1 --untracked-files=all)" ]; then
  echo "Reporting image builds require a clean tracked and untracked source tree." >&2
  exit 1
fi

source_commit=$(git rev-parse HEAD)
requested_commit=${GIT_SHA:-$source_commit}

case "$requested_commit" in
  [0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]) ;;
  *)
    echo "GIT_SHA must be an exact 40-character lowercase hexadecimal commit." >&2
    exit 1
    ;;
esac

if [ "$requested_commit" != "$source_commit" ]; then
  echo "GIT_SHA must equal the checked-out HEAD: ${source_commit}." >&2
  exit 1
fi

export GIT_SHA=$source_commit

if [ "$#" -eq 0 ]; then
  set -- reporting-local
fi

for argument in "$@"; do
  case "$argument" in
    --push | --set | --set=* | --load | --output | --output=* | -o | -o=*)
      echo "Phase 3B canonical builds reject registry and output overrides: ${argument}." >&2
      exit 1
      ;;
  esac
done

exec docker buildx bake \
  --file apps/components/generic-sub-domain/reporting/composition/container/docker-bake.hcl \
  "$@"
