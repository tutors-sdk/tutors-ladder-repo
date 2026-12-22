#!/usr/bin/env bash
# Checks a rung's release-artefacts folder before anything is attached to a release, and lists it.
#
#   verify-artefacts.sh <folder>
#
# The folder is what `pnpm release:pack` wrote. It must hold SHA256SUMS, a non-empty
# release-notes.md, and only plain files (a release asset cannot be a folder). Every file except
# SHA256SUMS and release-notes.md must be listed in SHA256SUMS, and every hash must match.
# When GITHUB_STEP_SUMMARY is set, a table of the files and their hashes is added to it.
set -euo pipefail

dir="${1:?usage: verify-artefacts.sh <folder>}"
fail() { echo "::error title=Release artefacts::$*"; exit 1; }

[ -d "$dir" ] || fail "$dir does not exist: did pnpm release:pack run?"
cd "$dir"
[ -f SHA256SUMS ] || fail "$dir has no SHA256SUMS"
[ -s release-notes.md ] || fail "$dir has no release-notes.md, or it is empty"

while IFS= read -r -d '' entry; do
  name="${entry#./}"
  [ -f "$name" ] && [ ! -L "$name" ] || fail "$dir/$name is not a plain file; a release asset must be a file"
  [[ "$name" =~ ^[A-Za-z0-9._-]+$ ]] || fail "$dir/$name: an artefact's name may use only letters, digits, '.', '_' and '-'"
done < <(find . -mindepth 1 -print0)

sha256sum --check --strict SHA256SUMS

listed="$(sed -E 's/^[0-9a-f]{64} [ *]//' SHA256SUMS | sort)"
for name in *; do
  case "$name" in SHA256SUMS | release-notes.md) continue ;; esac
  grep -qxF -- "$name" <<<"$listed" || fail "$name is in $dir but not in SHA256SUMS"
done

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  {
    echo ""
    echo "| Artefact | Bytes | SHA-256 |"
    echo "|---|---:|---|"
    for name in *; do
      echo "| \`$name\` | $(stat -c %s "$name") | \`$(sha256sum "$name" | cut -d' ' -f1)\` |"
    done
  } >>"$GITHUB_STEP_SUMMARY"
fi
echo "All artefacts in $dir match SHA256SUMS."
