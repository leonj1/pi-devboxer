# pi-devboxer

A [pi](https://pi.dev) extension that wraps the [DevBoxer](https://devboxer.com) CLI so the LLM can create, list, and pull DevBoxer tasks from inside a pi session.

## What you get

Three tools the LLM can call:

| Tool | Wraps | Purpose |
|---|---|---|
| `devboxer_create` | `devboxer create` | Dispatch a new task to DevBoxer (repo/branch/mode/model are optional) |
| `devboxer_list`   | `devboxer list`   | List tasks (auto-filtered to the current repo when inside a git checkout) |
| `devboxer_pull`   | `devboxer pull`   | Pull a task's session data locally by task id |

Plus one slash command for you:

- `/devboxer <message>` — create a task from the pi editor without going through the LLM.

## Prerequisites

```bash
npm install -g @devboxer/cli
devboxer auth          # one-time, opens a browser
```

Verify with `devboxer list` from a shell before installing the extension.

## Install

```bash
# global (recommended)
pi install git:github.com/leonj1/pi-devboxer

# or project-local (writes .pi/settings.json)
pi install -l git:github.com/leonj1/pi-devboxer

# pin to a tag
pi install git:github.com/leonj1/pi-devboxer@v0.1.0

# try it without installing
pi -e git:github.com/leonj1/pi-devboxer
```

After install, restart pi (or `/reload`). The new tools show up in `pi --list-tools` style listings and are available to the LLM automatically.

## Usage

Ask the LLM things like:

- "Spin off a DevBoxer task to fix the login bug."
- "What DevBoxer tasks are open on this repo?"
- "Pull task `abc123-def456` locally."

Or use the slash command directly:

```
/devboxer Fix the flaky auth tests
```

## Tool reference

### `devboxer_create`

| Parameter   | Type    | Notes |
|---|---|---|
| `message`   | string  | Required. Task description for the remote agent. |
| `repo`      | string  | `owner/repo`. Defaults to current git repo. |
| `branch`    | string  | Base branch. Defaults to current branch (falls back to `main`). |
| `newBranch` | boolean | Default `true`. Set `false` to use the existing branch. |
| `mode`      | enum    | `plan` or `execute` (default `execute`). |
| `model`     | enum    | One of the DevBoxer-supported models (opus, sonnet, gpt-5.x, gemini-3-pro, etc). |

### `devboxer_list`

No parameters. Returns the raw `devboxer list` output.

### `devboxer_pull`

| Parameter | Type   | Notes |
|---|---|---|
| `taskId`  | string | Required. The id segment from the task URL (e.g. `abc123-def456` from `https://devboxer.com/tasks/abc123-def456`). |

## Why not the DevBoxer MCP server?

DevBoxer ships an MCP server (`devboxer mcp`) for Claude Code, but pi doesn't currently load MCP servers. This extension wraps the CLI directly and exposes the same three operations as native pi tools, with proper abort/timeout behavior via `pi.exec`.

`devboxer auth` and `devboxer mcp` are intentionally not exposed as tools — `auth` requires a browser, and `mcp` is a long-running stdio server, neither of which fits a request/response tool.

## Updating

```bash
pi update git:github.com/leonj1/pi-devboxer
# or update everything
pi update --extensions
```

Pinned versions (with `@v0.1.0`) are skipped by `pi update` — bump them by reinstalling.

## Development

```bash
git clone https://github.com/leonj1/pi-devboxer
cd pi-devboxer
# point pi at the local checkout
pi install $(pwd)
```

Edit `extensions/devboxer.ts`, then run `/reload` inside pi to pick up changes.

## License

MIT
