---
description: Build a Flutter production AAB and verify it before the Play Store upload
allowed-tools: Bash, Read, Grep, Glob
---

Build a signed production `.aab` for the Flutter project in the current directory, then verify the contents of the bundle. If the project uses AdMob, confirm that the real AdMob IDs are in the bundle. Run from the repo root.

## Pre-flight Checks

Run every shell command below with the Bash tool.

### 1. Discover the project facts
Derive these from the repo. Do not assume them:

```bash
cat android/app/build.gradle.kts android/app/build.gradle 2>/dev/null \
  | grep -o 'applicationId *=* *"[^"]*"'                                   # application ID
grep -n "productFlavors\|flavorDimensions" android/app/build.gradle*        # does the project use flavors?
ls admob.*.json 2>/dev/null                                                # dart-define file(s), if any
grep -i admob android/gradle.properties 2>/dev/null                        # AdMob app ID property, if any
```

- If there is a `production` or `prod` flavor, build with that flavor. If there are no flavors, build without `--flavor`. If flavors exist but neither name is present, ask in chat which one to build.
- If an `admob.android.json` (or a similar dart-define file) exists, pass it with `--dart-define-from-file`.
- If `.fvmrc` or `.fvm/` exists, use `fvm flutter`. Otherwise use `flutter`.

### 2. Check the preconditions
Stop and report if any of these fails:

```bash
git status --short               # must be empty, on the intended release branch
grep '^version:' pubspec.yaml    # confirm that this is the version to publish
ls android/key.properties        # the release signing config must exist
df -h .                          # about 3 GB free is necessary
```

If the project reads an AdMob dart-define file but the file is missing, do NOT build with test IDs. Ask the user for the real ad unit IDs. Google test IDs start with `ca-app-pub-3940256099942544`. A real ID never does.

## Workflow

### 1. Build

```bash
[fvm] flutter build appbundle [--flavor <flavor>] --obfuscate --split-debug-info=build/symbols [--dart-define-from-file=admob.android.json]
```

Output: `build/app/outputs/bundle/<flavor>Release/app-<flavor>-release.aab`, or `build/app/outputs/bundle/release/app-release.aab` without flavors. Tell the user to keep `build/symbols`: it is necessary to read obfuscated crash reports.

### 2. Verify the bundle, not only the build config
Run the checks as one script, because shell variables do not persist between calls:

```bash
set -e
AAB=<path from step 1>
APP_ID=<application ID from the pre-flight checks>
WORK=$(mktemp -d)
unzip -p "$AAB" base/manifest/AndroidManifest.xml > "$WORK/manifest.pb"
unzip -o -q "$AAB" "base/lib/arm64-v8a/libapp.so" -d "$WORK"

echo "== AdMob app ID in the manifest"
grep -ao "ca-app-pub-[0-9~]*" "$WORK/manifest.pb" | sort -u || true
echo "== ad unit IDs in the Dart code"
strings "$WORK/base/lib/arm64-v8a/libapp.so" | grep -o "ca-app-pub-[0-9]*/[0-9]*" | sort -u || true
echo "== versionName and versionCode"
python3 - "$WORK/manifest.pb" <<'PY'
import sys
d = open(sys.argv[1], "rb").read()
for key in (b"versionName", b"versionCode"):
    i = d.find(key) + len(key)          # then: 0x1a, length, value
    print(key.decode(), d[i + 2:i + 2 + d[i + 1]].decode())
PY
echo "== package"
grep -aoF "$APP_ID" "$WORK/manifest.pb" | sort -u | grep . || echo "MISSING: $APP_ID"
echo "== signing"
jarsigner -verify "$AAB" | grep "jar verified" || echo "NOT VERIFIED"
keytool -printcert -jarfile "$AAB" | grep "Owner:" | sort -u
rm -rf "$WORK"
```

Expected results:

1. **AdMob app ID** (skip if the project has no ads): the real ID is present. The test ID `ca-app-pub-3940256099942544` is absent from the manifest.
2. **Ad unit IDs** (skip if there is no dart-define ad file): every ad unit ID from the dart-define file is present. A Google test ID can also appear here. That is usually a fallback branch for test ads and is not a failure.
3. **versionName and versionCode**: both match `version: x.y.z+N` in `pubspec.yaml`.
4. **Package**: equals the application ID, with no `.staging` or `.dev` suffix.
5. **Signing**: `jar verified`, and the CN is the release certificate, not `Android Debug`.

### 3. Report
Show a table: AAB path and size, AdMob app ID, ad unit IDs found, versionName and versionCode, package, signing CN, source branch and commit. Flag each check that failed. Do not upload the bundle. If the repo has a store listing document, remind the user to update the "What's New" text (Google Play limit: 500 characters).

## Error Handling

- **"No space left on device"**: Run `[fvm] flutter clean`, then build again.
- **`android/key.properties` is missing**: "Release signing is not configured. Create android/key.properties and the keystore first." Stop.
- **Test AdMob app ID in the manifest**: The bundle is not ready for production. Report it as a failed check and do not recommend the upload.
- **`jarsigner` or `keytool` not found**: Tell the user to install a JDK, or use the one in Android Studio.
