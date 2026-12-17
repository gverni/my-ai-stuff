---
name: atlassian
description: >
  Read and search Atlassian Cloud: Jira issues, Jira boards and sprints, JQL searches,
  Confluence pages and Confluence search. Handles first-time setup (site, email, API token)
  and stores the credentials safely. Use whenever the user shares a Jira or Confluence link
  (*.atlassian.net), mentions a ticket key like ABC-123, asks about a Jira board, sprint,
  backlog or ticket, asks to find tickets, or asks to search or read something in Confluence
  or the wiki.
---

# Atlassian (Jira + Confluence)

All calls go through one dependency-free Node script (Node 18+):

```bash
node <skill-dir>/scripts/atl.mjs <command> ...
```

`<skill-dir>` is the folder that contains this `SKILL.md` file. Below, `atl` means that full
command.

## Step 1: check the credentials first

Run `atl whoami` before anything else.

- Exit code `0`: credentials work. Go to step 3.
- Exit code `2` (`NOT_CONFIGURED`): do the onboarding in step 2.
- Exit code `3` (`AUTH_ERROR`) on `whoami`: the token is wrong or revoked. Do step 2 again.

## Step 2: onboarding (only when not configured)

You need three things: the **site** (for example `your-company.atlassian.net`, you can take it
from any link the user shared), the **email** of their Atlassian account, and an **API token**.

1. Ask for the site and email if you cannot see them in the conversation.
2. Check whether the user already has a token somewhere, for example a `.env` file in the
   project. Look at the variable **names** only (`sed 's/=.*/=<redacted>/' .env`). Never print
   the value.
3. If there is no token, tell the user to create one at
   https://id.atlassian.com/manage-profile/security/api-tokens with **"Create API token"**
   (not "Create API token with scopes", because scoped tokens need a different base URL).
4. Save the credentials in one of these ways:
   - **Token is in an env file** (you can run this yourself):
     ```bash
     set -a; source <path>/.env; set +a
     atl setup --site <site> --email <email> --token-env <VAR_NAME>
     ```
   - **Token is not stored anywhere yet**: ask the user to run this in their own terminal
     window. The command asks for the token with hidden input, so the token never appears in
     the chat:
     ```bash
     node <skill-dir>/scripts/atl.mjs setup --site <site> --email <email>
     ```
     Then run `atl whoami` to confirm.

`setup` checks the credentials against the API before it saves them. It writes them to
`~/.config/atlassian/credentials.json` with permission `600` (only the user can read it).
The env vars `ATLASSIAN_SITE`, `ATLASSIAN_EMAIL` and `ATLASSIAN_API_TOKEN` override the file,
and `ATLASSIAN_CONFIG` changes the file location.

**Token safety rules**
- Never echo, print, log or write the token into chat, files, commit messages or memory.
- Do not ask the user to paste the token into the chat. If they do it anyway, save it with
  `setup` through an env var and suggest that they rotate the token later.
- Auth is basic auth (email + token). A bearer token does not work with these tokens.

## Step 3: commands

| Need | Command |
|------|---------|
| Read a ticket (key or URL) | `atl issue ABC-123` (add `--comments` for comments) |
| Search tickets | `atl jql 'project = ABC AND text ~ "zoom"' --max 50` |
| List boards | `atl boards --project ABC` |
| Tickets on a board (ID or board URL) | `atl board 192` |
| Active sprint of a board | `atl board 192 --sprint` |
| Search Confluence (plain words) | `atl cf-search "release process" --space ENG` |
| Search Confluence with raw CQL | `atl cf-search 'title ~ "onboarding" AND space = ENG' --cql` |
| Read a Confluence page (ID or URL) | `atl page 123456` |
| Anything else (raw REST) | `atl api GET /rest/api/3/project/ABC` or `atl api GET /wiki/api/v2/spaces` |

Most commands accept `--json` for the full raw response.

## How to search well

- A question like "is there a ticket about X?" needs more than one search. Search the obvious
  word, then synonyms. For example, for "zoom on diagrams" also try `zoom*`, `pan`, `enlarge`,
  `lightbox`, `fullscreen`, and the diagram tool name.
- Use `text ~` for full-text search and `summary ~` for titles only. Wildcards like `diagram*`
  work.
- "The same board" or "this project" means the project key from the ticket the user shared
  earlier (for example `ABC` from `ABC-123`).
- If the results are close but not exact, read the description of the best candidates with
  `atl issue` before you answer.
- When you answer, say clearly whether you found a match. List the related tickets with key,
  status and one line about why each one matters.

## Writing to Jira or Confluence

This skill is mainly for reading. Before any `POST`, `PUT` or `DELETE` (comment, transition,
new ticket, page edit), show the user what you will send and wait for a clear yes. Jira
descriptions and comments in API v3 must use Atlassian Document Format (ADF), not plain text.

## Troubleshooting

- `HTTP 403` or `404` on one item but `whoami` works: the user has no permission on that
  project or space, or the key is wrong.
- `HTTP 410` on Jira search: an old endpoint. The script already uses `/rest/api/3/search/jql`.
- Confluence links in the form `/wiki/x/AbCd` (short links) have no page ID. Ask for the
  full URL, or search for the title with `cf-search`.
