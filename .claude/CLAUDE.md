# CLAUDE.md

`m3l-plugins` is the `monte3l` Claude Code plugin marketplace: a catalog, with no plugin code.

This file sits in `.claude/`, not the repo root: a root `CLAUDE.md` makes `claude plugin validate --strict .` warn.

## Layout

The product is `.claude-plugin/marketplace.json`. `bin/*.mjs` entry scripts only parse arguments and print; the logic is in `bin/lib/` (`catalog.mjs`, `dispatch.mjs`, `signed-range.mjs`, and `parity.mjs` and `markdown-checks.mjs` for the docs check). The exceptions are `bin/doc-parity.mjs`, which keeps its own logic because `bin/check.mjs` imports it as a parity module, and `bin/check.mjs` itself. `check-catalog`, `bump-pins` and `smoke-install.sh` read the network and fail closed; the unit tests do not. Full picture: `docs/architecture.md`.

## Commands

| Command | Purpose |
| --- | --- |
| `claude plugin validate --strict .` | Catalog schema. Does not fetch remote sources |
| `shellcheck bin/*.sh` | Shell lint, run in the `checks` lane |
| `node bin/check-catalog.mjs` | Every pin is a release tag of a `monte3l` repo, its `sha` is what the tag resolves to, `description` equals `plugin.json`'s, and the README table has a row |
| `node bin/bump-pins.mjs --check` | `OK` or `STALE` per plugin. `--apply` rewrites `ref` and `sha` and copies the new `plugin.json` description. `--only owner/repo` limits it to one repository |
| `PAYLOAD_REPOSITORY=monte3l/<repo> node bin/bump-for-release.mjs` | What the `Pins` workflow runs on a `release-published` dispatch: checks the repository is listed, bumps only its pins and adds the CHANGELOG line. Edits files only; the workflow opens the pull request |
| `node --test "tests/*.test.mjs"` | Unit tests for `bin/`. Offline. The coverage gate and test rules are in `.claude/rules/tests.md` |
| `node --test "tests/property/*.property.test.js"` | fast-check property tests of the parsers. Needs `npm ci --ignore-scripts --prefix tests/property` |
| `tools/dev/node_modules/.bin/eslint -c tools/dev/eslint.config.mjs .` | ESLint over `bin/`, `tests/` and the hooks. Needs `npm ci --ignore-scripts --prefix tools/dev` |
| `node bin/doc-parity.mjs` | The README plugin table and `docs/architecture.md` against the catalog, `bin/` and the workflows. Offline. `bin/check.mjs` runs it too |
| `bin/smoke-install.sh` | Installs every plugin into a throwaway `HOME` |
| `node bin/check.mjs` | The docs check: runs `bin/doc-parity.mjs`, checks the Markdown's relative links, anchors, emphasis, fences and alerts, and checks the design copy against `design/SHA256SUMS`. No docs site is built or published |

## Rules

- `design/source/` is vendored from m3l-design. Never hand-edit it.
- Work through a pull request from a `feat/`, `fix/`, `ci/`, `chore/` or `docs/` branch. Commits are signed and signed off (`git commit -s`).
- The `m3l-*` plugins from the `monte3l` marketplace stay out of `.claude/settings.json`: each contributor who wants one runs `claude plugin install <name>@monte3l --scope local`, which enables it in the uncommitted `.claude/settings.local.json` for that clone only.

Path-scoped rules load when you read or edit a matching file:

| Rule | Loads for | Covers |
| --- | --- | --- |
| `.claude/rules/catalog.md` | `.claude-plugin/**`, `bin/**`, `README.md` | `version`, pins, sources, plugin names, how pins change, `bin/` imports |
| `.claude/rules/tests.md` | `tests/**` | Offline unit tests, the 80% coverage gate, property-test counterexamples, how this repo meets the sandbox rules |
| `.claude/rules/harness.md` | `.claude/**` | The file-by-file table of hooks, agents and skills |

`.claude/rules/sandbox-tests.md` has no `paths`, so it loads in every session. It is synced from `monte3l/.github`: change it there, never here.
