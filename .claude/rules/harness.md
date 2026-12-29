---
paths:
  - ".claude/**"
---

# Harness files (`.claude/**`)

> Loads when you read or edit anything under `.claude/`. The file-by-file table is only here: `.claude/CLAUDE.md` does not repeat it.

Installed by `/customize`, and some files are refreshed by the template sync from `monte3l/.github`. None of it runs in CI; it only shapes Claude Code sessions in this checkout.

| File | Purpose |
| --- | --- |
| `.claude/settings.json` | Deny rules for reading `.env*`, `secrets/`, `credentials.json` and `secrets.yaml`, and for editing `package-lock.json` and `.git/`; hook registrations; the status line; project-scope `enabledPlugins` from `claude-plugins-official` only (`m3l-*` plugins install at local scope) |
| `.claude/hooks/require-signoff.sh` | Runs first on Bash. Blocks a `git commit` without a DCO sign-off (`-s`, `--signoff`). Verbatim from the `monte3l/.github` blueprint; reads the command with `jq`, or `perl` without it, and fails closed |
| `.claude/hooks/guard-git-push-signed.mjs` | Blocks `git push` when an outgoing commit is unsigned (imports `bin/lib/signed-range.mjs`) |
| `.claude/hooks/guard-double-background.mjs` | Blocks a backgrounded command that also sets `run_in_background` |
| `.claude/hooks/guard-secret-writes.mjs` | Blocks writing `.env*` files and literal tokens or keys. On Bash it is a best-effort text check; its limits are in the hook's header comment |
| `.claude/hooks/guard-shell-portability.mjs` | Blocks a Bash command certain to fail in zsh or on macOS (bash-only syntax, GNU-only flags). Verbatim from the groundwork `harness-extras` pack |
| `.claude/hooks/guard-readonly-agent-bash.mjs` | Best effort, asks by default. Limits the agents in its `READONLY_AGENTS` (`code-reviewer`, `silent-failure-hunter`, `Explore`) to a short list of read-only commands; the list is in the hook's header comment. Other agents and the main session pass untouched |
| `.claude/hooks/guard-shared-checkout.mjs` | Keeps implementation out of a main checkout: blocks Write, Edit and NotebookEdit on a file in a main worktree, and `git commit` or a new branch there. Work in a linked worktree off `origin/main` |
| `.claude/hooks/statusline.mjs`, `.claude/hooks/statusline-layout.mjs` | Status line renderers. `env.GROUNDWORK_STATUSLINE_THEME` in `.claude/settings.json` selects the m3l-design palette |
| `.claude/skills/subagent-rows/` | Project-local mod (`subagent-rows@skills-dir`) that draws the agent panel's rows, replacing `subagentStatusLine`, which Claude Code 2.1.323 removed. Needs Claude Code 2.1.326+ and a trusted folder |
| `.claude/agents/Explore.md`, `.claude/agents/code-reviewer.md`, `.claude/agents/silent-failure-hunter.md` | Read-only search and review spokes |
| `.claude/skills/customize/SKILL.md` | The one-time tailoring pass that installed this harness |
| `.claude/skills/starting-work/SKILL.md`, `.claude/skills/writing-commits/SKILL.md`, `.claude/skills/creating-prs/SKILL.md`, `.claude/skills/finishing-work/SKILL.md`, `.claude/skills/triaging-ci/SKILL.md` | The branch, commit, PR, close-out and CI-triage workflow, targeted at this repo's `verify` lanes |
| `.claude/skills/reviewing-dependabot-prs/SKILL.md`, `.claude/skills/triaging-scan-alerts/SKILL.md`, `.claude/skills/watching-pr-checks/SKILL.md` | `gh`-driven PR skills |
| `.claude/skills/working-tracker-items/SKILL.md` | Takes one item of the private Jira tracker from reading to a close-out, through the skills above |
| `.claude/skills/harness-guidance/SKILL.md` | Checks this `.claude/` surface against current Anthropic guidance; its state is `docs/research/harness-refresh.md` |

There is no TypeScript here, so the baseline's `typescript-guidance` skill, its writer agents and its `src/`-path hooks were not installed.
