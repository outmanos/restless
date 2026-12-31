#!/usr/bin/env bash
# Builds restless from this checkout and installs it for the current user on Linux, without root.
# Run it again to update. A running restless keeps its version until it is restarted.
#
#   tools/install-local.sh              build and install
#   tools/install-local.sh --no-build   install the existing packages/insomnia/build
#   tools/install-local.sh --rollback   go back to the previously installed version
set -euo pipefail

repo=$(cd "$(dirname "$0")/.." && pwd)
app="$repo/packages/insomnia"
data=${XDG_DATA_HOME:-$HOME/.local/share}
root="$HOME/.local/opt/restless"
bin="$HOME/.local/bin/restless"

link() { ln -sfn "$1" "$2.new" && mv -T "$2.new" "$2"; }

case ${1:-} in
  '' | --no-build) ;;
  --rollback)
    [ -e "$root/previous" ] || { echo "No previous version to go back to." >&2; exit 1; }
    old=$(readlink "$root/current")
    link "$(readlink "$root/previous")" "$root/current"
    link "$old" "$root/previous"
    echo "Now on $(readlink "$root/current"). Restart restless to use it."
    exit ;;
  *) sed -n '2,8s/^# \{0,1\}//p' "$0" >&2; exit 2 ;;
esac

if [ -e "$bin" ] && [ ! -L "$bin" ]; then
  echo "$bin exists and was not made by this script." >&2
  exit 1
fi

cd "$app"
[ "${1:-}" = --no-build ] || npm run build
[ -f build/entry.main.min.js ] || { echo "Nothing built yet. Run without --no-build." >&2; exit 1; }
USE_HARD_LINKS=false npx electron-builder build --config electron-builder.config.js --linux dir --publish never

commit=$(git rev-parse --short HEAD)
[ -z "$(git status --porcelain --untracked-files=no)" ] || commit+=-modified
version="$(node -p "require('./package.json').version")-$commit-$(date +%Y%m%d%H%M%S)"

mkdir -p "$root" "$(dirname "$bin")" "$data/applications" "$data/icons/hicolor/scalable/apps"
cp -a --reflink=auto dist/linux-unpacked "$root/$version"

[ ! -L "$root/current" ] || link "$(readlink "$root/current")" "$root/previous"
link "$version" "$root/current"
link "$root/current/restless" "$bin"

cp src/icons/icon.svg "$data/icons/hicolor/scalable/apps/restless.svg"
cat > "$data/applications/restless.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=Restless
Comment=The local-first API client
Exec="$root/current/restless" %U
Icon=restless
Terminal=false
Categories=Development;
Keywords=GraphQL;REST;gRPC;SOAP;openAPI;GitOps;
MimeType=x-scheme-handler/restless;
StartupWMClass=Restless
DESKTOP
update-desktop-database -q "$data/applications" 2>/dev/null || true

# Keep the current and previous versions, and any that is still running.
for dir in "$root"/[0-9]*-*/; do
  dir=${dir%/}
  name=${dir##*/}
  [ "$name" != "$(readlink "$root/current")" ] || continue
  [ "$name" != "$(readlink "$root/previous" || true)" ] || continue
  ! readlink /proc/[0-9]*/exe 2>/dev/null | grep -qF "$dir/" || continue
  rm -rf "$dir"
done

echo "Installed restless $version. Restart restless if it is open."
