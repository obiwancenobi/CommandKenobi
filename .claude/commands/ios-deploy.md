---
description: Build a Flutter iOS release and install it on a physical iPhone
argument-hint: "[flavor] [--dart-define=KEY=VALUE ...]"
allowed-tools: Bash, Read
---

Build the current Flutter project in **release** mode and install it on a connected physical iPhone, so it launches standalone from the home screen.

Arguments: $ARGUMENTS. First word = flavor if given. Pass the rest through (for example `--dart-define=KEY=VALUE`).

## Pre-flight Checks

Run every shell command below with the Bash tool.

1. **Project**: confirm that `pubspec.yaml` and `ios/` exist.
2. **Flutter binary**: if `.fvmrc` or `.fvm/` exists in the project root, use `fvm flutter`. Otherwise use `flutter`.
3. **Device**: run `xcrun devicectl list devices`. Pick the single available physical iPhone. If there is more than one, ask in chat which one to use.
4. Capture both device ids: the devicectl **Identifier** (UUID), and the **udid** from `xcrun devicectl device info details --device <UUID>` (field `hardwareProperties.udid`).
5. Verify `developerModeStatus: enabled`. If it is not enabled, tell the user to enable Developer Mode on the iPhone and stop.

## Workflow

### 1. Build and install
```
[fvm] flutter run -d <udid> --release [--flavor <flavor>] [extra args]
```
Run it in the background and watch the output. After the app starts, stop this process. The app stays installed.

### 2. Handle the flavor path quirk
If the build succeeds but Flutter reports `Could not find the built application bundle at build/ios/iphoneos/Runner.app`, the app is at `build/ios/Release-<flavor>-iphoneos/Runner.app`. Install it directly:
```
xcrun devicectl device install app --device <UUID> build/ios/Release-<flavor>-iphoneos/Runner.app
```
Success output contains `App installed:` with the bundle ID.

### 3. Report
Give the installed bundle ID and the device name. If the app is signed with a free Apple ID, remind the user that it expires in 7 days and that this command refreshes it.

## Error Handling

- **Dart SDK version mismatch**: The Flutter binary is wrong. Use `fvm flutter`, or run `fvm use`.
- **No devices listed**: Tell the user to connect or pair the iPhone and trust the Mac.
- **Signing error**: Tell the user to open `ios/Runner.xcworkspace` in Xcode and select a team under Signing & Capabilities.
