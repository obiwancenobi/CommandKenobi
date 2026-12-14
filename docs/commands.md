# Command and skill guide

Details for each command and skill. For the install and a short overview, see the [README](../README.md).

## Commands

### `/commit-all`, `/commit-staged`, `/push-all`, `/push-staged`

1. Checks the git setup and the current branch, and warns you on protected branches such as `main`
2. Writes a commit message from your changes
3. Shows the message: accept it, ask for a different one, or cancel
4. Commits. The `push` versions also upload to the remote.

The `all` versions include every change. The `staged` versions include only what you selected with `git add`.

[See workflow diagram](git-commit-workflow.md).

### `/create-pr`

1. Runs pre-flight checks and stages all changes
2. Review and accept the generated commit message
3. Changes are committed and pushed
4. AI generates PR title and body from changes
5. If `gh` is available, creates PR via CLI; otherwise opens browser for manual creation

[See workflow diagram](create-pr-workflow.md) for the gh CLI fallback.

### `/plan-interview <feature-description>`

1. AI assistant asks clarifying questions
2. Review and confirm final spec outline
3. Git branch is created (if in git repo)
4. Spec is written to `plan.md`

### `/generate-social-content <topic>`

1. Execute with a topic (or without args to be prompted)
2. Select your timezone for best-time-to-post recommendations
3. Multi-select target platforms (LinkedIn, Twitter/X, Instagram, Facebook, TikTok, Reddit, YouTube)
4. Select content goal (Awareness, Engagement, Leads, Launch, Education, Community)
5. AI assistant launches parallel subagents — one per platform
6. A humanizer subagent rewrites every file to remove AI-sounding patterns
7. A `summary.md` with posting calendar is generated

**Output:** `social-content/<topic-slug>/` containing per-platform content files and a posting calendar.

[See workflow diagram](generate-social-content-diagram.md) for the full flow and subagent architecture.

### `/generate-onboarding [focus area]`

1. AI assistant scans project structure and identifies languages, frameworks, entry points
2. Launches 5 parallel research subagents (execution flow, data flow, config, patterns, dependencies)
3. Each subagent traces its area and returns findings with file:line references
4. Tour builder generates a self-contained HTML file with Mermaid diagrams

**Output:** `docs/onboarding.html` (or `docs/onboarding-<focus>.html` if a focus area is provided) — open in any browser for a guided code tour. This repo's own tour is checked in at [docs/onboarding.html](onboarding.html) as a sample.

[See workflow diagram](generate-onboarding-workflow.md) for the full pipeline.

### `/harness-map`

1. AI assistant reads the rendering template at `templates/harness-map.html`
2. Enumerates the live session harness: core tools, deferred tools, MCP servers, agent types, and all skills grouped by source
3. Injects the fresh data into the template (rendering code is never rewritten)
4. Saves the result and opens it (Claude Code additionally publishes it as an Artifact)

**Output:** `docs/harness-map.html` — an interactive force-directed graph with search, zoom, collapse/expand, and dark/light themes.

[See workflow diagram](harness-map-workflow.md) for the full flow and template architecture.

### `/ship [notes]`

1. Execute `/ship` (optionally with notes: `/ship base develop` or a PR title)
2. AI assistant branches off protected branches, commits pending work with a Conventional Commits message, and pushes
3. Opens a PR via `gh` (or reuses an existing one) and reports the URL immediately
4. Babysits the PR: polls checks and review comments, fixes failures, pushes updates
5. Triages every review comment: crucial issues (bugs, security, data loss) get fixed; non-crucial nits get a brief reply explaining the skip — AI reviewers (CodeRabbit, Copilot, Gemini) are treated as suggestions, not orders
6. Replies to and resolves every review thread; dismisses bot reviews stuck in "Changes requested" (never a human's)
7. Merges automatically (`--squash --delete-branch`) once checks are green and all threads are resolved

**Autonomous by design** — it only stops for genuine blockers: unresolvable merge conflicts, ambiguous test failures, or review feedback needing a human decision.

[See workflow diagram](ship-workflow.md) for the full flow and review comment triage.

### `/babysit [notes]`

1. Reads the project rules first (base branch, branch names, merge method)
2. Commits, pushes, and opens a PR, or reuses an existing one
3. Answers every review comment with a fix or a reason, and repairs failing checks
4. When the PR is green, asks: auto merge, manual merge, or keep watching

**`/babysit` or `/ship`?** `/babysit` asks before the merge and uses a merge commit by default. `/ship` merges without a question and squashes.

### `/plan-interview-file <path>`

Same interview as `/plan-interview`, but it starts from a spec file that you already have. It shows the outline before it overwrites the file.

### `/add-documentation`

Writes documentation for the code or feature that you are working on now. Open the file or name the feature in the chat first.

### `/explain <topic> [in <language>]`

Runs the `explain` skill. Example: `/explain garbage collection in Bahasa Indonesia`.

**Output:** `explain-<topic>.html` in the current directory.

### `/disk-audit [clean | focus area]`

Runs the `disk-audit` skill. Without an argument it only measures and reports. With `clean` it proposes a cleanup and waits for your approval.

### `/ios-deploy [flavor]`

Builds a Flutter app in release mode and installs it on a connected iPhone. Needs a Mac with Xcode, and Developer Mode on the iPhone.

### `/build-prod-aab`

Builds a signed Flutter `.aab`, then checks the version, package name, signing certificate, and AdMob IDs inside the bundle. Needs release signing in `android/key.properties`. It does not upload the bundle.

## Skills

| Skill | What you get | Needs |
|-------|--------------|-------|
| `explain` | A plain explanation, a real-world analogy, and an interactive HTML animation | Nothing extra |
| `disk-audit` | A report of what fills your disk, why it refills, and an optional cleanup | macOS |
| `app-promo-video` | A portrait promo video (1080x1920 MP4, below 30 s) from your app screenshots | Node 22+, Chrome, ffmpeg |
| `app-launch-kit` | Google Play listing text, screenshots, feature graphic, promo video, release checklist, and launch posts | macOS, Node 22+, Chrome, ffmpeg, Python 3 with Pillow, adb |

Related third-party skills that pair well with the launch kit: [`aso`](https://github.com/coreyhaines31/marketingskills/tree/main/skills/aso) and [`launch`](https://github.com/coreyhaines31/marketingskills/tree/main/skills/launch) from `coreyhaines31/marketingskills`. Install them with `npx skills add coreyhaines31/marketingskills`.

## Workflow Diagrams

| Diagram | Description |
|---------|-------------|
| [Git Commit Workflow](git-commit-workflow.md) | Flow for `/commit-all`, `/commit-staged`, `/push-all`, `/push-staged` |
| [Create PR Workflow](create-pr-workflow.md) | Flow for `/create-pr` including gh CLI fallback |
| [Generate Social Content](generate-social-content-diagram.md) | Parallel subagent architecture for `/generate-social-content` |
| [Generate Onboarding](generate-onboarding-workflow.md) | Code tour generation pipeline for `/generate-onboarding` |
| [Harness Map](harness-map-workflow.md) | Template + live-data injection flow for `/harness-map` |
| [Ship Workflow](ship-workflow.md) | PR-to-merge flow for `/ship` including review comment triage |
