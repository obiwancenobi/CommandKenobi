# Plan Interview File

Read an existing spec file and interview the user until the spec is implementation-ready.

The path of the spec file is the workflow argument. Read it with `read_file`.

## Pre-flight Checks

1. If no path was given, use `ask_user` to ask for the path of the spec file.
2. Confirm that the file exists and is a text file.

## Workflow

### 1. Interview
- Use `ask_user` for asking questions with numbered options when applicable.
- Ask non-obvious questions about literally anything: technical implementation, UI & UX, edge cases, tradeoffs, and acceptance criteria.
- Do not ask what the spec already answers.
- Be very in-depth and continue the interview until the spec is complete.

### 2. Confirm
Summarize the final spec outline, then confirm. Use `ask_user`:
> Here is the spec outline. Is it complete?
>
> 1. Yes, write the spec — Overwrite the spec file with the final version
> 2. No, more questions — Continue the interview
> 3. Cancel — Leave the spec file unchanged

### 3. Write
- Overwrite the same spec file with the final spec. Keep it well-structured with headings.
- Keep every decision from the original spec unless the user changed it in the interview.

## Error Handling

- **File not found**: "Spec file not found: <path>. Use /plan-interview to create a spec from a prompt." Stop.
- **File is empty**: Say so, and ask the user for a short description before the interview starts.
