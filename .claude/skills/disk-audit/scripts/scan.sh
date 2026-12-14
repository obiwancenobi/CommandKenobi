#!/usr/bin/env bash
# disk-audit: measure space sinks on macOS. Read-only — deletes nothing.
#
# One `du` pass over $HOME populates a cache; every section is then an instant
# filter over that cache. Re-runs reuse the cache (pass --fresh to rebuild).
#
# Usage: scan.sh [--min-mb N] [--fresh]
set -uo pipefail

MIN_MB=500
FRESH=0
while [ $# -gt 0 ]; do
  case "$1" in
    --min-mb) MIN_MB="${2:-500}"; shift 2 ;;
    --fresh)  FRESH=1; shift ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done
MIN_KB=$((MIN_MB * 1024))
# Private to this user: the cache lists every directory in $HOME.
umask 077
CACHE_DIR="$HOME/Library/Caches/disk-audit"
mkdir -p "$CACHE_DIR" && chmod 700 "$CACHE_DIR" || { echo "cannot use $CACHE_DIR" >&2; exit 1; }
CACHE="$CACHE_DIR/du.tsv"

if [ "$FRESH" = 1 ] || [ ! -s "$CACHE" ]; then
  echo "Walking \$HOME (one pass, a few minutes on a full disk)..." >&2
  # -x: stay on one filesystem, skips network/Time Machine mounts.
  # -d 5: deep enough for ~/Library/Android/sdk/system-images/<api>.
  TMP=$(mktemp "$CACHE_DIR/du.XXXXXX") || exit 1
  trap 'rm -f "$TMP"' EXIT
  du -kxd 5 "$HOME" 2>/dev/null > "$TMP"; [ -s "$TMP" ] && mv "$TMP" "$CACHE"
else
  echo "Using cached scan from $(stat -f '%Sm' "$CACHE"). Pass --fresh to rebuild." >&2
fi

# rows <min_kb> <extended-regex matching the path column>
# Prints: size  last-modified  path, biggest first.
rows() {
  awk -F'\t' -v min="$1" -v re="$2" -v home="$HOME" '
    $1 >= min && $2 ~ re { print }
  ' "$CACHE" | sort -rn | while IFS=$'\t' read -r kb path; do
    size=$(awk -v k="$kb" 'BEGIN{ if(k>=1048576) printf "%.1fG",k/1048576; else if(k>=1024) printf "%.0fM",k/1024; else printf "%dK",k }')
    printf '%8s  %s  %s\n' "$size" "$(stat -f '%Sm' -t '%Y-%m-%d' "$path" 2>/dev/null || echo '     ?    ')" "${path/#$HOME/~}"
  done
}

# Anchor a list of absolute paths into one alternation regex, exact match.
anchor() { local IFS='|'; echo "^($*)\$"; }

H=$(printf '%s' "$HOME" | sed 's/[][\.*^$(){}?+|/]/\\&/g')

echo "=== FREE SPACE ==="
df -h / /System/Volumes/Data 2>/dev/null
echo
echo "Thresholds: general sections >= ${MIN_MB}MB; detail sections show everything."

echo
echo "=== BIGGEST IN \$HOME (top level — catches hogs not on the known list) ==="
rows "$MIN_KB" "^$H/[^/]+\$"

echo
echo "=== DEV TOOLCHAINS ==="
rows "$MIN_KB" "$(anchor \
  "$H/Library/Android/sdk" "$H/\\.android/avd" "$H/\\.gradle" \
  "$H/Library/Developer/CoreSimulator" "$H/Library/Developer/Xcode/DerivedData" \
  "$H/Library/Developer/Xcode/iOS DeviceSupport" "$H/Library/Developer/Xcode/Archives" \
  "$H/\\.cocoapods" "$H/\\.pub-cache" "$H/\\.m2" "$H/\\.cargo" "$H/\\.rustup" \
  "$H/go/pkg" "$H/\\.nvm" "$H/\\.bun/install/cache" "$H/Library/pnpm" \
  "$H/\\.npm" "$H/\\.yarn/berry/cache" "$H/\\.cache")"

echo
echo "=== CONTAINERS & VMS ==="
rows "$MIN_KB" "$(anchor \
  "$H/Library/Containers/com\\.docker\\.docker" "$H/Library/Group Containers/group\\.com\\.docker" \
  "$H/\\.docker" "$H/\\.orbstack" "$H/Library/Group Containers/[^/]*orbstack" \
  "$H/\\.colima" "$H/\\.lima" "$H/\\.rd" "$H/Library/Containers/com\\.utmapp\\.UTM")"

echo
echo "=== MODELS ==="
rows "$MIN_KB" "$(anchor "$H/\\.ollama" "$H/\\.cache/huggingface" "$H/\\.lmstudio")"

echo
echo "=== APP DATA (containers — messaging apps hoard media here) ==="
rows "$MIN_KB" "^$H/Library/(Group )?Containers/[^/]+\$"

echo
echo "=== EMULATOR DETAIL: per-AVD ==="
rows 1 "^$H/\\.android/avd/[^/]+\\.avd\$"
echo "-- snapshots (regrow on every quickboot; delete + force cold boot to stop) --"
rows 1 "^$H/\\.android/avd/[^/]+\\.avd/snapshots\$"

echo
echo "=== ANDROID SYSTEM IMAGES ==="
rows 1 "^$H/Library/Android/sdk/system-images/[^/]+\$"
if compgen -G "$HOME/.android/avd/*.avd/config.ini" > /dev/null; then
  echo "-- referenced by your AVDs (anything else is deletable) --"
  grep -h '^image\.sysdir' "$HOME"/.android/avd/*.avd/config.ini 2>/dev/null | sed 's/^/   /' | sort -u
fi

echo
echo "=== GRADLE DETAIL (version caches + wrapper dists are regenerable) ==="
rows 1 "^$H/\\.gradle/(caches|wrapper/dists)/[^/]+\$"

echo
echo "=== POSSIBLE ORPHANS (>1G of app data, no installed app found) ==="
awk -F'\t' -v h="$HOME" '$1>=1048576 && $2 ~ "^"h"/Library/Containers/[^/]+$" {print $1"\t"$2}' "$CACHE" \
| sort -rn | while IFS=$'\t' read -r kb path; do
  id=$(basename "$path")
  case "$id" in com.apple.*) continue ;; esac
  mdfind "kMDItemCFBundleIdentifier == '$id'" 2>/dev/null | grep -q . && continue
  printf '%8.1fG  ORPHAN?  %s\n' "$(awk -v k="$kb" 'BEGIN{print k/1048576}')" "${path/#$HOME/~}"
done
echo "(best-effort — confirm the app is really uninstalled before deleting)"

echo
echo "=== PROJECT BUILD ARTIFACTS (regenerate on next build; the real reason a dev disk refills) ==="
ROOTS=()
for r in "$HOME/Documents" "$HOME/Projects" "$HOME/Developer" "$HOME/dev" "$HOME/src" "$HOME/code" "$HOME/work" "$HOME/repos"; do
  [ -d "$r" ] && ROOTS+=("$r")
done
if [ ${#ROOTS[@]} -gt 0 ]; then
  find "${ROOTS[@]}" -maxdepth 6 \( \
      -name node_modules -o -name build -o -name .dart_tool -o -name target \
      -o -name Pods -o -name .next -o -name DerivedData -o -name .gradle \
    \) -type d -prune -print 2>/dev/null \
  | tr '\n' '\0' | xargs -0 du -sk 2>/dev/null | sort -rn | head -25 \
  | while read -r kb path; do
      [ "$kb" -lt 262144 ] && continue   # >=256M only
      printf '%8s  %s  %s\n' \
        "$(awk -v k="$kb" 'BEGIN{ if(k>=1048576) printf "%.1fG",k/1048576; else printf "%.0fM",k/1024 }')" \
        "$(stat -f '%Sm' -t '%Y-%m-%d' "$path" 2>/dev/null)" "${path/#$HOME/~}"
    done
  echo "(stale ones — last touched months ago — are free wins; active projects will just rebuild)"
else
  echo "(no common code roots found)"
fi
