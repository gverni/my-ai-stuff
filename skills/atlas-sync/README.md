# Atlas sync skill

A Claude Code skill that keeps `~/atlas` in sync with `~/dev`. `~/atlas` is an organised view of a messy `~/dev` folder, made only of symlinks grouped by category.

## Why

- **Moving folders breaks things:** Claude sessions are saved by folder path, so a moved folder loses its session history. Per-project settings in `~/.claude.json` and git worktrees also use absolute paths.
- **Folders change purpose:** an experiment often becomes a tool, so any real folder structure would force moves.
- **The fix:** `~/dev` stays as it is, and `~/atlas` gives the organised view. Moving a link costs nothing.
- **Sessions are safe:** Claude follows a symlink to the real folder, so a session started from an atlas link is saved under the real `~/dev` path, and `claude -c` resumes it from either path.

## What it does

- **Runs a check:** calls the read-only `atlas-check` script to find problems.
- **Places new projects:** for each `dev` item with no link, it collects facts (contents, git remote, last commit, Claude sessions) and asks where it goes, one item at a time. "No link" adds the item to an ignore file.
- **Fixes broken links:** it looks for the folder's likely new location and offers to point the link to it or remove the link.
- **Reports mistakes:** it reports real files and empty folders inside atlas, and links that point outside `dev`. It never deletes real files without asking.
- **Suggests a reorganisation (optional):** at most three changes, each with the evidence.
- **Changes nothing until you approve:** it shows all changes in a table, applies them, and runs the check again.

## Hard rules

- It never moves, renames or deletes anything in `~/dev`.
- It never creates real files in `~/atlas`, only category folders and symlinks with absolute paths.
- It never runs Claude inside `~/atlas`.

## How to use it

```bash
cd ~/dev/_atlas && claude
```

Then type `/atlas-sync`, or ask "sync atlas" or "suggest a reorganisation of atlas".

## Setup

The skill expects this layout:

| Path | What it is |
|---|---|
| `~/dev` | Real storage for projects |
| `~/atlas` | The view, with only category folders and symlinks |
| `~/dev/_atlas/atlas-check` | The read-only check script (not in this repo) |
| `~/dev/_atlas/atlas-ignore` | `dev` items that should have no link, one name per line |
| `~/dev/_atlas/.claude/skills/atlas-sync` | A symlink to this skill folder |

The skill is linked into `~/dev/_atlas` as a project skill, not installed in `~/.claude/skills`, so it is only available when Claude runs in that admin folder. The full description of the setup, including `atlas-check`, is in `~/dev/_atlas/README.md`.

Paths can be changed with the `ATLAS_DEV`, `ATLAS_DIR` and `ATLAS_IGNORE` environment variables.
