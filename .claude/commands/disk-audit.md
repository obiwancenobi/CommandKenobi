---
description: Find what fills this disk and why, and optionally clean it with approval
argument-hint: "[clean | focus area]"
allowed-tools: Bash, Read, Skill, AskUserQuestion
---

Audit the disk usage of this machine and report what uses the space, following the `disk-audit` skill.

Argument: $ARGUMENTS — can be empty, `clean`, or a focus area (for example `android`, `docker`, `caches`).

## Pre-flight Checks

1. Read the `disk-audit` skill. Use the first path that exists:
   1. `.claude/skills/disk-audit/SKILL.md` or `.kilocode/skills/disk-audit/SKILL.md` in the project
   2. `~/.claude/skills/disk-audit/SKILL.md`, `~/.agents/skills/disk-audit/SKILL.md`, or `~/.kilocode/skills/disk-audit/SKILL.md`
2. Confirm that the host is macOS (`uname` prints `Darwin`). The scan script uses macOS tools.

## Workflow

1. Run `scripts/scan.sh` from the skill folder. Warn the user that the first pass takes several minutes on a full disk: it walks the home directory once and caches the result.
2. Follow the skill for the mode that the argument selects:
   - **empty** → audit only. Measure, classify, explain why the space refills, recommend fixes. Delete nothing.
   - **`clean`** → audit first, then propose a cleanup plan with sizes and last-used dates, get approval, and execute it. Regenerable items can go after one approval for the batch. Confirm each reconstructible item (emulators, SDK images, VM disks, models) individually. Never touch user data: report it and name the in-app control.
   - **a focus area** → limit the audit to that area, but still report the overall free space.
3. Before any deletion, show the plan and ask in chat for approval.
4. Finish with three lists: what is a one-time reclaim, what permanently stops the growth, and what the user must do by hand.

## Error Handling

- **Skill not found**: "The `disk-audit` skill is not installed. Copy `.claude/skills/disk-audit/` from CommandKenobi to your skills directory." Stop.
- **Host is not macOS**: Say that the scan script does not support this host. Offer a manual audit with `df -h` and `du`, using the classification from the skill.
- **"Operation not permitted" during the scan**: Tell the user to give the terminal Full Disk Access, or continue and name the directories that were not measured.
