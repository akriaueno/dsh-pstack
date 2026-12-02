# pstack in DeepSeek Harness

pstack skills use Cursor names. In DeepSeek Harness (DSH), read this file once per session, then map each Cursor name in a skill with the tables below. `<pstack>` means the folder that holds `skills/`, `agents/`, `docs/` and this `harness/` folder. If a Cursor field has no row, drop it and say so. Never pass a field the tool schema rejects. A profile can leave a tool out, so when a tool named here is not in your tool list, use the fallback in its row.

## Tools

| Cursor | DSH |
| --- | --- |
| `Task` | `subagent`. See Subagents. |
| `AskQuestion` | `ask_user_question`. Without it, ask in plain text. |
| Open a todolist, or copy steps into the todolist tool | `todo_write`. Without it, keep the list in your reply and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | `read` `<pstack>/skills/<name>/SKILL.md` and follow it. Do not call the `skill` tool for a pstack skill: almost all of them are for the user to start, so `skill` refuses them. When you tell the user to type it, write `/<name>`. |
| `Read`, `Write`, `StrReplace` | `read`, `write`, `edit` |
| `Grep`, `Glob` | `grep`, `glob`. Without them, `bash` with `rg`. |
| `Shell` | `bash` |
| `WebSearch`, `WebFetch` | `web_search`, `web_fetch` |

## Subagents

`subagent` takes `description`, `prompt`, and the optional `name` and `cwd`. It returns the child's name at once and never waits. The child's final answer arrives later as a completion notice.

Every child starts without this conversation and without this file. Start each child's prompt with this line, with the real path filled in:

`Read <pstack>/harness/dsh.md first. It maps the Cursor tool names in pstack skills to DSH tools.`

| Cursor | DSH |
| --- | --- |
| `subagent_type: generalPurpose` | A plain `subagent` call. |
| `subagent_type: poteto-agent` or `comment-sicko` | A `subagent` call whose prompt then says: `Read <pstack>/agents/<name>.md and work as that agent.` Ignore the `model:` and `is_background:` lines in that file. |
| `model` | See Models. |
| `readonly: true` | No field. Write "do not edit files" in the prompt, and check `git status` when the child finishes. |
| `readonly: false` | Omit. |
| `run_in_background: true` | Omit. Every child runs in the background. |
| `run_in_background: false` | Start the child, then call `wait_agent` until its completion notice arrives. Without `wait_agent`, end your step and continue when the notice arrives. |
| `resume` | `send_message` to the child's name. Without `send_message`, start a new child and paste the earlier result into its prompt. |
| `environment: "cloud"` | DSH has no cloud agents. Create a git worktree with `bash` (`git worktree add`), pass its path as `cwd`, and name the branch in the prompt. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Base the worktree on `<b>`. |
| `file_attachments` | List the paths in the prompt. |

DSH limits how deep subagents can nest, and the default depth is 1, so a child usually cannot start its own children. When `subagent` fails with a depth error, do that step yourself and say so.

## Models

By default a child runs on the same model as its parent. The `subagent` tool takes a model only when its schema has the `provider`, `model` and `reasoning_effort` fields.

| Cursor | DSH |
| --- | --- |
| Any model slug, when `subagent` has no `model` field | Omit it. The child inherits your model. Say so once per session, not on every call. |
| Any model slug, when `subagent` has the `model` field | Use the role's line in `pstack-models.md` (below). With no line for the role, omit the model fields. Never pass a Cursor slug. |
| `auto` or `inherit-parent` | Omit the model fields. |
| The `pstack-models.mdc` rule, `~/.cursor/rules/pstack-models.mdc` | `$DSH_HOME/pstack-models.md`, or `~/.dsh/pstack-models.md` when `DSH_HOME` is unset. DSH does not load it for you. When `subagent` has the `model` field, `read` it once per session before the first `subagent` call. Otherwise do not read it. A missing file means every role inherits. |
| A role value | `<provider> <model> <effort>`, such as `<provider> <model> high`, with a provider and model that `list_subagent_models` returned. Pass the three parts as `provider`, `model` and `reasoning_effort`. |

## setup-pstack

Follow its steps with these changes:

- Detect. Call `list_subagent_models`. If that tool is missing, or `subagent` has no `model` field, model selection is off in this profile. Then write nothing. Tell the user that every role inherits the session model, and that model selection for subagents is a DSH setting described in the `@deepseek-ai/dsh-tool-subagent` README.
- Detect, continued. If `list_subagent_models` returns only the session's own model, DSH allows no other model in this session. Then also write nothing and tell the user so.
- Defaults. The default slugs are Cursor's and do not exist in DSH. Offer the detected models and let the user choose. A role the user does not choose is `inherit-parent`.
- Write. Write `pstack-models.md` at the path in Models, with the comment lines, the `# budget` line, and one line per role. Overwrite the whole file. Never put the role lines in `AGENTS.md`.

## Paths

| Cursor | DSH |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.dsh/skills/`, `~/.dsh/skills/` |
| `~/.cursor/plugins/`, a search for `skills/poteto-mode/SKILL.md` under it | `<pstack>/skills/poteto-mode/SKILL.md`. Do not search. |
| `.cursor/rules/*.mdc`, always-applied rules | `AGENTS.md` in the project. The model file is the exception. See Models. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when that file exists. Read the local copy and never fetch it. Give the user the URL when they need a link. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | Use `session_search` and `session_trace` when the profile has them. Otherwise skip the step with the line below. |

## Cursor-only features

DSH has no Cursor Automations, Bugbot, Cursor cloud agents, or built-in PR tool. When a step needs one, put one line in your reply, `Skipped in DSH: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line.

| Cursor | DSH |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. |
| Bugbot | Bugbot comments on a GitHub PR are ordinary review threads, so triage them with the forge command that the step gives. Skip a step that starts, waits for, or configures Bugbot when the PR has no Bugbot check or comment. |
| Cursor cloud agents | `environment: "cloud"` maps to a worktree, as in Subagents. Skip a step that needs the cloud agent itself, such as its dashboard status. |
| A built-in PR tool | Use the forge command that the step gives, such as `gh pr create`. That is not a skip, so write no line. |
