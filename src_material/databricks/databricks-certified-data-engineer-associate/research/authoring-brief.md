# Authoring brief — DE Associate v2 rebuild (for module authors)

You are authoring one module of the **Databricks Certified Data Engineer
Associate** course in this repo (`C:\github\certifications`). The learner's own
words: the current course feels like *"here is a small piece of data, I hope it
is not too much"*. They want to **learn the most while reading the least** —
complete understanding, every exam-relevant fact and its *why*, analogies and
descriptive examples where they help, desktop- and mobile-friendly. More
reading is acceptable; thin content is not.

## Read first (in this order)

1. `CLAUDE.md` — non-negotiables, defining terms, how it should read.
2. `docs/AUTHORING.md` — card types, lesson blueprint, quiz rules, markup.
3. `src_material/.../research/course-plan.md` — **your module's section is your
   spec.** Every bullet in it must be taught in the named lesson.
4. `src/content/databricks/data-engineer-associate/lessons/how-spark-runs.ts` —
   **the reference lesson for v2 depth, tone and card shape.** Match it.
5. The verify files named in your task — **authoritative for every
   version-specific fact** (names, syntax, defaults, GA/Preview). They win over
   the transcript and over your memory. If something you want to say is not in
   them and you are not certain, either omit it, phrase it without the volatile
   detail, or verify it yourself against docs.databricks.com and add it (with
   URL) to the verify file under a heading `## Added by <module> author`.
6. The transcript notes named in your task (`transcript-partN.md`) — a
   **coverage checklist**: every exam-relevant fact there that belongs to your
   module must end up taught (correctly — their "Suspect" sections list the
   instructor's errors; do not repeat them). Exam tips the instructor gives
   ("this was on my exam") deserve a check card.
7. `src_material/.../exam-guide.md` — `examObjective` strings must be copied
   **verbatim** from its outline (normalize only whitespace/line breaks).

## What to produce

- For each lesson in your module: the full `Lesson` file under
  `src/content/databricks/data-engineer-associate/lessons/<id>.ts`.
  - **New lessons** currently hold a `planned()` stub — replace the whole file
    with a complete lesson, keeping the **same export name and lesson id**.
    Remove the `planned` import.
  - **Revised lessons**: keep the export name, lesson id, and **every existing
    card id** whose topic survives (ids are saved-review links). Rewrite card
    content freely, fix anything inaccurate, add new cards with new ids. Only
    delete a card if its premise is wrong and cannot be fixed.
- `status: 'complete'`, ends with a `recap`, has ≥1 `mcq` and usually a
  `truefalse` and `flashcard`. 12–22 cards is normal. `estimatedMinutes` ≈ 0.7 ×
  card count, rounded.
- Every `mcq`: 4 options, `optionFeedback` for **every** option, an
  `explanation` that stands alone out of lesson context, `examObjective` quoted
  verbatim. Make them exam-style: realistic scenario stems, plausible
  distractors drawn from real misconceptions, code-reading questions where the
  exam would show code (the exam is practical and shows a lot of SQL/PySpark).
- Text markup: only `**bold**`, `*italic*`, `` `code` ``, `\n`. No HTML, no
  links, no headings. **Any single text field ≤ 900 characters** (validator).
- Diagrams: inline `spec` (`flow` / `compare` / `layers`) only. Flow `arrows`
  length must equal steps − 1.
- Closing line of each recap points at the next lesson in the module order
  given in course-plan.md (last lesson of the module points at the next
  module's topic).

## How it should read (summary — CLAUDE.md is the source)

Engineer-to-engineer. Concept → explanation → example/analogy → exam takeaway.
Say it once. No "It is important to note", no "Let's dive in", no marketing, no
rhetorical questions, light on "you". Define every Databricks-specific term the
first time it appears **in this course** (assume a data engineer: SQL, joins,
clusters, Git, JSON, Parquet are known; Unity Catalog, volumes, DBU, Auto
Loader, etc. are not). When the exam confuses two things, put them side by side
(`compare` diagram or parallel sentences). When a product was renamed, teach the
current name and say the old one once ("formerly Delta Live Tables").

## Do NOT touch

`index.ts`, `src/content/glossary.ts`, any doc (`CONTENT.md`, `CHANGELOG.md`,
`README.md`, `docs/*`), other modules' lessons, or any other certification. The
lead author integrates those.

## Check your work

Run `npm run typecheck` and `npm run validate` from the repo root. Other authors
are editing other modules at the same time, so ignore errors/warnings in files
that are not yours; fix every one in yours. Warnings are failures here.

## Report

Write `src_material/.../research/author-report-<module-id>.md` containing:
1. Per lesson: card count, what was added/changed, card ids removed (should be
   rare, with reason).
2. **Glossary candidates**: proper nouns / distinctive platform phrases you
   introduced (term, aliases, one-to-two-sentence definition, the lesson id
   that properly teaches it, source URL if volatile). Only vendor/platform
   terms — see CLAUDE.md's define/assume table.
3. Transcript items you deliberately left out and why (e.g. wrong, legacy,
   belongs to another module).
4. Any fact you could not verify and how you handled it.

Then reply with a 5-line summary.
