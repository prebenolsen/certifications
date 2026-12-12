# Plain-English pass — brief for editors

## Goal

Make every lesson say the same things in **fewer, plainer words**. The learner is
Norwegian and reads English well. Idioms ("the catch", "pays off", "sweet spot")
are fine. Technical vocabulary stays exactly as it is. What costs this reader time
is **tangle and padding**, not vocabulary:

- one idea per sentence;
- at most **one aside** (bracket or dash) per sentence;
- no sentence over ~30 words — split it;
- no sentence the reader has to parse twice;
- cut words that carry no meaning ("in order to" → "to", "is able to" → "can",
  "that is" clauses that add nothing, "actually", "simply", "really");
- cut restatement: if the body already says it, the second sentence that says it
  again in other words goes. (Takeaways *are* deliberate summaries — keep them,
  but make each one short.)

Read `CLAUDE.md` → *How it should read* before starting.

## Hard constraints — breaking any of these is a failed edit

1. **No fact changes.** Numbers, defaults, limits, syntax, names, GA/Preview
   status, version notes — unchanged. If you think a fact is wrong, **do not fix
   it**; list it in your report.
2. **Code blocks (`code.content`) are untouched.**
3. **Card ids, card order, card types, and card count are unchanged.** MCQ
   `answer`, option ids, and `examObjective` are unchanged. Option text and
   `optionFeedback` may be tightened, but the right answer must stay right and
   every wrong answer must stay wrong for the same reason.
4. Markup: only `**bold**`, `*italic*`, `` `code` ``, `\n`. Keep the bolding of
   key terms.
5. Keep every term's first-mention gloss (a short "(…)" or "— …" definition the
   first time a term appears). Those are required by the glossary rule; you may
   reword them shorter, never drop them.
6. American spelling.
7. Do not touch `index.ts`, `src/content/glossary.ts`, or any docs.

## Process

1. Start with the sentences flagged for your lessons in
   `research/dense-sentences.md` (a heuristic list — use judgment, some are fine
   bullet lists).
2. Then read every prose field of each lesson top to bottom and trim. A 10–20%
   word reduction in prose is typical; a lesson that is already tight may change
   little. Never cut a fact to hit a number.
3. Verify: `npx tsc -b`, `npm run validate` (no warnings), and
   `npx eslint <your files> --max-warnings 0`.
4. Report: words before → after per lesson (`wc -w`), and any fact you suspect is
   wrong (not fixed).

## Example edits

Before: *It does **not** by itself let them read the data; someone with only
`MANAGE` on a table must still be granted `SELECT` (they can grant it to
themselves).*
After: *It does **not** grant read access. A holder of only `MANAGE` still needs
`SELECT`, though they can grant it to themselves.*

Before: *It filters by job name, run status, run ID, error code, run-as identity
and time window, and shows a Top 5 error types table, so a wave of identical
failures (an expired credential, a dropped table) is recognized as one problem
rather than twenty.*
After: *It filters by job name, status, run ID, error code, run-as identity and
time window. A Top 5 error types table groups identical failures, so twenty runs
that failed on one expired credential show up as one problem.*
