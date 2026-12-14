# Known space sinks on a macOS dev machine

Each entry: where it lives, why it grows, what is safe, and the change that stops the
growth. Sizes in the examples come from a real 460GB M1 machine that had 3.9GB free.

## Contents
- [Android](#android)
- [Xcode / iOS](#xcode--ios)
- [Build & package caches](#build--package-caches)
- [Containers & VMs](#containers--vms)
- [Project build artifacts](#project-build-artifacts)
- [App data & media](#app-data--media)
- [Models](#models)
- [Space that won't come back](#space-that-wont-come-back)

---

## Android

### AVDs — `~/.android/avd/*.avd`
Usually the single largest item on a mobile dev's machine (76GB across 15 AVDs in the
example). Each run appends to a quickboot snapshot and grows `userdata-qemu.img.qcow2`;
nothing ever compacts them. A 16GB AVD is mostly accumulated state, not the OS image.

- **Safe:** delete AVDs you don't open. Check `stat -f '%Sm' ~/.android/avd/*.avd` — most
  machines have a handful used this week and a dozen untouched for a year.
- **Safe:** delete `*.avd/snapshots/`. Costs a slower next boot, nothing else.
- **Asks first:** wiping an AVD's userdata (`emulator -avd NAME -wipe-data`) reclaims the
  bulk but factory-resets it — installed apps and logged-in test accounts are gone.
- **Structural fix:** `fastboot.forceColdBoot=yes` in the AVD's `config.ini` (or Device
  Manager → Edit → Boot option → Cold Boot). Snapshot growth stops for good; boot takes
  ~20s longer. Also shrink the data partition and sdcard at creation time — the defaults
  are generous.
- Delete the `.ini` alongside the `.avd` directory or the device lingers in the UI.

### System images — `~/Library/Android/sdk/system-images/<api>/`
2–8GB per API level and they accumulate silently across SDK Manager updates.

- Find what's actually referenced: `grep -h '^image.sysdir' ~/.android/avd/*.avd/config.ini`
- Anything not referenced is deletable; the SDK Manager re-downloads on demand.

### NDK — `~/Library/Android/sdk/ndk/`
~14GB. Only needed for native C++ builds. Most Flutter and React Native apps never touch
it locally. Gradle re-downloads the exact version a project pins.

### Gradle — `~/.gradle/`
Two separate growths. `caches/<version>/` is a full tree per Gradle version (11GB and
6.4GB side by side in the example), and `wrapper/dists/` keeps every distribution ever
downloaded. `modules-2/` is the shared dependency cache.

- **Safe but temporary:** deleting version caches reclaims a lot and they rebuild on the
  next build — often larger than before. This is triage, not a fix.
- **Structural fix:** modern Gradle evicts cache entries unused for 30 days on its own,
  so the durable win is deleting *old version* directories and stale wrapper dists after
  an upgrade, not nuking the active cache. `~/.gradle/caches/journal-1` drives that
  eviction; leave it alone.

---

## Xcode / iOS

- `~/Library/Developer/CoreSimulator/Devices` — simulator runtimes and per-device data.
  `xcrun simctl delete unavailable` removes devices whose runtime is gone. Safe and
  usually instant. `xcrun simctl list devices` to see the rest.
- `~/Library/Developer/Xcode/DerivedData` — build intermediates, always regenerable.
- `~/Library/Developer/Xcode/iOS DeviceSupport` — symbols per iOS version ever connected;
  several GB each, safe to delete for versions you no longer debug.
- `~/Library/Developer/Xcode/Archives` — **not** regenerable. These are shipped builds
  with their dSYMs; you need them to symbolicate crash reports from the App Store.

---

## Build & package caches

All regenerable. All come back. Delete for immediate relief, not as a strategy.

| Path | Notes |
|---|---|
| `~/.npm`, `~/Library/pnpm`, `~/.yarn/berry/cache`, `~/.bun/install/cache` | `npm cache clean --force`, `pnpm store prune`, `yarn cache clean` |
| `~/.pub-cache` | Dart/Flutter packages; `dart pub cache clean` |
| `~/.m2/repository` | Maven; no built-in prune, delete by age |
| `~/.cargo/registry`, `~/.rustup/toolchains` | Old Rust toolchains linger after updates: `rustup toolchain list` |
| `~/go/pkg/mod` | `go clean -modcache` |
| `~/.cocoapods`, `~/Library/Caches/CocoaPods` | Spec repos are large and re-clonable |
| `~/.cache` | Catch-all; inspect before deleting, some tools keep state here |
| `~/fvm`, `~/.nvm`, `~/.sdkman` | Version managers hold a full toolchain per version. Prune versions no project pins — that one *is* durable. |

---

## Containers & VMs

### Docker Desktop — `~/Library/Containers/com.docker.docker/`
The VM disk (`Docker.raw`) is sparse and grows monotonically. Deleting images inside
Docker frees space *in* the VM but does not return it to macOS.

- `docker system prune -a --volumes` first, then reclaim at the VM level via Docker
  Desktop → Settings → Resources → Disk image size, or delete and recreate the VM.
- **If Docker Desktop is uninstalled, this directory often survives** — 16GB of orphaned
  data in the example. Check with `mdfind "kMDItemCFBundleIdentifier == 'com.docker.docker'"`
  before assuming it's live.
- SIP protects a metadata plist inside; `rm -rf` reports "Operation not permitted" on
  that one file while removing everything else. The reclaim still lands.

### OrbStack, Colima, Lima, Rancher — `~/.orbstack`, `~/.colima`, `~/.lima`, `~/.rd`
Same growth model. OrbStack shrinks its disk automatically, which makes it the better
keep when a machine has two runtimes installed. **Running two container runtimes is pure
duplication** — a common and easily-fixed multi-GB waste.

---

## Project build artifacts

`node_modules`, `build/`, `.dart_tool`, `target/`, `Pods/`, `.next/`, per-project
`.gradle/` and `DerivedData/`. Individually small, collectively enormous — 20GB+ across a
`~/Documents/Development` tree in the example.

All regenerable. Sort by last-modified: artifacts for a project untouched for months are
free wins, while an active project's will be back after one build. This is the category
that most reliably explains "I cleaned last week and it's full again" — every build day
adds to it.

Durable habit: delete build output when you finish with a project, not when the disk
fills.

---

## App data & media

`~/Library/Group Containers/` and `~/Library/Containers/` — messaging apps are the
offenders here. WhatsApp held 37GB of media in the example; Telegram and Slack routinely
reach several GB.

**Never delete these directories directly** — you can corrupt the app's database and lose
message history. The cleanup lives inside the app (WhatsApp → Settings → Storage and
Data; Telegram → Data and Storage), and so does the structural fix: turn off media
auto-download and set a cache size limit.

Report the size, name the in-app path, and leave the deletion to the user.

---

## Models

`~/.ollama/models`, `~/.cache/huggingface`, `~/.lmstudio`. Multi-GB per model,
re-downloadable but slow. Ask which models are still wanted; users often keep several
they evaluated once.

---

## Space that won't come back

If a deletion doesn't show up in `df -h`:

- **APFS local snapshots.** `tmutil listlocalsnapshots /System/Volumes/Data`. Time
  Machine holds freed blocks for roughly 24h. `tmutil deletelocalsnapshots <date>`
  forces it, at the cost of that local restore point.
- **Purgeable space.** `diskutil info /` — macOS counts some reclaimable space as used
  until pressure forces it out.
- **A process still holding the file.** Deleting an open file frees nothing until the
  process exits: `lsof +L1`.
- **You measured the wrong thing.** With no snapshots and nothing holding files, the
  space is genuinely in use — go back to the scan output.
