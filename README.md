# CommandKenobi

Ready-made commands for your AI coding tool. Type `/commit-all` or `/explain`, and your AI follows a clear recipe instead of guessing.

Works with **Claude Code**, **OpenCode**, and **Kilo Code**. Free and open source.

## Install

Open your terminal, then copy and paste the block for your tool. You need [Git](https://git-scm.com/downloads).

<details>
<summary><b>Claude Code</b></summary>

```bash
git clone https://github.com/obiwancenobi/CommandKenobi.git /tmp/commandkenobi
mkdir -p ~/.claude/commands ~/.claude/skills ~/.claude/templates
cp -n /tmp/commandkenobi/.claude/commands/*.md ~/.claude/commands/
cp -Rn /tmp/commandkenobi/.claude/skills/* ~/.claude/skills/
cp -n /tmp/commandkenobi/templates/*.html ~/.claude/templates/
```

</details>

<details>
<summary><b>OpenCode</b></summary>

```bash
git clone https://github.com/obiwancenobi/CommandKenobi.git /tmp/commandkenobi
mkdir -p ~/.config/opencode/command ~/.claude/skills ~/.claude/templates
cp -n /tmp/commandkenobi/.opencode/commands/*.md ~/.config/opencode/command/
cp -Rn /tmp/commandkenobi/.claude/skills/* ~/.claude/skills/
cp -n /tmp/commandkenobi/templates/*.html ~/.claude/templates/
```

</details>

<details>
<summary><b>Kilo Code</b></summary>

```bash
git clone https://github.com/obiwancenobi/CommandKenobi.git /tmp/commandkenobi
mkdir -p ~/.kilocode/workflows ~/.kilocode/skills ~/.claude/templates
cp -n /tmp/commandkenobi/.kilocode/workflows/*.md ~/.kilocode/workflows/
cp -Rn /tmp/commandkenobi/.claude/skills/* ~/.kilocode/skills/
cp -n /tmp/commandkenobi/templates/*.html ~/.claude/templates/
```

</details>

Then restart your AI tool. Files you already have are not overwritten.

**Want only the skills?** Run this instead (needs [Node.js](https://nodejs.org)):

```bash
npx skills add obiwancenobi/CommandKenobi
```

## Try it

1. Open any project in your AI tool.
2. Type `/explain how git branches work`
3. Open the HTML file it creates. You get a small step-by-step animation.

## Which command do I need?

### Save my work

| I want to... | Type |
|---|---|
| Save all my changes | `/commit-all` |
| Save all my changes and upload them | `/push-all` |
| Save and open a pull request (PR) | `/create-pr` |
| Open a PR, fix the review comments, and ask me before merging | `/babysit` |
| Do all of that and merge **without asking** | `/ship` |

Only want some of your changes? Select them with `git add`, then use `/commit-staged` or `/push-staged`.

### Plan and understand

| I want to... | Type |
|---|---|
| Turn an idea into a clear plan | `/plan-interview a habit tracker app` |
| Improve a plan I already wrote | `/plan-interview-file plan.md` |
| Understand a topic | `/explain <topic>` |
| Get a tour of a codebase | `/generate-onboarding` |
| Write documentation | `/add-documentation` |
| See everything my AI tool can use | `/harness-map` |

### Build and launch an app

| I want to... | Type |
|---|---|
| Put my Flutter app on my iPhone | `/ios-deploy` |
| Build my Flutter app for Google Play | `/build-prod-aab` |
| Write social media posts | `/generate-social-content <topic>` |

### Fix my computer

| I want to... | Type |
|---|---|
| Find what fills my Mac's disk | `/disk-audit` |

Want the details? Read the [command and skill guide](docs/commands.md).

## Skills: just ask

You do not need a command for these. Say what you want:

| Say this | Skill |
|---|---|
| "Make a promo video for my app" | `app-promo-video` |
| "Prepare my app for the Play Store" | `app-launch-kit` |
| "What is taking up space on my Mac?" | `disk-audit` |
| "Explain how DNS works" | `explain` |

Some skills need extra tools such as Chrome or ffmpeg. See [what each skill needs](docs/commands.md#skills).

## Is it safe?

- The `/commit-*`, `/push-*`, and `/create-pr` commands show you the commit message and wait for your OK.
- `/disk-audit` deletes nothing unless you approve it.
- **`/ship` is different:** it merges without asking. New here? Use `/babysit`.

## Something not working?

| Problem | Fix |
|---|---|
| The command does not appear | Restart your AI tool |
| "Git user not configured" | Run `git config --global user.name "Your Name"` and `git config --global user.email "you@example.com"` |
| "GitHub CLI required" | Install the [GitHub CLI](https://cli.github.com), then run `gh auth login` |
| You want the newest version | Run `rm -rf /tmp/commandkenobi`, then install again without the `n` in `cp -n` and `cp -Rn`. This replaces your copies. |

## Contribute

Ideas and fixes are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
