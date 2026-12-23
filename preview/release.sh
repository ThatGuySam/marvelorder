#!/bin/sh
# Builds, checks and assembles both Workers from committed files. It deploys nothing.
# Run it from the repository root, through the machine queue:
#   sh preview/release.sh RELEASE_FOLDER
#
# Needs bun install at the root and in preview/mount/account, and preview/site data and artwork
# from the last bun preview/build.ts. updater/README.md has the steps that follow.
set -eu
folder=${1:?Usage: sh preview/release.sh RELEASE_FOLDER}
root=$(git rev-parse --show-toplevel)
cd "$root"
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "Commit or undo your changes first."; exit 1; }
[ ! -e "$folder" ] || { echo "$folder is already there. Choose a new folder."; exit 1; }

node_modules/.bin/astro build --root preview
rm -rf preview/mount/dist
node preview/mount/build.mjs
node preview/mount/check.mjs
node preview/home/check.mjs
node preview/updater/check.mjs

# Everything the two bundles read, as it is in the commit
mkdir -p "$folder"
git archive HEAD preview src tsconfig.json package.json | tar -x -C "$folder"
cp -r preview/mount/dist preview/mount/routes.json "$folder/preview/mount/"
cp preview/site/data.json "$folder/preview/site/"
ln -s "$root/node_modules" "$folder/node_modules"
ln -s "$root/preview/mount/account/node_modules" "$folder/preview/mount/account/node_modules"
for worker in mount updater; do
    node_modules/.bin/wrangler deploy --dry-run --config "$folder/preview/$worker/wrangler.jsonc"
done
echo "Ready in $folder, from $(git rev-parse HEAD)"
