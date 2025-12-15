# Contributing to World Info Debugger

Thanks for helping improve this SillyTavern extension! Please keep changes small and focused so reviews stay quick.

## Ways to Contribute
- File bugs and feature requests using the issue templates.
- Improve docs and onboarding steps.
- Submit focused pull requests that solve one problem at a time.

## Development Setup
- This project is plain JavaScript (ES modules) loaded by SillyTavern.
- Keep changes minimal and self-contained; avoid adding heavy dependencies.
- Follow existing code style (modules, early returns, small helpers).

## Pull Requests
- Describe the problem and the behavior change.
- Include screenshots/GIFs for UI changes when possible.
- Keep PRs scoped; large refactors should be split into smaller pieces.
- Ensure new behavior degrades gracefully when SillyTavern APIs are unavailable.

## Testing
- Manually verify in SillyTavern: load a lorebook, open the debugger, run tests, and try both API and DOM fallback paths.
- Confirm the panel opens/closes, highlights render, and activated entries sync with the World Info list.

## Communication
- Be respectful and collaborative.
- If a change might be breaking, open an issue first to discuss approach.
