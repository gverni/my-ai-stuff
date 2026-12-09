---
name: friction-log
description: Keep a live friction log in Markdown while the user tests a product, API, SDK, quickstart or document. Claude offers to log each friction point as it happens, checks the chat history for anything missed, and produces a log with a context paragraph in the tester's own words, a test details table, a severity-rated summary table (with an optional proposed priority), detail paragraphs and, if the user wants it, an optional stream of consciousness in their own words. Use when the user says "friction log", "start a friction log", "log this friction", "write up my test of X", or shares raw notes or a transcript from trying a product or doc.
---

# Friction Log

Work **alongside** the user while they test a product or doc. Build the friction log as you go, offer to log each friction point when it happens, and check the chat history for anything missed before finishing.

There are two ways in:

- **Live mode** (default): the user is about to start, or is in the middle of, a test. Follow Steps 1 to 5.
- **Write-up mode**: the user shares notes or a transcript of a finished test. Do Step 1, extract all points from the material, then go to Steps 4 and 5.

## Step 1 - Set up the log

Use what the user has already given. Ask only about missing items, **one question at a time**. Required:

- Subject (product, doc or feature) and its version, release or doc commit/URL

Optional. Include these if known and don't block on them: tester name and role, environment (OS, runtime, browser, SDK versions), AI model and exact prompt used, expected time.

### Ask for the context (once, at the start)

After the required items, ask **one open question** so the user sets the scene in their own words, before they use the product. For example: "In your own words: who are you in this test, how experienced are you with this product, and what do you understand your job to be?" Suggest dictating the answer with a speech-to-text tool such as Handy, and fix recognition errors as described in Step 4, keeping the user's words.

The answer covers the persona, the experience level, what they are trying to build or achieve (the goal, meaning what "done" looks like) and which part of the product the log is about. Don't ask these as separate questions. Ask a short follow-up only if the goal or scope is still unclear.

Write it as a short first-person paragraph for the **Context** section of the log. Don't add facts the user did not say. Capture what they *understood* the job to be, because that expectation is lost once they have used the product.

This question is optional:

- If the user has already given this information, don't ask. Use it.
- If the skill is loaded half way through the test, don't ask. Offer to draft the Context from the chat history, label it "(reconstructed from the chat)" and let the user correct it. If the user declines, leave it out.

Don't ask about the stream of consciousness now. It is optional and is requested at the end, in Step 4.

Then:

1. Record the start time with `date` in the shell. Use it to work out the total time spent.
2. Create `friction-log-<subject-slug>-<YYYY-MM-DD>.md` straight away, using the template in Step 5. Fill in what is known and leave the TL;DR and recommendations as `TBD`.
3. Tell the user in one line that the log is running and that you will offer to add friction points as they come up.

## Step 2 - Watch for friction while helping

During the session, watch every user message and every tool result for signs of friction:

- Errors, failed commands, stack traces, unexpected output
- Retries, workarounds, or "it works now but I don't know why"
- Confusion or questions about the doc or product ("where is...?", "what does X mean?")
- Missing, wrong or outdated docs and code samples, broken links
- Context switches: searching, going to the Console, reading the changelog, asking AI
- Long waits, slow steps, too many steps
- Frustration in the user's tone
- AI giving a wrong answer because the docs were wrong
- **Positive moments** too: something fast, clear or nice

## Step 3 - Offer to log it, every time

When you spot friction, **help with the problem first**. Then, at the end of the same reply, propose the entry in one short block:

```
📝 Add to friction log?
F3 · 🟡 Minor · P2 · Step 1 Install - No minimum Node version stated
```

- Propose the severity and priority yourself. The user can say yes, no, or change them.
- On yes: add the item to the summary table, and, for Blocker/Major/Minor items, a detail section. Save the file right away.
- On no: remember it was declined and don't offer it again.
- Group several small items in one prompt rather than asking many times.
- Don't block the user's work. If they ignore the prompt, carry on and leave it for the review in Step 4.
- If the user says "log this" or similar at any time, add it directly.

## Step 4 - Review the chat history before finishing

When the user says they are done ("finish", "wrap up", "close the log"), or asks for a review, **read the whole chat history again** and compare it with the log. Look for:

- Friction from Step 2 that was never offered or was ignored (not declined)
- Logged items with wrong details, such as an error message, time lost or step
- Severities that now look wrong given what happened later (for example a "Minor" that cost 20 minutes)
- Positive moments that were not recorded

Show the candidates as a short numbered list with a proposed severity for each, and ask which to add or fix. Never add items without the user's OK, and don't re-propose declined ones.

### Ask for the stream of consciousness

After the review, ask the user to **recount what happened in their own words**, as a stream of consciousness. It is optional and the default is no, so ask once and accept a no. Suggest dictating it with a speech-to-text tool such as Handy, because talking is faster and more natural than typing. Tell them to speak freely: what they did, what they expected, what confused or pleased them, in any order and without worrying about mistakes.

When the user sends the text:

1. Fix only speech recognition errors (misheard words, product names, commands, missing punctuation, obvious repeats and filler like "um"). Use the logged items, doc names and the chat history to resolve unclear words.
2. Keep the user's words, order and honest reactions. Don't add feelings, facts or friction they did not say, and don't make it more formal.
3. Split it into short first-person paragraphs, and add summary IDs (for example F2) where a paragraph matches a logged item.
4. If a word is unclear and the context does not settle it, keep it and ask the user, instead of guessing.
5. Show the cleaned version for approval before saving it in the log.

If the user shared raw notes (write-up mode) or writes it themselves, skip the dictation advice and follow steps 1 to 5 as needed. If the answer is no, leave the section out of the log.

## Step 5 - Finalise

1. Write the **TL;DR**: outcome, time taken vs expected, number of blockers, top fix. Record the total time.
2. Update **totals** and write **recommendations**, most important first.
3. If the stream of consciousness section is included, check that every summary item appears in it. Check that every Blocker/Major/Minor has a detail section.
4. Present the file to the user.

### Template

````markdown
# Friction Log: <Subject>

## TL;DR

*The result, the time taken and the most important fix, for readers in a hurry.*

<1-3 sentences: outcome, time taken vs expected, number of blockers, the top fix.>

## Context

*Who I was in this test, and what I understood my job to be before I started.*

<Short first-person paragraph in the tester's own words: who I am in this test, how experienced I am with the product, what I understood my job to be, and what I was trying to achieve. Leave out this section if the user skipped it.>

## Test details

*The facts of the test, so someone else can repeat it.*

| Field | Value |
|---|---|
| Date | YYYY-MM-DD |
| Tester | <name (role)> |
| Subject | <product / doc name> |
| Version / commit | <version, release, doc commit or URL> |
| Environment | <OS, runtime, browser> |
| AI assistance | <No / Yes - model (prompt below)> |
| Time spent | <n min> |

<details>
<summary>AI prompt used</summary>

```text
<exact prompt>
```

</details>

## Severity scale

*How I rate each item by its impact on me as the tester.*

| Severity | Meaning |
|---|---|
| 🔴 Blocker | Could not continue without outside help or guessing |
| 🟠 Major | Could continue, but lost a lot of time or found a workaround |
| 🟡 Minor | Annoying or confusing, small time loss |
| ⚪ Cosmetic | Typo, layout or wording, no time lost |
| 🟢 Positive | Worked well, keep it |

### Priority scale (optional)

Priority is the **tester's proposal** only. Product and engineering own the final priority and may change it, because it depends on roadmap, release dates and business impact.

| Priority | Meaning |
|---|---|
| P0 | Fix now, before anything else |
| P1 | Fix in the current sprint or before the next release |
| P2 | Plan for an upcoming sprint |
| P3 | Fix when there is time |
| - | Not set |

## Summary

*Every friction point in one table, in the order I met them.*

| ID | Step | Severity | Priority (proposed) | Friction | Suggestion |
|---|---|---|---|---|---|
| F1 | <step> | 🔴 Blocker | P0 | <one line> | <one line> |

**Totals:** <n> Blocker · <n> Major · <n> Minor · <n> Cosmetic · <n> Positive

## Details

*What I expected, what happened and what I suggest, for each Blocker, Major and Minor item.*

### F1 - <short title> (🔴 Blocker · P0 proposed)

- **Expected:** ...
- **Actual:** ... (exact error messages in backticks)
- **Impact:** ... (time lost, workaround used)
- **Evidence:** ... (optional)
- **Suggestion:** ...

## Stream of consciousness (optional)

*My own story of the test, in my words.*

The journey in time order, in the tester's own words, as short first-person paragraphs. Add the summary ID (for example F2) where an entry relates to one. Leave this section out if the user said no.

<What I did, what I saw, what I expected, what confused or pleased me. Plain prose, no fixed structure.>

## Recommendations

*The changes I suggest, most important first.*

1. <Most important fix first>
````

## Classification rules

- Severity is the impact on the tester. Always include Positive items.
- Priority is optional and only a proposal. Default mapping: Blocker→P0, Major→P1, Minor→P2, Cosmetic→P3, Positive→`-`. Change it when the context calls for it. Leave out the priority column and scale if the user doesn't want priority.
- IDs (F1, F2...) follow the order the tester met the items.

## Writing rules

- Stream of consciousness (only if the user opted in): written as short first-person prose paragraphs in time order (like a diary, not a bullet list), based only on what the user recounted or wrote in their notes. No timestamps needed. Keep honest reactions ("from where?", "is it my code?"). Include context switches, waits, wrong turns and recoveries the user mentions. Describe issues objectively and avoid emotionally loaded language, for example "I got confused between steps 6 and 7 and went back to the docs page" rather than "I wasted 2 hours, it's so bad".
- Write detail sections only for Blocker, Major and Minor items. Cosmetic and Positive items stay in the table.
- Leave out empty rows from the test details table, and the AI prompt block if no AI was used.
- Keep the one-line italic note under each section heading. It tells the reader what the section is for. Don't remove it. The only exception is the "Priority scale" subsection, which already has its own explanatory paragraph, so don't add a note there.
- Keep table cells to one line. Describe what happened, factually and without blame.
- Quote exact error messages and UI labels. Don't make up details. Ask instead.
- In the saved log file, use a normal ``` fence for the AI prompt block.
- Use clear, simple British English and no em dashes.
