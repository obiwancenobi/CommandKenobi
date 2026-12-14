# Contributing

Thank you for your help. This page explains how the repository is built and how to change it.

To add or edit a command, follow the "Adding New Commands" steps in [AGENTS.md](AGENTS.md). Every command must exist in all three formats with identical workflow logic. Run the [validation](#validation) commands before you commit.

## Multi-Tool Compatibility

All commands are available in three formats. Core workflow logic is shared — only user interaction patterns differ per tool.

| Platform | Directory | Frontmatter | User Prompts | Bash | Subagents |
|----------|-----------|-------------|-------------|------|-----------|
| **OpenCode** | `.opencode/commands/` | `description` + `agent` | `question` tool | `Run: cmd` | `Task` tool |
| **Claude Code** | `.claude/commands/` | `description` + `allowed-tools` | Inline chat prompts | `Bash(cmd)` | `Agent` tool |
| **Kilo Code** | `.kilocode/workflows/` | None (plain markdown) | `ask_user` | `execute_command` | `new_task()` |

### Command File Structure

#### OpenCode Format (`.opencode/commands/`)

```yaml
---
description: Brief description of the command
agent: build
---

## Pre-flight Checks
[Validation steps]

## Workflow
[Step-by-step instructions]

## Error Handling
[Common errors and responses]
```

#### Claude Code Format (`.claude/commands/`)

```yaml
---
description: Brief description of the command
allowed-tools: Bash(git:*), Read, Grep, Glob
---

## Pre-flight Checks
[Validation steps with Bash(cmd) syntax]

## Workflow
[Step-by-step with inline chat prompts for user input]

## Error Handling
[Common errors and responses]
```

`allowed-tools` is a comma-separated list (e.g., `Bash(git:*), Read, Agent`) and scopes the command's permissions.

#### Kilo Code Format (`.kilocode/workflows/`)

```markdown
# Command Title

Brief description of the command.

## Pre-flight Checks
[Validation steps using execute_command]

## Workflow
[Step-by-step with ask_user for user input]

## Error Handling
[Common errors and responses]
```

### Same Command, Three Formats

Here is how a user approval step looks in each tool:

**OpenCode** — uses structured `question` tool:
```yaml
Use question tool to ask user:
- question: "Commit message ready. What would you like to do?"
- header: "Commit Action"
- options:
  - label: "Accept"
    description: "Stage all and commit with this message"
  - label: "Cancel"
    description: "Abort the commit"
```

**Claude Code** — uses inline chat prompts:
```
Ask in chat:
1. Accept — Stage all and commit with this message
2. Suggest Again — Generate an alternative commit message
3. Cancel — Abort the commit

Reply with the number.
```

**Kilo Code** — uses `ask_user`:
```
Use ask_user:
> Commit message ready. What would you like to do?
>
> 1. Accept — Stage all and commit with this message
> 2. Suggest Again — Generate an alternative commit message
> 3. Cancel — Abort the commit
```

## Conventional Commits

All git commands in this repository use conventional commit messages.

### Commit Message Format

```
<type>(<scope>): <subject>
```

### Commit Types

| Type | Description |
|------|-------------|
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation only changes |
| `style` | Changes that do not affect the meaning of the code (white-space, formatting, etc) |
| `refactor` | A code change that neither fixes a bug nor adds a feature |
| `test` | Adding missing tests or correcting existing tests |
| `chore` | Changes to the build process or auxiliary tools |
| `perf` | A code change that improves performance |

### Examples

```
feat(auth): add user authentication module
fix(database): resolve connection timeout issue
docs(readme): update installation instructions
refactor(utils): simplify date formatting logic
```

### Subject Line Rules

- Maximum 72 characters
- Use imperative mood (e.g., "add" not "added")
- No period at the end
- Focus on what the change does

### Protected Branches

`main`, `master`, `develop`, and `release/*` trigger a warning with three options: Commit Anyway, Create Branch (`feat/<short-description>`, lowercase, hyphens, 3-5 words), or Cancel.

## Repository Layout

```
CommandKenobi/
├── .opencode/commands/        # OpenCode format (YAML frontmatter + question tool)
├── .claude/
│   ├── commands/              # Claude Code format (allowed-tools + inline prompts)
│   └── skills/                # app-launch-kit, app-promo-video, disk-audit, explain
├── .kilocode/workflows/       # Kilo Code format (plain markdown + ask_user)
├── templates/harness-map.html # Shared rendering template for /harness-map
├── docs/
│   ├── commands.md            # Detailed guide for each command and skill
│   ├── *-workflow.md          # Mermaid workflow diagrams
│   ├── onboarding.html        # Sample output of /generate-onboarding for this repo
│   └── superpowers/           # Plans and design specs
├── AGENTS.md                  # Guidelines for agents editing this repo
├── CLAUDE.md                  # Claude Code project instructions
├── CONTRIBUTING.md            # This file
├── LICENSE                    # MIT
└── README.md
```

Each of the three command directories holds the same 17 files, named `<action>-<target>.md`.

## Design Decisions

1. **Markdown with Frontmatter**: Chosen for readability and ease of parsing
2. **User Approval Workflows**: All destructive operations require explicit user confirmation
3. **Parallel Execution**: Independent git commands and subagents run in parallel
4. **Error Handling First**: Pre-flight checks run before any action to fail fast
5. **Multi-Tool Format**: Same core logic in three formats — only interaction patterns differ

The commands are Markdown only. Some skills also contain scripts with their own requirements.

## Validation

```bash
# Check OpenCode frontmatter (requires description + agent)
for f in .opencode/commands/*.md; do
  grep -q "^description:" "$f" && grep -q "^agent:" "$f" && echo "OK: $f"
done

# Check Claude Code frontmatter (requires description + allowed-tools)
for f in .claude/commands/*.md; do
  grep -q "^description:" "$f" && grep -q "^allowed-tools:" "$f" && echo "OK: $f"
done

# Check Kilo Code workflows (requires title heading)
for f in .kilocode/workflows/*.md; do
  grep -q "^# " "$f" && echo "OK: $f"
done

# Validate YAML frontmatter syntax
yq eval '.' .opencode/commands/*.md .claude/commands/*.md 2>/dev/null || echo "yq not available"
```
