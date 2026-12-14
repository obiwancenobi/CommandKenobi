---
description: Interview me to expand an existing spec file
argument-hint: "<path to spec file>"
allowed-tools: Read, Write
---

Read an existing spec file and interview the user until the spec is implementation-ready.

Current spec:
@$ARGUMENTS

## Pre-flight Checks

1. If no path was given, ask in chat for the path of the spec file.
2. Confirm that the file exists and is a text file.

## Workflow

### 1. Interview
- Ask questions directly in chat. Present options as numbered lists when applicable.
- Ask non-obvious questions about literally anything: technical implementation, UI & UX, edge cases, tradeoffs, and acceptance criteria.
- Do not ask what the spec already answers.
- Be very in-depth and continue the interview until the spec is complete.

### 2. Confirm
Summarize the final spec outline, then confirm. Ask in chat:
```
Here is the spec outline. Is it complete?

1. Yes, write the spec — Overwrite the spec file with the final version
2. No, more questions — Continue the interview
3. Cancel — Leave the spec file unchanged

Reply with the number.
```

### 3. Write
- Overwrite `$ARGUMENTS` with the final spec. Keep it well-structured with headings.
- Keep every decision from the original spec unless the user changed it in the interview.

## Error Handling

- **File not found**: "Spec file not found: <path>. Use /plan-interview to create a spec from a prompt." Stop.
- **File is empty**: Say so, and ask the user for a short description before the interview starts.
