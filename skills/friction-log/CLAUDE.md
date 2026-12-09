# Friction log skill: design notes

This folder holds the `friction-log` Claude Code skill. `SKILL.md` has the instructions Claude follows. `README.md` explains the skill to users. This file records why the skill is built this way, so a new session can continue the work.

The skill is heavily inspired by the Stripe friction log practice:

- Toolkit: https://github.com/mikeb-stripe/friction-logging-toolkit/tree/main
- Template: `friction-log-template.md` in that toolkit
- Guide: `how-we-use-friction-logs-at-stripe.md` in that toolkit

## Design decisions

- **Claude works alongside the tester.** It helps with the problem first, then offers to log the friction at the end of the same reply. The tester can say yes, no or change the severity.
- **Context is asked once, at the start.** It is one open question: who the tester is, how experienced they are and what they understand their job to be. It is asked at the start because the first understanding of the job is lost once the product has been used. It replaces separate "persona" and "goal" questions. It is skipped if the information was already given. If the skill is loaded half way through a test, Claude drafts the context from the chat and labels it "(reconstructed from the chat)".
- **Stream of consciousness is optional and asked at the end.** An agent cannot write the tester's raw reactions, and at the start there is nothing to write yet. At the end, Claude asks the tester to recount the test in their own words. Dictation with a speech-to-text tool such as Handy is suggested. Claude fixes only recognition errors, keeps the tester's words and shows the result for approval. The format is short first-person prose paragraphs, as in the Stripe example, with no timestamps.
- **The section is named "TL;DR", not "Bottom line".** It is a 1 to 3 sentence summary written at the end and placed at the top of the log. It is separate from the Context section, which sets the scene.
- **Each section has a one-line italic note under its title** that says what the section is for. The only exception is the "Priority scale" subsection, which already has its own explanatory paragraph.
- **Severity and priority.** Severity is the impact on the tester (Blocker, Major, Minor, Cosmetic, Positive). Priority (P0 to P3) is optional and is only the tester's proposal. Product and engineering own the final priority.
- **The chat history is reviewed before finishing.** Claude looks for friction that was never offered, wrong details, severities that look wrong in hindsight and missed positive moments. It never adds items without the tester's OK.
- **Not copied from the Stripe template:** the S/M/L size and the separate Pros and Cons lists. The summary table covers them.

## Rules for editing the skill

- Keep the skill generic. Do not add company names, internal tools, people or processes. This folder is in a public repository.
- Use clear, simple British English.
- Do not use em dashes. Use commas or a single hyphen.
- Keep the template in `SKILL.md` in sync with the sections listed in `README.md`.
- The `description` in the `SKILL.md` frontmatter must list what the skill produces and when to use it.
