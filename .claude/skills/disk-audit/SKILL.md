---
name: disk-audit
description: >
  Audit a developer machine's disk usage, find what is actually eating space, explain
  why it keeps refilling, and optionally clean it up with confirmation. Use whenever
  the user mentions low disk space, a full disk, "running out of space", "my machine
  is slow/hanging", "what's taking up space", "clean up my disk", "free up space",
  emulator or simulator bloat, huge caches, or complains they have to keep cleaning
  the same things over and over. Also use before big installs ("do I have room for
  X?") and when a build fails with no-space-left errors. Prefer this over ad-hoc
  `du`/`df` commands — it measures the whole machine in one pass and separates
  regenerable caches from things that need a structural fix.
---

# Disk audit

Free space on a dev machine is a flow, not a level. Builds, emulators, and package
managers write continuously; most of what they write is never reclaimed. So the useful
question is never "what can I delete today" — it's **"what will still be filling this
disk next week, and what changes that."**

Deleting caches feels productive and buys back space within the hour. That relief is
real but temporary: a purged Gradle or npm cache re-downloads on the next build, often
larger than before, and costs build time in the process. Treat cache deletion as
emergency triage. Treat the growth mechanism as the actual fix.

## 1. Measure before touching anything

`<skill>` is the folder that contains this file.

```bash
bash <skill>/scripts/scan.sh            # >=500MB items
bash <skill>/scripts/scan.sh --min-mb 2000
bash <skill>/scripts/scan.sh --fresh    # rebuild the cache
```

The script does one `du` pass over `$HOME` (several minutes on a full disk), caches it,
and derives every section from that cache — so re-runs are seconds. It only reads.

Warn the user about the first-run wait rather than letting it look hung. If the disk is
so full that things are actively failing, say so up front and offer the fastest safe win
(usually build artifacts or an orphaned app container) before the full scan finishes.

Read the output as a whole before proposing anything. Guessing which directory is big
wastes a delete on the wrong target — the sections deliberately include a top-level
`$HOME` listing so hogs that aren't on the known-offender list still surface.

`references/hogs.md` catalogs the usual suspects with paths, what each is safe to do,
and its structural fix. Read it when you hit something you don't recognise, or when you
want the growth-capping settings for a specific tool.

## 2. Sort what you found into three buckets

This classification is the whole job. Everything after it is mechanical.

**Regenerable** — rebuilt automatically, no human decision. Package and build caches,
old toolchain versions, `node_modules`, `build/`, `.dart_tool`, `DerivedData`, stale
simulators, orphaned containers of uninstalled apps. Safe to delete; costs only rebuild
time. Prefer stale ones: a `node_modules` untouched for eight months is free, while the
one for today's project will be back in ten minutes.

**Reconstructible with effort** — deleting costs a download or a re-setup, and possibly
state the user cares about. Emulator images and AVDs, SDK system images, NDK, container
VM disks, model weights. These need an explicit yes, and the ask should name what is
lost: "this AVD has your logged-in test accounts on it."

**Never automatic** — user data. Documents, photos, messaging media, Downloads, project
source, anything under a VCS working tree. You can *report* these, and often should
(messaging apps quietly hoard tens of gigabytes of media). You do not delete them. Point
the user at the in-app control instead, since that is usually where the safe bulk
deletion lives.

When something is ambiguous, it belongs one bucket safer than your first instinct.

## 3. Diagnose why it refills

This is the part that makes the audit worth running, and it is the part most easily
skipped. For each large item, ask what *writes* to it and whether anything ever removes
what it wrote. Common mechanisms:

- **Snapshots that never shrink.** Android emulators write a quickboot snapshot and grow
  `userdata-qemu.img` on every run; nothing compacts them. Fifteen AVDs on a machine
  where two get used is a permanent tax that grows with use.
- **Versioned caches that accumulate rather than rotate.** Gradle keeps a full cache
  tree per version; old ones linger after you upgrade.
- **Sparse disk images that only grow.** Docker Desktop's `Docker.raw` never returns
  freed blocks to the OS without an explicit reclaim.
- **Duplicate tooling.** Two container runtimes, several JDKs, multiple Flutter or Node
  versions — each carrying a full copy of its world.
- **Abandoned projects.** Build output for work finished a year ago sits at full size.
- **Sync and media defaults.** Auto-download of every image and video in every chat.

Then propose the change that stops the growth, not just the delete: force cold boot and
drop snapshots, cap a cache, uninstall the runtime you don't use, turn off auto-download,
delete the emulator you never open. One structural fix is worth more than several
cleanups, because it works while the user isn't paying attention.

Say plainly which recommendations are one-time reclaims and which are permanent. Users
who have been cleaning repeatedly are usually asking for the second kind even when they
phrase it as the first.

## 4. Clean, with the user in the loop

Only when the user has asked for cleanup — an audit alone stops at step 3.

Show what you intend to delete, with sizes and last-used dates, and get a yes. Use
your question tool (`AskUserQuestion` in Claude Code) when the choice is genuinely theirs (which emulators to keep, which of
two redundant tools to drop) — that is faster for them than prose and leaves a clear
record of what they approved.

Delete regenerable items freely once approved. For anything in bucket two, confirm
individually. Never delete a path you haven't measured and shown, never expand a glob
into `rm` without listing what it matched first, and never touch bucket three.

Re-check `df -h` after each significant deletion so the reported number is measured
rather than predicted, and report what actually happened — including the parts you
skipped and why.

If reclaimed space seems not to appear, check APFS local snapshots
(`tmutil listlocalsnapshots /System/Volumes/Data`); Time Machine can hold deleted blocks
for a day or so. Absence of snapshots means the space is genuinely still in use and you
measured the wrong thing.

Close by naming what is left for the user to do themselves — the in-app cleanups and
settings you can't reach — and what the structural fixes will keep saving.

## Scope

macOS paths and tooling (`du`, `stat -f`, `tmutil`, `mdfind`, `xcrun simctl`). The
classification and diagnosis carry over to Linux, but the specific paths in the script
and reference do not.
