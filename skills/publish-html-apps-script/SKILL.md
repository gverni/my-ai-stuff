---
name: publish-html-apps-script
description: Publish any HTML file (slide deck, page, single-file app) as a Google Apps Script web app whose URL never changes between releases. Scaffolds a clasp project and inlines local css/js/images into one file. Use when the user wants to publish, deploy, share, or host an HTML file on Apps Script.
---

# publish-html-apps-script

Publishes any HTML (`src/Index.html` + `src/Code.gs`) as an Apps Script web app using `@google/clasp` from npm. Each folder is its own independent clasp project with its own script ID, deployment ID and URL.

## Any HTML works, if it is one file

Apps Script serves one HTML string. Relative files (`style.css`, `app.js`, images, fonts) do not exist there. The scaffold's `--html` option (and `npm run inline -- <file>`) inlines them into `src/Index.html`. Remote URLs (CDNs, Google Fonts) are left as they are and work. It warns about missing files and links to other local pages (these will not work). Multi-page sites must be turned into one page first.

Known limits: the page runs inside a Google iframe, so `location.hash`/URL changes and some browser APIs (fullscreen, clipboard) can behave differently; very large files (over a few MB) may be slow.

## Hard rule: the URL must stay the same

The first `npm run release` creates a deployment and stores its ID in `.webapp-deployment.json`. Every later release redeploys **to that ID** (`clasp deploy --deploymentId <id>`), so the URL does not change.

- Never run a bare `clasp deploy` on an already-released deck: it creates a second deployment with a new URL.
- Never delete or ignore `.webapp-deployment.json`; keep it in git. If lost, recover the ID with `npx clasp deployments` and write `{"deploymentId": "<id>"}` back.
- Editing `appsscript.json` access settings and releasing again keeps the same URL.

## Scaffold workflow

1. **Ask the user** (use AskUserQuestion), unless they already stated the answers:
   - **Who can access the web app?** -> `access`
     - `MYSELF`: only the owner
     - `DOMAIN`: anyone in the owner's Google Workspace domain
     - `ANYONE`: anyone signed in to a Google account
     - `ANYONE_ANONYMOUS`: anyone, no sign-in
   - **Execute as?** -> `executeAs`
     - `USER_DEPLOYING`: runs as the owner (right for static slides; viewers need no authorization)
     - `USER_ACCESSING`: runs as each viewer (needs sign-in; invalid with `ANYONE_ANONYMOUS`)
   - **Time zone** (default `Europe/London`).
   - Recommend `DOMAIN` / `USER_DEPLOYING` for internal decks, `ANYONE_ANONYMOUS` / `USER_DEPLOYING` for public ones.
2. Find the source HTML file (ask the user if unclear). Do not edit it.
3. Run the script from this skill's folder (use its absolute path):
   ```bash
   node <skill-folder>/scaffold.mjs --dir <output-folder> --html <source.html> [--title "<Title>"] \
     --access <ACCESS> --execute-as <EXECUTE_AS> [--timezone <TZ>]
   ```
   It writes `package.json`, `scripts/`, `.gitignore`, `src/appsscript.json`, `src/Code.gs`, and `src/Index.html` (the inlined HTML). It never overwrites existing files. `--title` defaults to the HTML `<title>`. Read any warnings it prints and tell the user.
4. To refresh the page after the source changes: delete `src/Index.html` or run `npm run inline -- <source.html>`, then release.
5. In the deck folder: `npm install`, then `npm run login` (the user must do this; suggest `! npm run login` since it opens a browser).
6. Create the remote project once: `npx clasp create --type standalone --title "<Deck title>" --rootDir src` (or pass `--create` to the scaffold script). This writes `.clasp.json` with the script ID.
7. `npm run release`. Report the printed URL.

The Apps Script API must be enabled for the user's account (https://script.google.com/home/usersettings) or clasp calls will fail.

## Existing deck without scaffolding

If a deck already has `Index.html` and `Code.gs` in its root (a flat layout), do not move files unasked. Offer to restructure into `src/` and then scaffold.

## Everyday commands (in the deck folder)

| Command | Effect |
|---|---|
| `npm run inline -- <source.html>` | Rebuild `src/Index.html` from a source HTML file |
| `npm run push` | Upload code only (no new version) |
| `npm run release ["description"]` | Push and deploy to the stored deployment ID |
| `npm run urls` | Print the stable URL |
| `npm run open` | Open the project in the Apps Script editor |

Changing `access`/`executeAs` in `src/appsscript.json` takes effect on the next `npm run release`.
