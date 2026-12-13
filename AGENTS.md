# Coding and patching style

- Preserve the project’s modular structure on every change. Put code in the module responsible for it; don’t duplicate logic across files.
- Reuse existing helpers, components, and patterns before adding new ones.
- Hard-code only essential constants or variant-specific values. Keep shared behavior configurable or reusable.
- Write clear, straightforward code with descriptive names and small functions. Add comments only when they clarify non-obvious behavior.
- Make the smallest complete patch. Avoid unrelated changes and broad rewrites.
- Read the relevant code before editing, then report which files changed and what you verified.
