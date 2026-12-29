# Harness refresh tracker

<!-- harness-refresh: last-verified=2026-12-29 claude-code-version=2.1.358 -->

Living record of `harness-guidance` (refresh mode) sweeps — the per-facet,
per-source state a run diffs against, so each sweep reports what
**changed** since the last one instead of rediscovering the whole `.claude/`
surface from scratch. Updated **in place** on every run, never as a new
dated file.

First sweep run 2026-10-22 by `/customize` (Round 2). Coverage note: the
Claude Code CHANGELOG fetch returns only the first ~100k of ~1.07M characters,
so the oldest version read per facet was 2.1.295 (hooks, settings), 2.1.286
(models), 2.1.281 (agent design) and 2.1.295 (skills). Entries older than that
were **not** read; do not treat anything before 2.1.281 as covered.

Second sweep run 2026-11-04. The changelog delta 2.1.309 to 2.1.318 was read in
full (2.1.313 and 2.1.315 were never released), so coverage is continuous from
2.1.309 to 2.1.318.

Third sweep run 2026-12-29 (tracker: M3L-409), with the monthly audit of the
instruction files. The changelog delta 2.1.319 to 2.1.358 was searched by topic,
not read line by line, so an entry on a topic outside the five facets can be
missing here. The docs pages read were sub-agents, skills, hooks,
settings-reference, permissions, statusline, tools-reference, memory,
model-config, the models overview, model deprecations and the plugin marketplace
pages. The catalog format matches the marketplace pages, with no change needed.

## Outstanding drift

No installed file is invalid. The items owned by another repository are in the
pending table below.

Applied 2026-12-29 (tracker: M3L-409, owner approved):

- `.claude/settings.json`: removed `"if": "Bash(git *)"` from the Bash entry of
  `guard-shared-checkout`. The filter is best effort and matches the command as
  written, so a form such as `/usr/bin/git commit` never reached the script. This
  is the fix `guard-git-push-signed` got on 2026-11-04.
- `Explore.md`: dropped `Bash` from `tools`. On macOS, Linux and WSL, Claude Code
  leaves out Grep and Glob when `tools` also lists Bash, so the agent had no
  search tool but the shell. Also removed the claim that it runs on the narrowest
  context window, which is no longer true.
- `code-reviewer.md` and `silent-failure-hunter.md`: they start from
  `git diff origin/main...HEAD`, because a plain `git diff` is empty once the work
  is committed. The read-only guard asks for approval on that command.
- `code-reviewer.md`: replaced the TypeScript package rules (`any`, `exports`,
  TSDoc) with this repository's rules, and stopped stating a count of the
  checklist's parts.
- `creating-prs`: it no longer arms auto-merge without the user's yes, and its
  gate lists every `verify` lane. `triaging-ci` lists every lane too.
- `writing-commits` and `starting-work`: removed claims about a `commit-msg` hook,
  commitlint and an optional pull request, none of which exist here. The
  `Co-Authored-By` examples no longer name a model.
- `.claude/rules/harness.md`, `.claude/CLAUDE.md`, `README.md` and
  `CONTRIBUTING.md`: the removal of `subagentStatusLine`, `npm ci` in the sandbox,
  the install scope since 2.1.339, and the squash merge.

Model pins reviewed 2026-12-29 and kept by the owner's decision:
`claude-opus-5-5` on both reviewers and `claude-haiku-5-5` on `Explore`.

Applied 2026-10-22 (owner approved):
`onFailure: "block"` on both Bash guards, exit 2 on an unparseable payload in
`guard-secret-writes.mjs`, `omitClaudeMd: true` on `Explore.md`.

Applied 2026-11-04:

- Removed `"if": "Bash(git push *)"` from `guard-git-push-signed`. The `if` filter
  is best-effort and matches the command as written, so `git -C . push` and
  `/usr/bin/git push` never reached the script, which already parses both. This
  corrected a regression from the 2026-10-22 round.
- `code-reviewer.md`: the ~2,000-token cap is now described as this project's own
  cap, not "the sub-agent output band Anthropic documents" (the sub-agents page
  states no output-size band).
- `Explore.md`: the `omitClaudeMd` wording now claims only what the field drops
  (project and user `CLAUDE.md`), not parent git status or a model-tier link.
- `Explore.md`: added `effort: medium`. Since 2.1.317 a subagent on a different
  model from the session uses its own model's saved effort, not the session's.

Applied 2026-11-27 (guard Bash in read-only reviewer agents, ported from monte3l/.github#193 at 3b70510): `guard-readonly-agent-bash.mjs` (PreToolUse, Bash, keyed on `agent_type`) for `code-reviewer`, `silent-failure-hunter` and `Explore`, and a Bash mode in `guard-secret-writes.mjs`. **Both are best effort**: a shell cannot be policed completely from its text, so they decide by text and fail toward asking or blocking. The read-only guard passes silently only one simple command from a short list (no pipe, redirect, expansion, glob, wrapper or bundled option), with every path operand resolved by realpath and required strictly inside the git toplevel, and answers `ask` for everything else, `gh api` and `jq` included. The secret guard blocks a dotenv name (any case) in a write, a command it cannot read completely that could write, a target built by an expansion, and a token literal in a write; it does not follow substitutions, scripts or wrappers. Neither is a sandbox, which stays deferred. Both are registered in `settings.json`, because frontmatter `hooks` are ignored for plugin subagents (pages: `code.claude.com/docs/en/hooks`, `code.claude.com/docs/en/sub-agents`). This closes the two deferred items on Bash secrets and read-only reviewers. `tests/harness-guard-bash.test.mjs` holds the allowed, asked and blocked tables.

Applied 2026-11-27 (two hook fixes, copied from monte3l/.github#197 at aa69a14): the read-only guard now asks for any `node` command, `node --test` included, because it runs whatever file is in the working tree. The secret-write guard now fails closed for Bash: a dotenv name or a secret literal blocks unless every simple command is on a short read-only list, and more known writers count beside a dotenv name. `tests/harness-guard-bash.test.mjs` holds the new cases.

Applied 2026-11-23 (PR #75, 15caba9):

- The write matcher in `.claude/settings.json` is now `Write|Edit|NotebookEdit`.
  `guard-secret-writes.mjs` already reads `notebook_path` (and `new_source`), so
  a notebook edit now reaches the secret guard and the worktree guard. This
  closes the item that was deferred on 2026-11-04.

Still pending (deferred by the owner, or owned by another repository):

| Item | Facet | Affects | Kind |
| --- | --- | --- | --- |
| Side-effecting skills are model-invocable; `disable-model-invocation: true` would stop auto-triggering | skills | creating-prs, writing-commits, finishing-work, reviewing-dependabot-prs | Owner trade-off, left as shipped |
| `permissions.ask` for `Bash(git push *)` (now the docs' example, same text-matching limit as `if`), and `permissions.blockWritesOutsideWorkingDirectories` (2.1.314) are available. The sandbox is already on in sessions here through managed settings, not through this file | settings | `.claude/settings.json` | Design decision, not raised |
| The hooks use the shell form with quoted path placeholders. The docs prefer the exec form (`args`) | hooks | `.claude/settings.json` | Optional, left as is on 2026-12-29 |
| The "tokens left" figure of the status line is too high: since 2.1.336 `used_percentage` and `remaining_percentage` are relative to the auto-compact window, and the script multiplies by the full context window | settings | `.claude/hooks/statusline.mjs` | Owned by m3l-groundwork (tracker: M3L-414) |
| The `Explore` template still lists Bash, `harness-guidance` states fixed counts of agents and hooks, and `subagent-rows` calls `subagentStatusLine` deprecated instead of removed | agents, skills | `.claude/skills/harness-guidance/`, `.claude/skills/subagent-rows/` | Owned by m3l-groundwork (tracker: M3L-410) |

Caveat to know: with no managed settings and no Team or Enterprise `/login` (an
API key or `CLAUDE_CODE_OAUTH_TOKEN` counts as none), an installed mod that
handles `tool.check` can approve a call that a deny rule or a `PreToolUse` hook
blocked. The guards and deny rules here are not absolute on a personal login
once a mod is installed.

## Facet state

| Facet                        | Last verified | Notes |
| ---------------------------- | ------------- | ----- |
| `models-tiering`             | 2026-12-29    | `claude-haiku-5-5` (retirement not before 2027-10-07, 1M context) and `claude-opus-5-5` (not before 2027-09-22) active; `effort: medium` valid. Newer Opus and Sonnet releases arrived with 2.1.354 (not before 2027-12-21, default effort medium). The newer Opus costs the same as the pinned one, needs Claude Code 2.1.354 or later and 30-day data retention unless the organization is eligible for zero retention, and is off by default on Enterprise. `claude-sonnet-4-5-20250929` retired 2026-11-30 (unused here). `claude-haiku-4-5-20251001` is still Active. `CLAUDE_CODE_SUBAGENT_EFFORT` is now documented on the sub-agents page. Models overview moved to `platform.claude.com/docs/en/models/overview`; the old URL still loads |
| `cc-features-settings`       | 2026-12-29    | `onFailure`, `statusLine`, `enabledPlugins`, deny syntax all current. `subagentStatusLine` was removed in 2.1.323; the `subagent-rows` mod replaces it here, and its file layout still matches the docs (its row properties were not checked). Since 2.1.336 the status line's `used_percentage` is relative to the auto-compact window (about 400K by default on 1M models). Since 2.1.349 a project's `enabledPlugins` does not load a plugin that is not installed. `Write(...)` path rules are never consulted; use `Edit(...)`. `$schema` may lag newer keys. `/docs/en/settings` is now "Settings files and precedence"; per-key reference moved to `/docs/en/settings-reference` (~448k characters, about 67% read; `enabledPlugins` and sandbox subkey detail unread) |
| `agent-subagent-design`      | 2026-12-29    | All frontmatter fields valid, `omitClaudeMd` included. On macOS, Linux and WSL, Grep and Glob are absent when `tools` also lists Bash (tools-reference), which still applies to both reviewers: they search through Bash; override of built-in `Explore` supported by `name`. Sub-agents page read in full. `disallowedTools: Agent` is redundant (every `tools` allowlist omits `Agent`) and would matter only if `tools` were dropped; subagents can spawn subagents three layers deep by default. Plugin subagents ignore `hooks`, `permissionMode` and `mcpServers` |
| `skills-context-engineering` | 2026-12-29    | Frontmatter valid, with a 64 KB cap since 2.1.340; description plus `when_to_use` truncated at 1,536 characters in the listing (`skillListingMaxDescChars`), 1,024 in the platform spec; bodies under 500 lines (largest now `customize`, 329). After compaction only the first 5,000 tokens of each invoked skill are kept, 25,000 for all of them together, so critical gates belong near the top. `.claude/CLAUDE.md` is a valid location (104 lines) |
| `hooks-lifecycle`            | 2026-12-29    | The PowerShell tool is opt-in outside Windows, which this repository does not support, so the matchers stay as they are. `PreToolUse`, matchers, stdin fields, exit 2 plus stderr current. `PreToolUse` **does** fire inside subagents (input carries `agent_id` and `agent_type`). Hooks page (286k) read in full. The `if` filter is best-effort; since 2.1.314 `Bash`-matched hooks also run on Monitor commands. Exec form (`args`) is preferred for path placeholders; the shell form here already double-quotes them. Top-level `decision` remains deprecated for `PreToolUse` (not used here) |
