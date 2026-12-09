---
paths:
  - ".claude-plugin/**"
  - "bin/**"
  - "README.md"
---

# Catalog rules (`.claude-plugin/**`, `bin/**`, `README.md`)

> Loads when you read or edit the catalog, the scripts that check and bump it, or the README plugin table. A wrong edit here breaks installs for every plugin user.

- **Never set `version` on an entry.** `plugin.json` owns it.
- **A pin is a tag and its full commit SHA.** For an annotated tag that is the peeled commit (`^{}`), not the tag object.
- **Sources are `url` or `git-subdir` with a full `https://github.com/` URL.** The `github` type and `owner/repo` shorthand clone over SSH and fail without a key. Test with `GIT_SSH_COMMAND=false bin/smoke-install.sh`.
- **Never rename a listed plugin.**
- **Pins change through the scripts, never by hand.** `node bin/bump-pins.mjs --apply` (optionally `--only owner/repo`) or the `Pins` workflow's `bin/bump-for-release.mjs` rewrite `ref`, `sha` and the description together; `node bin/check-catalog.mjs` confirms the result.
- **`bin/` imports only the Node standard library, never a package.**
