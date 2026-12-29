# CLAUDE.md

<!-- The sections follow blueprint/claude-md-reference.md in monte3l/.github, which says when each
one earns its lines. Claude Code strips these comments, so they cost no context. -->

`m3l-plugins` is the `monte3l` Claude Code plugin marketplace: a catalog, with no plugin code. The
product is `.claude-plugin/marketplace.json`, and a change to it reaches users as soon as it lands on
`main`.

`docs/architecture.md` has the full picture: the scripts, the workflows and the trust boundaries.
Decision records are in the owners' private Confluence space, not in this repository.

## Environment setup

Node is the major in `.node-version`. The scripts in `bin/` and the unit tests need no install. Only
the linter and the property tests do, each from its own lockfile:

```bash
npm ci --ignore-scripts --prefix tools/dev        # ESLint
npm ci --ignore-scripts --prefix tests/property   # fast-check
```

`jq`, `shellcheck` and the `claude` CLI must be on `PATH` for the checks that use them.

A project-scope `enabledPlugins` entry in `.claude/settings.json` does not load a plugin until each
clone installs it, with `claude plugin install <id> --scope project`. The `m3l-*` plugins from the
`monte3l` marketplace stay out of that file: each contributor who wants one runs
`claude plugin install <name>@monte3l --scope local`, which enables it in the uncommitted
`.claude/settings.local.json` for that clone only.

## Commands

There is no single check command. The commands marked **check** are the lanes of
`.github/workflows/verify.yml`, and all of them must pass.

| Command | What it does | When |
| --- | --- | --- |
| `node --test --experimental-test-coverage --test-coverage-include='bin/**' --test-coverage-lines=80 --test-coverage-branches=80 --test-coverage-functions=80 "tests/*.test.mjs"` | **Check.** Unit tests, offline. Fails below 80% of lines, branches or functions in `bin/` | Before a commit |
| `node bin/check.mjs` | **Check.** Runs `bin/doc-parity.mjs` (the README plugin table and `docs/architecture.md` against the catalog, `bin/` and the workflows), checks the Markdown's relative links, anchors, emphasis, fences and alerts, and checks the design copy against `design/SHA256SUMS`. Offline. No docs site is built or published | Before a commit |
| `tools/dev/node_modules/.bin/eslint -c tools/dev/eslint.config.mjs .` | **Check.** ESLint over `bin/`, `tests/` and the hooks | Before a commit |
| `node --test "tests/property/*.property.test.js"` | **Check.** fast-check property tests of the parsers, offline | Before a commit |
| `shellcheck bin/*.sh` | **Check.** Shell lint | Before a commit |
| `jq empty $(git ls-files '*.json')` | **Check.** Every JSON file parses | Before a commit |
| `claude plugin validate --strict .` | **Check.** Catalog schema. Does not fetch remote sources | Before a commit |
| `node bin/check-catalog.mjs` | **Check.** Every pin is a release tag of a `monte3l` repo, its `sha` is what the tag resolves to, `description` equals `plugin.json`'s, and the README table has a row. Needs the network | Before a commit |
| `bin/smoke-install.sh` | **Check.** Installs every plugin into a throwaway `HOME`. Needs the network | After a change to the catalog or a source |
| `node --test tests/catalog.test.mjs` | One test file, without the coverage gate | While you work |
| `node bin/bump-pins.mjs --check` | `OK` or `STALE` per plugin. `--apply` rewrites `ref` and `sha` and copies the new `plugin.json` description. `--only owner/repo` limits it to one repository. Needs the network | To move a pin by hand |
| `PAYLOAD_REPOSITORY=monte3l/<repo> node bin/bump-for-release.mjs` | What the `Pins` workflow runs on a `release-published` dispatch: checks the repository is listed, bumps only its pins and adds the CHANGELOG line. Edits files only; the workflow opens the pull request. Needs the network | To reproduce a `Pins` run |

CI also runs the tests and the docs check on the two older Node LTS lines, and a `dco` lane that fails a
commit with no sign-off. The required `verify` job passes only when every lane does.

## Conventions

- The entry scripts in `bin/` only parse arguments and print. The logic is in `bin/lib/`. Two keep
  their own: `bin/doc-parity.mjs`, because `bin/check.mjs` imports it as a parity module, and
  `bin/check.mjs` itself.
- A network or parse failure throws, so `check-catalog`, `bump-pins` and `smoke-install.sh` fail
  closed. Do not swallow one or turn it into a pass.
- Pins change through the scripts, not by hand. `.claude/rules/catalog.md` has the catalog rules.
- `design/source/`, `design/tokens.css` and `design/SHA256SUMS` are vendored from m3l-design. Never
  hand-edit them: `node bin/check.mjs` fails on a changed copy. `design/README.md` says how to re-sync.
- Markdown follows m3l-design: bold, never italics, GitHub alerts matched to severity, plain
  sentences, tables for tabular data.

## Testing

- Tests use `node:test` and `node:assert/strict`. Unit tests use no network and no packages.
- New behaviour in `bin/` has a test, and a bug fix has a regression test. `.claude/rules/tests.md` has
  the rest.
- The sandbox rules in `.claude/rules/sandbox-tests.md` apply. The template sync keeps that file
  current, so change it in `monte3l/.github`, not here.

## Git workflow

- Commit with `git commit -s`, signed, as a Conventional Commit. The `main` ruleset rejects anything
  else.
- Every change goes through a pull request from a `feat/`, `fix/`, `ci/`, `chore/` or `docs/` branch.
- Work in a worktree off a freshly fetched `origin/main`. A hook blocks edits and commits in the main
  checkout.

## Definition of done

- Every command marked **check** that the change can affect passes, and so does `verify` on the pull
  request. A syntax-only check does not count. If a check cannot run, say which one and why.
- Docs that describe the change are updated with it. A change to the catalog has a line in
  `CHANGELOG.md`.

## Gotchas

<!-- Add a line here each time Claude gets something wrong twice: what it did, what is true.
Remove it when it is fixed. -->

- This file sits in `.claude/`, which is the org's default. `claude plugin validate --strict` fails a
  plugin that has a `CLAUDE.md` at its root.
- In the Claude Code sandbox, put `NODE_USE_ENV_PROXY=1` in front of `node bin/check-catalog.mjs` and
  `node bin/bump-pins.mjs --apply`. Both use Node's `fetch`, which ignores the proxy without it.
- In the sandbox `npm ci` fails with `EROFS`, because `~/.npm` is read-only there. Add
  `--cache "$TMPDIR/npm-cache"`.
- In the sandbox on macOS `bin/smoke-install.sh` fails at `mktemp` with `Operation not permitted`. Ask
  a person to run it, or read the `Plugin` lane in CI.
- `.claude/hooks/guard-secret-writes.mjs` also blocks a Bash command it cannot read completely, such as
  one with a heredoc or nested quotes. Use the Edit and Write tools instead.
