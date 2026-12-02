# dsh-pstack

[pstack](https://github.com/cursor/plugins/tree/main/pstack) for [DeepSeek Harness](https://www.npmjs.com/package/@deepseek-ai/dsh) (`dsh`), built to work when an ACP client such as T3 Code or Zed starts `dsh`.

It gives DSH the official pstack skills, including `/poteto-mode`.

## How it works

- **Skills are official pstack, unmodified.** `skills/`, `agents/` and `docs/guide/` are copied from `cursor/plugins` at the commit in [`UPSTREAM`](UPSTREAM). Nothing in them is edited.
- **One file maps Cursor names to DSH tools.** pstack skills use Cursor tool names. [`harness/dsh.md`](harness/dsh.md) maps them to DSH's own tools, in the same way that pstack's `docs/harness/claude-code.md` does for Claude Code. A skill that you start with `/name` begins with a note that tells the model to read that file. From there the model reads other pstack skills straight from `skills/`.
- **The plugin only registers a skill provider.** Subagents run through DSH's `subagent` tool, so the plugin adds no tools, no web routes and no client code. It is written in TypeScript and checked against DSH's own types, and it has no runtime dependencies.
- **It never writes to stdout.** In DSH's `acp` profile, stdout carries the JSON-RPC stream to the ACP client, and one stray line breaks the session. A test checks this.

## Install

Pin a commit:

```sh
dsh plugin --profile acp add 'github:akriaueno/dsh-pstack#<commit>'
```

Use `--profile web` for the web profile. Start a new session, then type `/poteto-mode`.

Remove it with `dsh plugin --profile acp remove dsh-pstack`.

## Models

Every subagent runs on the same model as the session.

A model per pstack role is not tested. It needs DSH itself to allow model selection for subagents: `modelSelection` and `modelDiscovery` on the `tool-subagent` row, and a host setting that lists the allowed models. See the `@deepseek-ai/dsh-tool-subagent` README. With that in place, `/setup-pstack` writes the roles to `~/.dsh/pstack-models.md`.

## Limits

- Steps that need Cursor Automations, Bugbot or Cursor cloud agents are skipped. `harness/dsh.md` lists them.
- DSH's default subagent depth is 1, so a subagent cannot start its own subagents unless you raise `subagent.maxDepth`.
- The model applies the name mapping by reading `harness/dsh.md`. Nothing enforces it.

## Develop

The source is in `src/`. `lib/` is the build output and is committed, so `dsh plugin add github:...` needs no build step.

```sh
npm install
npm run check    # typecheck, build, test
```

Commit `lib/` together with `src/`. CI fails when they differ.

## Update pstack

```sh
scripts/sync-upstream.sh            # latest main of cursor/plugins
scripts/sync-upstream.sh <commit>   # a specific commit
npm run check
```

After a sync, compare `harness/dsh.md` with upstream's `docs/harness/claude-code.md` for new Cursor names.

## Credits

- **pstack** is by Lauren Tan (poteto). `skills/`, `agents/` and `docs/guide/` are copied unmodified from [cursor/plugins](https://github.com/cursor/plugins/tree/main/pstack).
- **`harness/dsh.md`** is adapted from pstack's `docs/harness/claude-code.md`. It keeps that file's structure and reuses parts of its text.
- **[pstack-dsh](https://github.com/aa2246740/pstack-dsh)** by aa2246740 is an earlier pstack port for DSH. This plugin's code was written separately and copies none of it, but reading that port showed how a DSH plugin registers a skill provider.

## License

MIT. The plugin code is under [`LICENSE`](LICENSE). pstack's skills, agents and guide, and the text that `harness/dsh.md` takes from pstack, are by Lauren Tan, under [`LICENSE.pstack`](LICENSE.pstack).
