---
name: explain
description: Explain any topic in simple words in a chosen language, with an interactive step-by-step HTML animation and a real-world analogy a beginner can follow. Use when the user says "explain <topic>", "/explain", "how does X work", "teach me X", or asks for a beginner-friendly explanation, a visual, or an animation of a concept.
---

# Explain

Turn `<topic>` into three things a beginner can use right away: a plain-words explanation, a real-world analogy, and an interactive animation that walks through how it works step by step.

## Input

`$ARGUMENTS` = `<topic> [in <language>]`. Examples: `TCP handshake`, `garbage collection in Bahasa Indonesia`, `transformers in Hindi`.

- Language defaults to English. If a language is given, write ALL prose, captions and button labels in that language.
- If the topic is missing, ask for it in one line and stop.

## Output, in this order

1. **Simple explanation** (max 150 words). Short sentences. No jargon. If a term is unavoidable, define it in one line the first time.
2. **Real-world analogy**. One everyday object or situation. Then a 3–5 row table: `part of <topic>` → `part of the analogy`. The analogy must hold for every row; if it breaks, pick another.
3. **Interactive animation**. One self-contained HTML file. Save it as `./explain-<slug>.html` in the current directory (or the scratchpad if one is given). Open it with `open <file>` on macOS when a shell is available, otherwise print the path.
4. **Quick check**. 3 questions a beginner should now be able to answer. Put the answers in the HTML under a collapsed `<details>`; in chat, list questions only.

Chat reply = sections 1, 2, 4 and the file path. Do not paste the HTML into chat.

## Animation requirements

Start from `templates/animation.html` in this skill. Keep it vanilla HTML + CSS + JS, zero external requests, works offline and at phone width.

- 4–8 steps. Each step: a caption (one sentence) and a visual change in the stage (move, highlight, appear, connect). Something must visibly change on every step.
- Controls: Prev, Next, Play/Pause (auto-advance ~2.5 s), step counter "3 / 6". Keyboard: ← → Space.
- Draw the mechanism, not a slideshow of text. Boxes, arrows, tokens that travel, counters that tick. Prefer inline SVG or positioned divs.
- Respect `prefers-reduced-motion` (jump instead of tween) and `prefers-color-scheme`.
- The last step shows the whole picture at once, labelled.

## Rules

- Result first, context never. Do not open with "Let's dive in" or a rhetorical question.
- One idea per sentence. A 12-year-old should be able to follow the explanation.
- Use the same word for the same thing every time. Never introduce a second term for one concept.
- If the user asks for depth later, add it then. The first pass stays beginner-level.
