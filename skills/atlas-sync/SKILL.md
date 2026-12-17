---
name: atlas-sync
description: >
  Keep ~/atlas, a folder made only of symlinks that gives an organised view of the messy ~/dev
  folder, in sync with ~/dev. Finds dev folders with no link, broken links and real files created
  in atlas by mistake, proposes where each item goes, and changes links only after approval. Can
  also suggest a reorganisation of the categories. Use when the user types /atlas-sync, asks to
  sync, check, update, tidy or reorganise atlas, or mentions an atlas-check warning.
---

# Atlas sync

## What atlas is

- `~/dev` is the **real storage**. Folders in it never move and are never renamed, because moving
  a folder breaks its Claude sessions and its settings in `~/.claude.json`.
- `~/atlas` is a **view**. It contains only category folders and symlinks with absolute paths to
  items in `~/dev`. Changing a link costs nothing, so the view can be reorganised freely.
- `~/dev/_atlas` is the **admin folder**. It holds the `atlas-check` script and the `atlas-ignore`
  file. Claude runs from there, never from `~/atlas`.

The paths can be changed with the `ATLAS_DEV`, `ATLAS_DIR` and `ATLAS_IGNORE` environment
variables. The defaults are `~/dev`, `~/atlas` and `~/dev/_atlas/atlas-ignore`.

## Hard rules

1. **Never move, rename or delete anything in `~/dev`.** If something in dev looks wrong, tell the
   user and stop there.
2. **Never create real files in `~/atlas`.** Only category folders and symlinks. No CLAUDE.md, no
   README, no notes.
3. **Never `cd` into `~/atlas` to run commands that create files**, and never start Claude there.
4. **Always use absolute link targets**, for example `ln -s "$HOME/dev/owl-nest" "$HOME/atlas/demos/owl-nest"`.
5. **Change nothing until the user approves.** Collect the decisions first, then apply them together.
6. **Ask one question at a time**, with a recommended option first.
7. **Link whole top-level folders**, not subfolders, unless the user asks for a subfolder link.

## Step 1: run the check

```bash
"$HOME/dev/_atlas/atlas-check" --details
```

- Exit code `0`: tell the user that atlas is in sync. Then go to step 5 only if the user asked for a
  reorganisation. Otherwise stop.
- Exit code `1`: continue with step 2.
- Exit code `2`: setup problem (a folder is missing). Show the message and stop.

Also look at the current structure, so your proposals use the existing categories:

```bash
find "$HOME/atlas" -mindepth 1 -maxdepth 3 | sed "s#^$HOME/atlas/##" | sort
```

## Step 2: dev items with no link

For each item, first collect facts (read only):

- What is in it: `ls -A`, the first lines of `README.md` or `CLAUDE.md`.
- Git: the remote (`git -C <dir> remote get-url origin`), the last commit date and author, and
  whether the user (`gverni`) has commits.
- Size and last change date.
- Claude sessions: whether `~/.claude/projects/` has a folder for it. The folder name is the full
  path with `/` and `.` replaced by `-`, for example `-Users-gverni-dev-owl-nest`.

Then ask the user where it goes, one item at a time. Show the facts in one or two lines, and offer:

- the category that fits best (marked as recommended)
- one or two other categories
- **no link** (the name is then added to `~/dev/_atlas/atlas-ignore`)

Category hints, based on how the user has used them so far:

| Category | Holds |
|---|---|
| `docs` | link to the whole `~/dev/docs` work area |
| `projects/` | big ongoing work areas, for example `unified-api` |
| `blueprints/` | blueprint repos. Copies of one repo go in one folder: `main`, plus one link per copy (for example `deepak`, `node`, `wt`) |
| `workshops/` | workshops and hackathons |
| `demos/` | the user's own demos |
| `tools/` | tools the user uses, their own and their team's |
| `experiments/` | tests, playgrounds, explorations, almost empty folders |
| `borrowed/` | other people's repos that the user reviews, forks or helps with |
| `references/` | external repos the user only pulls and reads |

Signs of a copy of an existing repo: the same git remote, or a name with a suffix such as `-old`,
`-node`, `-wt` or a person's name. Propose grouping it with the original.

## Step 3: broken links

A broken link usually means the folder was deleted or renamed in dev. For each one:

- Look for a likely new location: an unlinked dev item with a similar name or the same git remote.
- Offer: point the link to the new location, or remove the link.

## Step 4: real files, empty folders and links outside dev

- **Real files in atlas**: something was created there by mistake. Show the path, its size and its
  content summary. Do not delete or move it. Explain the options and let the user decide: they may
  want to move it to `~/dev` and link it back. If they choose that, warn them first if
  `~/.claude/projects/` has a session folder for the atlas path, because moving it would hide
  those sessions.
- **Empty folders in atlas**: offer to remove them.
- **Links outside dev or with a relative path**: offer to recreate them with an absolute path into
  `~/dev`, or to remove them.

## Step 5: reorganisation suggestions (optional)

Only when the user asks, or when step 2 shows that a category is getting crowded. Suggest at most
three changes, each with the evidence, for example:

- an experiment with regular recent commits that the user now uses like a tool → move to `tools/`
- a category with more than about 15 links → split it into subfolders
- a borrowed repo where the user now makes most commits → move to `demos/` or `tools/`

Moving a link is free, so present these as small, easy changes.

## Step 6: apply and verify

1. Show the full list of changes as a short table (`action | atlas path | dev target`) and ask for
   approval.
2. Apply them with `mkdir -p` (for category folders), `ln -s` with absolute targets, `rm` **only on
   symlinks inside atlas** (check with `[ -L path ]` first), and `rmdir` for empty folders in atlas.
   Add "no link" items to `atlas-ignore`.
3. Run `atlas-check --details` again and show the result.
