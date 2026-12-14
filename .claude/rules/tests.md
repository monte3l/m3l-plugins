---
paths:
  - "tests/**"
---

# Testing rules (`tests/**`)

> Loads when you read or edit a test. `CONTRIBUTING.md` ("Tests") is the contributor-facing version.

## This repo

- **Use `node:test` and `node:assert/strict`.** The unit tests need no network and no packages.
- **Offline.** `check-catalog`, `bump-pins` and `smoke-install.sh` read the network and fail closed; the unit tests must not reach out.
- **Add a test with every change to `bin/`.** New behavior gets unit tests, and a fix gets a regression test.
- **Coverage gate.** `verify` fails when `bin/` drops below 80% of lines, branches or functions:

  ```bash
  node --test --experimental-test-coverage --test-coverage-include='bin/**' \
    --test-coverage-lines=80 --test-coverage-branches=80 --test-coverage-functions=80 \
    "tests/*.test.mjs"
  ```

- **A property-test counterexample becomes a regression test.** When a fast-check test in `tests/property/` fails, fix the code, then add the shrunk case to `tests/` as a unit test. Those tests need `npm ci --ignore-scripts --prefix tests/property` first.
- **Run one file with `node --test tests/<file>.test.mjs`.** The full run is `node --test "tests/*.test.mjs"`.

## Tests under the sandbox

Claude Code runs commands in the organization's sandbox, so a test that works in a plain shell
can fail there. Three rules keep them working (tracker: M3L-168):

- A test fixture that makes a git commit passes `-c commit.gpgsign=false`. The sandbox cannot
  reach `~/.gnupg`, so a global `commit.gpgsign` fails the commit.
- A script or test makes temporary files with a template under `$TMPDIR`
  (`mktemp -d "${TMPDIR:-/tmp}/name.XXXXXX"`). On macOS a `mktemp` with no template writes under
  `/var/folders`, which the sandbox refuses.
- Node's built-in `fetch` ignores the proxy and fails with `ENOTFOUND`. Set
  `NODE_USE_ENV_PROXY=1` on the one command that needs the network, never globally, because a
  test's stub server on `127.0.0.1` would then go through the proxy.

How this repository meets them today:

| Rule | Here |
| --- | --- |
| No signing in a fixture commit | No test makes a commit. `tests/harness-guard-bash.test.mjs` runs `git init` in a temporary folder and never commits; `tests/harness-signoff.test.mjs` passes commit commands to a hook as text |
| Temporary files under `$TMPDIR` | Tests use `mkdtempSync(join(tmpdir(), "name-"))`, and `os.tmpdir()` reads `$TMPDIR`. No script that a test runs calls `mktemp`. `bin/smoke-install.sh` calls a bare `mktemp -d`, but no test runs it |
| `NODE_USE_ENV_PROXY=1` only where needed | The unit tests stay offline. `node bin/check-catalog.mjs` fetches each plugin's `plugin.json` with `fetch`, so in the sandbox run it as `NODE_USE_ENV_PROXY=1 node bin/check-catalog.mjs`. On Linux that `fetch` fails with `EAI_AGAIN` as well as `ENOTFOUND` |

## General

- **Assert the named behavior, not a proxy**: not `length > 0`, and not merely that the call "doesn't throw". If a positive and a negative claim are both met by nothing happening, assert the positive one explicitly.
- **A test that claims to guard something must be mutation-tested**: delete the guard clause, invert the flag, and confirm the test fails. Verify the mutation actually changed the file before trusting a "survivor".
- **A check whose two sides come from one source can never fail.** A fixture that echoes the value under test passes either way. Pin one side by hand.
- **A test naming an "every X", ordering or precedence guarantee must make every arm reachable in its own setup.** Enumerate the set, not one member.
- **Never mock the behavior the test exists to validate.** Exercise the real collaborator at least once.
- **Real filesystem only inside a per-test `mkdtemp` sandbox**, removed in the same test.
- **Never make a test wait by counting event-loop turns** or sleeping; anchor on a structural guarantee.
- **Fail loud.** Prefer a specific `assert.throws` or `assert.equal` over a catch that lets the test pass on error.
- **Assemble a secret-shaped fixture at runtime**, never as one source literal, because a secret scanner runs over the source.
