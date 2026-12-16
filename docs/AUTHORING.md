# Authoring guide

How to add certifications and lessons — with templates, so a new certification
is mostly *writing*, not engineering. Read [`ARCHITECTURE.md`](ARCHITECTURE.md)
first if you want the *why* behind the systems used here.

## The teaching philosophy (non-negotiable)

Every topic is taught the way a good teacher would:

1. **Intuition first, terminology second, details last.**
2. **One idea per card.** Prefer many small cards over one long one — the
   validator warns on walls of text.
3. For every concept, answer: *What is it? Why does it exist? When is it used?
   How does it work? What's the common misconception? How does it relate to
   things I already know?*
4. Use analogies, diagrams, scenarios, worked examples, and mistake cards —
   chosen per concept, not by formula.
5. Every interactive question ties back to an **official exam objective** and,
   where useful, a real day-at-work situation.

## Writing style

The philosophy above says *what* to teach. This says *how it reads*: like an
experienced engineer explaining something to another engineer — not
documentation read aloud. Direct, practical, technically accurate,
conversational without being casual, confident without being verbose.

**Maximum understanding per word.**

### The shape of an explanation

**Concept → explanation → example or analogy → certification takeaway.**

Not: concept → long explanation → unnecessary background → edge cases →
repetition.

Across a lesson that usually plays out as *what it is → why it matters → how it
works → an example or analogy where one helps → the certification takeaway*. Not
every lesson needs every part.

### Rules

- Get to the point. Short paragraphs.
- Simple, precise language over academic language.
- Plain English, fewest words. The reader is fluent in English but not a native
  speaker: idioms and full technical vocabulary are fine; tangled sentences are
  not. One idea per sentence, at most one aside (bracket or dash) per sentence.
  If a sentence passes 30 words, split it.
- Name the thing; don't write "it". Repeat the noun even when the context seems
  to make it obvious: "Dropping a managed table deletes the data", not "Dropping
  it deletes the data". The same goes for "this", "that", "they", and "them". A
  pronoun is fine only when its noun is in the same sentence and nothing else
  could be meant. This rule wins over "fewest words".
- Be verbose, but less is more. Leave nothing for the reader to guess: name every
  noun and give every number its unit ("$100", not "100"). Add the missing word,
  not a backstory.
- American spelling (`optimize`, `behavior`, `catalog`) — it matches the vendors'
  docs and the exams.
- Explain the important **why**, not just the definition.
- Introduce a concept where it is first mentioned, even when a later module
  teaches it in depth: one or two sentences on what it is, plus a pointer such as
  "Module 7 covers data governance in detail." A pointer alone is not enough. See
  *Introduce early, return later* in `CLAUDE.md`.
- Introduce terminology naturally, then use the correct term consistently.
- Say it once — no restating the same idea in different words, and no closing
  summary that repeats the card above it (that is what `recap` is for, as a
  checklist, not a re-explanation).
- Don't pad. Never add information to make a lesson longer.
- Don't explain the obvious. The reader is intelligent and has a data
  background; they are new to *this* platform's version of the idea, not to the
  field. (See the define/assume table in `CLAUDE.md`.)
- Avoid excessive "you", rhetorical questions, and marketing language.
- Never write: "In today's rapidly evolving technological landscape…", "It is
  important to note that…", "Let's dive into…".

### Examples

Use one when it makes the concept easier to grasp. Concrete, realistic, short,
and directly about the concept:

> Imagine a company receives millions of JSON files every day. A data lake can
> store these files cheaply without requiring them to be transformed first.

Not a long hypothetical with invented company detail.

### Analogies

Use one when it genuinely clarifies something abstract. It should map clearly to
the technical concept, be familiar and short, and state the mapping explicitly
(that is what the `mapping` field on an `analogy` card is for).

Don't force an analogy into every lesson. If it becomes more complicated than
the concept, abandon it.

### Depth

Prioritize, in order:

1. Core concept
2. Important distinctions
3. Practical use
4. Certification-relevant details
5. Common misconceptions

Deprioritize historical background, trivia, implementation detail, and edge
cases that aren't certification-relevant. Anything that wants its own
explanation belongs in its own lesson.

### Contrast what the exam confuses

Certification questions test the boundary between similar services. When two
concepts are commonly mixed up, put them side by side — a `compare` diagram, or
plain parallel sentences:

> **Data lake:** stores raw data in many formats.
> **Data warehouse:** stores structured, modeled data optimized for analytics.

### Length

**Completeness of understanding first, then economy.** The measure is learning
per word — *not* fewest words. A learner who finishes a lesson must be able to
answer every exam question on its topic and say *why*; a lesson that stays
short by leaving facts out has failed, however tidy it reads. Learner feedback
on the first versions was exactly this: "here is a small piece of data, I hope
it is not too much".

So: a lesson's prose usually reads in **3–8 minutes** (the time
shown in the app is higher, because it counts answering the checks; the app
calculates that time from the card text in `src/lib/courseTime.ts`). A big topic gets more cards, or a second lesson; never longer cards
holding two ideas. Length still follows the concept: if 300 words explains it,
use 300. What changes is the default direction of doubt — when unsure whether a
fact is exam-relevant, **teach it** (briefly) rather than cut it.

### The final test

Before writing a sentence: **if I removed this, would the reader lose
understanding, context, or certification-relevant knowledge?** If not, leave it
out.

## Adding a certification (checklist)

1. Drop the official exam guide into `src_material/<provider>/<cert-name>`.
2. Create `src/content/<provider>/<cert-id>/index.ts` exporting a
   `Certification`. Organize modules for **learning flow**, then map each back
   to the official exam sections via `examSections`.
3. Scaffold every lesson you plan to write with the `planned()` helper from
   `@/content/authoring` — the app shows them as "Coming soon".
4. Register the certification in `src/content/registry.ts` (one line).
5. Author lessons (below), flipping each to `status: 'complete'`.
6. Update `CONTENT.md`, `CHANGELOG.md`, and `README.md` in the same change.
7. Run `npm run check` (typecheck + lint + content validation).

Module notes:

- Module `status` is **derived** from its lessons — don't author it.
- Lesson ids must be unique **within the certification** (progress is stored
  per `certId/lessonId`). The validator enforces this.

## The lesson blueprint

A lesson is an ordered array of cards. The shape that works:

| # | Card | Job |
|---|------|-----|
| 1 | `scenario` (eyebrow: "Why this matters") | Hook — a concrete situation the learner recognizes |
| 2 | `analogy` | Anchor the new idea to something familiar |
| 3 | `concept` | The idea itself, plain language, with takeaways |
| 4 | `diagram` | A picture, when it teaches faster than words |
| 5 | `truefalse` / `mcq` | Quick check — catch the misconception early |
| … | more `concept` / `example` / `mistake` | One sub-idea at a time |
| n-2 | `mcq` (exam-style) | Realistic question tied to an exam objective |
| n-1 | `flashcard` | The one fact worth drilling |
| n | `recap` | Checklist of what they now understand + closing line |

10–15 cards ≈ 8–10 estimated minutes. Not every lesson needs every card type;
every complete lesson **does** need at least one interactive check and should
end with a `recap` (the validator warns otherwise).

### Picking the right card type

- `concept` — one idea explained. If you're writing "and also…", split it.
- `analogy` — comparison to daily life; use `mapping` pairs for explicit
  correspondences.
- `diagram` — see below; prefer an inline `spec`.
- `example` — worked code (SQL/Python) with an `explanation` of *why*.
- `scenario` — a day-at-work situation; `atWork` frames the practical stakes.
- `mistake` — a misconception stated (`myth`) then corrected (`reality`).
  Mine these from the exam's wrong answer options.
- `flashcard` — one drillable fact. Front is a question, back is short. After
  the learner reveals the back they self-grade recall ("I knew this" / "I didn't
  know this"); that result is tracked separately from quiz accuracy, so a
  flashcard's job is a clean recall prompt, not a trick question.
- `truefalse` — fast check of a single belief.
- `mcq` — exam-style; 4 options, `optionFeedback` explaining *each* wrong
  option, `examObjective` quoting the official outline.
- `summary` — mid-lesson consolidation for long lessons.
- `recap` — end-of-lesson checklist + a motivating `closing`.

### Your checks are also the module quiz

**Every `mcq` and `truefalse` card in a non-`planned` lesson is automatically a
question in that module's quiz**, and in the certification-wide review a learner
reaches after missing it. Nothing marks them up; the pool is assembled from the
content. Three consequences for how you write them:

- **The `explanation` is read out of lesson context.** On a results screen it
  appears next to the question with none of the cards that led up to it, so it
  has to stand alone. No "as we saw above", no "the diagram on the previous
  card". A quiz explanation that doesn't say *why* is just a scored gotcha.
- **Card ids are a stable interface now.** A learner's stored review record
  points at `lessonId` + `cardId`. Renaming a card id orphans that record — the
  review list falls back to a text snapshot and loses its link into the lesson.
  Rename a card id only when you mean to.
- **A `complete` module needs at least 3 interactive checks**, or `npm run
  validate` warns that the module has no quiz — and warnings are failures here.
  In practice one check per lesson clears it comfortably.

Set `reviewRefs` on a check that tests something taught **somewhere else** —
a `[{ lessonId, cardId, moduleId? }]` pointing at the card that actually teaches
the answer. Leave it off for the normal case, where the check sits in the lesson
that just explained it and its own position is the reference.

`optionFeedback` earns its place here specifically: it is what the learner reads
on the results screen when they want to know why the option they picked was
wrong.

### Text markup

Text fields support `**bold**`, `*italic*`, `` `code` ``, and `\n` line
breaks. Nothing else — no HTML, no links, no headings.

## Diagrams: use a spec, not a component

Most diagrams should be **data-driven**, declared inline on the card — no new
component, no registry edit:

```ts
// A pipeline (renders left→right, stacks on mobile):
{
  id: 'diagram-medallion',
  type: 'diagram',
  title: 'Bronze → Silver → Gold',
  spec: {
    kind: 'flow',
    steps: [
      { label: 'Bronze', sublabel: 'raw, as ingested', tone: 'warn' },
      { label: 'Silver', sublabel: 'cleaned, conformed', tone: 'accent' },
      { label: 'Gold', sublabel: 'business-ready', tone: 'good' },
    ],
    arrows: ['clean', 'aggregate'], // optional, length = steps - 1
  },
  caption: 'Each layer raises the data’s quality and usefulness.',
}

// A contrast ("X vs Y"):
spec: {
  kind: 'compare',
  left:  { label: 'Managed table', tone: 'brand',  items: ['Databricks owns files', 'DROP deletes data'] },
  right: { label: 'External table', tone: 'accent', items: ['You own files', 'DROP keeps data'] },
}

// Containment (outermost first):
spec: {
  kind: 'layers',
  layers: [
    { label: 'Catalog', tone: 'brand' },
    { label: 'Schema', tone: 'accent' },
    { label: 'Table', tone: 'neutral' },
  ],
}
```

Tones: `brand · accent · good · warn · bad · neutral`.

Only when a picture can't be expressed by these shapes, add a bespoke SVG
component under `src/components/diagrams/` and register it in
`diagrams/registry.tsx`, then reference it by `diagramId`.

## Lesson template

Copy into `src/content/<provider>/<cert-id>/lessons/<lesson-id>.ts`:

```ts
import type { Lesson } from '@/types/content'

/**
 * Lesson: <topic>.
 * Maps to exam Section <n> (<objective quote>).
 */
export const myTopicLesson: Lesson = {
  id: 'my-topic', // unique within the certification; used in URLs + progress
  title: 'A question or promise, not a chapter heading',
  summary: 'One line shown on the module page.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: '…',
      body: '…',
      atWork: '…',
    },
    {
      id: 'analogy',
      type: 'analogy',
      title: '…is like…',
      body: '…',
      mapping: [{ from: 'Familiar thing', to: 'Technical thing' }],
    },
    {
      id: 'concept-main',
      type: 'concept',
      title: '…',
      body: '…',
      takeaways: ['…', '…'],
    },
    {
      id: 'check',
      type: 'truefalse',
      statement: '…',
      answer: false,
      explanation: '…',
    },
    {
      id: 'mcq-exam',
      type: 'mcq',
      question: '…',
      options: [
        { id: 'a', text: '…' },
        { id: 'b', text: '…' },
        { id: 'c', text: '…' },
        { id: 'd', text: '…' },
      ],
      correct: ['b'],
      optionFeedback: { a: '…', b: '…', c: '…', d: '…' },
      explanation: '…',
      examObjective: '<quote from the official exam outline>',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now understand …',
      points: ['…', '…'],
      closing: 'One motivating line, pointing at what comes next.',
    },
  ],
}
```

Then add it to the module's `lessons` array in the certification's `index.ts`
(replacing its `planned()` placeholder).

## Quality gate

```bash
npm run check   # typecheck + lint + content validation
```

The validator (`scripts/validate-content.ts`) errors on structural problems
(duplicate ids, MCQ answers that aren't options, unregistered diagrams, empty
complete lessons) and warns on philosophy violations (walls of text, no
interactive check, missing recap). Fix warnings too — they're the point of the
platform.
