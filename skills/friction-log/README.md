# Friction log skill

A Claude Code skill that helps you write a friction log while you test a product, API, SDK, quickstart or document. Claude works alongside you, spots friction as it happens, and builds the log in Markdown.

This skill is heavily inspired by the Stripe friction log practice and the [friction logging toolkit](https://github.com/mikeb-stripe/friction-logging-toolkit/tree/main) by Mike Bifulco and Charlie Gerard. Many thanks to them for sharing it.

## What it does

- **Sets the scene:** asks you once, in your own words, who you are in the test, how experienced you are and what you understand your job to be.
- **Watches for friction:** looks at your messages and tool results for errors, retries, confusion, wrong docs, long waits and positive moments.
- **Offers to log each item:** after helping with the problem, Claude proposes an entry with a severity and an optional priority. You say yes, no or change it.
- **Reviews the chat at the end:** compares the whole conversation with the log and suggests items that were missed or rated wrongly.
- **Asks for a stream of consciousness (optional):** you recount the test in your own words. Dictation with a speech-to-text tool such as Handy works well, and Claude fixes recognition errors without changing your words.

## How to use it

1. Say "start a friction log" (or "friction log") at the start of your test.
2. Answer the setup questions, one at a time.
3. Do your test as normal. Accept or decline the logging prompts, or say "log this".
4. Say "wrap up" when you are done. Claude reviews the chat, asks for your stream of consciousness and finalises the file.

You can also share raw notes or a transcript of a finished test ("write-up mode"). If you load the skill half way through a test, Claude can draft the context from the chat history.

## Output

A file called `friction-log-<subject-slug>-<YYYY-MM-DD>.md` with these sections:

| Section | Content |
|---|---|
| TL;DR | Outcome, time taken, blockers, top fix, for readers in a hurry |
| Context | Your persona, experience and understanding of the job, in your words |
| Test details | Date, tester, subject, version, environment, AI use, time spent |
| Severity and priority scales | Blocker, Major, Minor, Cosmetic, Positive; P0 to P3 (optional) |
| Summary | One row per item, with totals |
| Details | Expected, actual, impact and suggestion for Blocker, Major and Minor items |
| Stream of consciousness | Optional, your story of the test in prose |
| Recommendations | Fixes, most important first |

## Differences from the Stripe template

- A severity scale and an optional proposed priority, in a summary table
- A TL;DR at the top
- A short italic note under each section title, saying what the section is for
- Claude offers to log items live and checks the chat history at the end
- Context and stream of consciousness are written from your own words, with speech recognition errors corrected
- No pros and cons lists or S/M/L size, because the summary table covers them

## Install

The skill lives in `~/.claude/skills/friction-log/`, so it is available in all your Claude Code sessions. The `SKILL.md` file holds the instructions Claude follows.
