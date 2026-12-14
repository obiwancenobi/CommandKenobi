---
description: Explain a topic in simple words with an analogy and an animation
argument-hint: "<topic> [in <language>]"
allowed-tools: Bash, Read, Write, Skill
---

Explain a topic in simple words, in the requested language. Produce a short explanation, a real-world analogy with a part-to-part table, an interactive step-by-step HTML animation, and 3 quick-check questions.

Input: $ARGUMENTS = `<topic> [in <language>]`. The language defaults to English.

## Pre-flight Checks

1. If the topic is missing, ask in chat for it in one line and stop.
2. Read the `explain` skill. Use the first path that exists:
   1. `.claude/skills/explain/SKILL.md` or `.kilocode/skills/explain/SKILL.md` in the project
   2. `~/.claude/skills/explain/SKILL.md`, `~/.agents/skills/explain/SKILL.md`, or `~/.kilocode/skills/explain/SKILL.md`

## Workflow

1. Follow the skill exactly.
2. Build the animation from `templates/animation.html` in the skill folder. Save it as `./explain-<slug>.html`.
3. Open the file in the browser when a shell is available. Otherwise print its path.

## Error Handling

- **Skill not found**: "The `explain` skill is not installed. Copy `.claude/skills/explain/` from CommandKenobi to your skills directory." Stop.
- **Cannot write to the current directory**: Save the file in a temporary directory and print the full path.
