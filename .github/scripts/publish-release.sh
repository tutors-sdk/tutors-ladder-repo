#!/usr/bin/env bash
# Attaches a rung's checked artefacts to a draft GitHub release and publishes it.
#
#   publish-release.sh create    rungs 1 to 7: make the draft release on TARGET_SHA first. Publishing
#                                it is what creates the tag, so the tag comes last.
#   publish-release.sh existing  rungs 8 to 10: release-please has already made the tag and the draft.
#
# Environment: TAG (rung-NN-vX.Y.Z), TARGET_SHA (the checked commit, 40 hex digits), ARTEFACTS (the
# folder verify-artefacts.sh passed), GH_TOKEN, GITHUB_REPOSITORY.
#
# Never moves or deletes a tag and never touches a published release. Afterwards it checks that the
# tag names TARGET_SHA and says so loudly if it does not; a wrong tag is followed by a new release,
# never repaired by hand (docs/releasing.md#when-a-release-goes-wrong).
set -euo pipefail

mode="${1:?usage: publish-release.sh create|existing}"
: "${TAG:?}" "${TARGET_SHA:?}" "${ARTEFACTS:?}" "${GITHUB_REPOSITORY:?}"
fail() { echo "::error title=Publish $TAG::$*"; exit 1; }

[[ "$TAG" =~ ^rung-[0-9]{2}-v[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "'$TAG' is not a rung-NN-vX.Y.Z tag"
[[ "$TARGET_SHA" =~ ^[0-9a-f]{40}$ ]] || fail "'$TARGET_SHA' is not a full commit SHA"
repo="repos/$GITHUB_REPOSITORY"

# The commit a tag names, through its tag object when it is annotated; empty when there is no tag.
tag_commit() {
  local obj
  obj="$(gh api "$repo/git/matching-refs/tags/$TAG" --jq ".[] | select(.ref == \"refs/tags/$TAG\") | .object.type + \" \" + .object.sha")"
  case "$obj" in
    "") echo "" ;;
    "commit "*) echo "${obj#commit }" ;;
    "tag "*) gh api "$repo/git/tags/${obj#tag }" --jq .object.sha ;;
    *) fail "could not read what $TAG names ('$obj')" ;;
  esac
}

# Every release with this tag name, drafts included (the token can see drafts: it may write contents).
releases_for_tag() {
  gh api --paginate "$repo/releases?per_page=100" --jq ".[] | select(.tag_name == \"$TAG\") | {id, draft, upload_url}" | jq -s .
}

case "$mode" in
  create)
    [ -z "$(tag_commit)" ] || fail "$TAG already exists. A tag is never moved: bump the version and release again."
    found="$(releases_for_tag)"
    if [ "$(jq length <<<"$found")" != 0 ]; then
      fail "A release named $TAG already exists (perhaps a draft left by a failed run). Look at it on the releases page; delete it only if it is a draft that was never published, then run this workflow again."
    fi
    release="$(jq -n --arg tag "$TAG" --arg sha "$TARGET_SHA" --rawfile body "$ARTEFACTS/release-notes.md" \
      '{tag_name: $tag, target_commitish: $sha, name: $tag, body: $body, draft: true, prerelease: false}' |
      gh api --method POST "$repo/releases" --input - --jq '{id, draft, upload_url}')"
    echo "Created draft release $TAG on $TARGET_SHA."
    ;;
  existing)
    found="$(releases_for_tag)"
    [ "$(jq length <<<"$found")" = 1 ] || fail "expected one release named $TAG, found $(jq length <<<"$found")"
    release="$(jq '.[0]' <<<"$found")"
    [ "$(jq -r .draft <<<"$release")" = true ] || fail "the release $TAG is already published, so its assets cannot change. Nothing to do; if it is missing artefacts, release a new version."
    actual="$(tag_commit)"
    [ "$actual" = "$TARGET_SHA" ] || fail "$TAG names '$actual', but the artefacts were built from $TARGET_SHA"
    ;;
  *) fail "unknown mode '$mode'" ;;
esac

id="$(jq -r .id <<<"$release")"
upload="$(jq -r .upload_url <<<"$release")"
upload="${upload%%\{*}"

# A re-run of a failed job finds the assets it uploaded before; a draft's assets may be replaced.
existing_assets="$(gh api --paginate "$repo/releases/$id/assets?per_page=100" --jq '.[] | "\(.id) \(.name)"')"
count=0
for file in "$ARTEFACTS"/*; do
  name="$(basename "$file")"
  [ "$name" = release-notes.md ] && continue
  old="$(awk -v n="$name" '$2 == n { print $1 }' <<<"$existing_assets")"
  if [ -n "$old" ]; then
    gh api --method DELETE "$repo/releases/assets/$old" --silent
  fi
  gh api --method POST "$upload?name=$name" -H "Content-Type: application/octet-stream" --input "$file" --silent
  echo "Attached $name"
  count=$((count + 1))
done

gh api --method PATCH "$repo/releases/$id" -F draft=false --silent
echo "Published $TAG."

# Publishing a draft creates its tag at the draft's target commit (create) or keeps release-please's
# tag (existing). Check, rather than trust, that the tag names the checked commit.
actual="$(tag_commit)"
if [ "$actual" != "$TARGET_SHA" ]; then
  fail "$TAG names '$actual', not the checked commit $TARGET_SHA. Do not move or delete the tag: mark the release as not to be used in its notes, and release a new version (docs/releasing.md#when-a-release-goes-wrong)."
fi
published="$(gh api "$repo/releases/$id" --jq '[.draft, (.assets | length)] | @tsv')"
[ "$published" = "$(printf 'false\t%s' "$count")" ] || fail "after publishing, the release reads '$published' (draft, assets); expected 'false $count'"

html="$(gh api "$repo/releases/$id" --jq .html_url)"
if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  echo "Published [$TAG]($html) with $count artefacts; the tag names \`$TARGET_SHA\`." >>"$GITHUB_STEP_SUMMARY"
fi
echo "$TAG names $TARGET_SHA and carries $count artefacts: $html"
