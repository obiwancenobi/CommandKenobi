---
description: Interview me to expand an existing spec file
agent: build
---

Read an existing spec file and interview the user until the spec is implementation-ready.

Current spec:
@$ARGUMENTS

## Pre-flight Checks

1. If no path was given, use the question tool to ask for the path of the spec file.
2. Confirm that the file exists and is a text file.

## Workflow

### 1. Interview
- Use the question tool for asking questions.
- Ask non-obvious questions about literally anything: technical implementation, UI & UX, edge cases, tradeoffs, and acceptance criteria.
- Do not ask what the spec already answers.
- Be very in-depth and continue the interview until the spec is complete.

### 2. Confirm
Summarize the final spec outline, then confirm. Use question tool to ask user:
- question: "Here is the spec outline. Is it complete?"
- header: "Spec Outline"
- options:
  - label: "Yes, write the spec"
    description: "Overwrite the spec file with the final version"
  - label: "No, more questions"
    description: "Continue the interview"
  - label: "Cancel"
    description: "Leave the spec file unchanged"

### 3. Write
- Overwrite `$ARGUMENTS` with the final spec. Keep it well-structured with headings.
- Keep every decision from the original spec unless the user changed it in the interview.

## Error Handling

- **File not found**: "Spec file not found: <path>. Use /plan-interview to create a spec from a prompt." Stop.
- **File is empty**: Say so, and ask the user for a short description before the interview starts.
