# Going forward

A working document: **what to improve in the process, what to build next, and
what to watch out for.** Written 2026-09-08, against v1.2.0.

Unlike [`CONTENT.md`](CONTENT.md) (the lesson inventory) and
[`CERTIFICATION-ROADMAP.md`](CERTIFICATION-ROADMAP.md) (the certification
catalog), this file is about **how the work gets done** — the authoring pipeline,
its gaps, and the decisions queued up. Prune items as they land.

---

## A. Where things stand

| | |
|---|---|
| Tracks registered | 6 (5 certifications + 1 intro course) |
| Lessons authored | 122 of 177 |
| **Lessons still to write** | **55** (31 GenAI · 24 GH-300) |
| Quality gate | `npm run check` — typecheck + lint + validate, enforced in CI |
| Module quizzes | 31/31 complete modules, 287 questions, generated from lesson checks |
| Authoring support | 3 skills, `docs/AUTHORING.md`, `docs/ARCHITECTURE.md`, content validator |

The foundations are in good shape. The three skills (`add-certification`,
`author-lesson`, `sync-content-docs`), the philosophy-aware validator, and a CI
job that actually runs the gate are more than most projects of this kind have.

**So the problem isn't missing tooling — it's the three places where the
existing tooling stops.** The remaining work is ~59 lessons of dense,
hand-written teaching data, and the pipeline is currently optimized for writing
*one lesson at a time* while hand-maintaining the docs that describe them.

---

## B. Process & tooling improvements

Ranked by leverage.

### B1. Generate `CONTENT.md` instead of maintaining it ⭐ highest leverage

`CONTENT.md` is ~469 lines of hand-maintained data that is **fully derivable**
from the typed content: statuses, card counts, check mixes, module weightings,
"N of M authored" totals. Every content change currently costs a manual doc edit
that can silently drift from the code.

**Do:** add `npm run inventory` that regenerates the tables between explicit
markers (keeping the hand-written prose above them), then wire it into
`npm run check` so a **stale `CONTENT.md` fails CI**.

**Why it matters:** it deletes an entire category of recurring work, removes the
main source of doc drift, and shrinks `sync-content-docs` to almost nothing —
right before we add 59 lessons on top of it.

### B2. Add a thin `CLAUDE.md` (~40 lines)

Skills only load when their description matches the request. A `CLAUDE.md` loads
**every session**. It should not duplicate `AUTHORING.md` — it should carry only
the always-true constraints that otherwise get re-derived, or violated before a
skill ever fires:

- Content is **typed data, never JSX**.
- `npm run check` before anything is "done" — and **warnings are failures here**,
  not noise. They encode the teaching philosophy.
- `CONTENT.md` / `CHANGELOG.md` / `README.md` are updated **in the same change**.
  (This rule currently lives only inside a skill someone has to remember to
  invoke.)
- **Data Analyst Associate was unparked and authored in full** (v1.6.0, 30/30).
  The remaining authoring backlog is GH-300 and the GenAI Engineer cert.
- Source material lives in `src_material/<provider>/`; content maps back to it.
- Pointers to the skills, rather than restating them.

### B3. Author by **module**, not by lesson

`author-lesson` is lesson-scoped, but lessons inside a module share vocabulary,
diagrams, and a narrative arc. Writing them one at a time causes repetition (the
same analogy re-explained across three lessons) and drift between neighbours.

**Do:** add an `author-module` skill that

1. reads the module's `planned()` entries,
2. **plans the arc across all 4–6 lessons first** — which concept lands where,
   which analogy is spent once, which diagram gets reused,
3. writes them in one pass, and
4. syncs docs once instead of six times.

**Related, cheap:** make the card-by-card **outline a reviewable checkpoint**.
It's the highest-value artifact per lesson and the cheapest thing to reject.
Today authoring goes straight to ~150 lines of finished cards.

### B4. Close the validator's correctness gaps

The validator handles structure and a couple of philosophy rules well. What it
can't catch today matters specifically because this is *exam-prep* content:

- **`mcq.examObjective` is unverified free text.** Nothing prevents a
  plausible-sounding but fabricated objective quote. There are **62** of these in
  the content today. Assert each appears in the cert's source material.
  *(See flag C2 — this needs normalization to work.)*
- **`module.examSections` is unverified too** — a typo silently breaks the
  exam-section mapping that the whole module structure is justified by.
- **Objective coverage report:** which exam-guide objectives have *zero* lessons
  or *zero* MCQs pointing at them. This answers "what do I build next"
  mechanically instead of by eyeballing tables.
- **Card-type diversity:** a lesson of 10 straight `concept` cards passes today —
  which is precisely what the teaching philosophy forbids.

### B4.5. Calibrate each authored module against representative exam questions

The Data Engineer Associate content maps well to the official outline and the
five retired official sample questions. A review of CertSafari's 35 free
exam-style questions found the same result at the level that matters most:
learners can derive the answer to the dominant scenario questions — selecting
compute, ingestion methods, Delta/Unity Catalog architecture, transformations,
Lakeflow Jobs, CI/CD, troubleshooting, and governance.

It also found a repeatable blind spot. Third-party banks test narrow,
version-sensitive operational details that an otherwise sound mental model
cannot derive: `COPY INTO` pattern filtering, Auto Loader schema hints, JDBC
`fetchsize`, aggregation salting, trigger overwrite/cooldown behavior, DAB
variable precedence, and specific Lakeflow Jobs/Pipelines semantics. Some are
in the official objectives; others are reasonable product-detail variants of
them.

**Do:** after authoring a module and before its docs are synced, compare a small,
representative set of current official and third-party questions with its cards.
For every question, record one outcome:

1. **Reasoning covered** — the lesson lets a learner derive the answer.
2. **Fact covered** — the answer needs precise recall and the lesson teaches the
   verified fact.
3. **Gap** — neither the reasoning nor the fact appears in the module.

Close a genuine gap with the smallest fitting teaching artifact: a scenario or
MCQ for a decision, and a source-backed flashcard or explicitly labelled
"exam-detail" card for an arbitrary operational fact. Save the source and date
in the module's research notes so the claim can be refreshed when Databricks
changes it. Do not turn lessons into a copied question bank.

**Why it matters:** this preserves the understanding-first product while making
exam readiness auditable. We can responsibly describe the course as a complete
preparation path only after this calibration pass; never promise a pass, because
live exams, product behavior, and a learner's hands-on experience vary.

### B5. Lesson scaffold generator (minor)

`npm run new-lesson <cert> <module> <id>` — writes the template file *and* swaps
the `planned()` call in the certification's `index.ts`. Removes boilerplate and
the "authored the lesson but forgot to wire it in" failure mode.

### B6. Optional: parallel authoring

A module's lessons could be fanned out to subagents for perhaps 3–4× wall-clock
throughput. **The risk is voice consistency**, which is a genuine cost in a
teaching product. Only worth reaching for *after* B3 exists to lock the arc down
first. Opt-in, not the default.

---

## C. Flags

### C1. No scraped documentation exists in this repo

Checked and confirmed: the working tree, full git history, all branches, and
stashes contain **no scraped Databricks documentation**.

- `src_material/` totals **72 KB / 1,337 lines** — five exam guides, nothing else.
- The largest blob ever committed (excluding `package-lock.json`) is **19 KB**.
- Nothing has ever been deleted from the repo; there are no other branches or
  stashes.

If such a scrape was produced, it lives **outside this repository**. Worth
locating: real product documentation would materially improve lesson accuracy
beyond what a ~100-line exam outline supports.

**Decision needed:** if the scrape is found, does it belong in-repo (large, and
it is someone else's copyrighted content) or as a local, gitignored reference?
Recommendation: **gitignored local reference**, cited but not vendored.

### C2. `src_material` is inconsistent, and PDF artifacts will break B4 — ✅ RESOLVED (v1.5.0)

*All five certifications now use `<provider>/<cert-id>/exam-guide.md`, and 185
ligature artifacts were stripped. B4 is unblocked. Original text below.*

#### Original

Two different conventions are in use:

| Cert | Path shape |
|---|---|
| Data Analyst / DE Associate / DE Professional | **extensionless file**, e.g. `src_material/databricks/databricks-certified-data-engineer-professional` |
| GenAI Engineer / GH-300 | folder containing `exam-guide.md` |

The three extensionless files are raw **PDF text dumps** and contain **159
ligature artifacts** (`ﬁ`, `ﬂ` — "Certiﬁed", "Lakeﬂow") across them; the two
newer `.md` guides are clean.

**Consequence:** verbatim `examObjective` matching (B4) will produce false
failures against these files. Normalize the ligatures and standardize on
`<cert>/exam-guide.md` **before** building the objective checker.

### C3. GH-300's source material is likely stale

Its exam guide states *"skills measured as of January 2026 (exam changed
significantly Jan 2026)."* It is now **September 2026**, and Copilot's surface
moves fast.

**Do not author Modules 2–8 against the captured outline.** Re-pull the official
skills-measured list first, or risk writing 24 lessons against a stale spec.

### C5. Terms used but never defined — and one missing lesson ⭐

Found while checking whether the content ever says what **Lakeflow** is. It did
not: the word appeared **51 times across 20 files** as a prefix — *Lakeflow
Jobs*, *Lakeflow Connect*, *Lakeflow pipelines* — and nothing defined the family.

Fixed in v1.4.0 with `src/content/glossary.ts`, a clickable in-app glossary, and
`npm run glossary` → `docs/GLOSSARY.md`. That report is now the tracker; work
from it rather than from this list.

**What it still says is open:**

1. ~~The Data Engineer Associate has no lesson on Lakeflow Pipelines.~~
   ✅ *done (v1.5.0) — Module E3, 15 cards.*
2. **10 `⚠️` forward references** — a term used a lesson or two before the one
   that introduces it. Mostly benign now that the popover exists, but each is
   worth a glance: some want a one-line gloss at first mention.
3. **The glossary covers 97 terms** (54 added by the Data Engineer Associate v2
   rebuild). Every future module should add its terms as it is authored (now in
   the loop, step 5).
5. **New terms exposed old gaps in other tracks.** Terms added for the DE
   Associate are also used, undefined, in earlier tracks: *job cluster* (Intro);
   *time travel*, *serverless compute*, *hive_metastore*, *service principal*
   (Data Analyst). The popover now defines them there, but each wants a one-line
   gloss at first mention — see `docs/GLOSSARY.md`.
4. **One certification still never says what *Databricks* is** — the GenAI Engineer
   Associate. Each certification has to stand on its own, so each needs its own
   orientation lesson (Data Engineer Associate got one in v1.5.0, Data Analyst
   Associate in v1.6.0). **→ Add one to GenAI when GA2 is authored.**

### C4. `databricks_mcp.log` sits in the working tree

Covered by `.gitignore` (`*.log`) so it isn't tracked — noted only as local
clutter.

---

## D. Content: what to build next

**Author the Databricks Certified Generative AI Engineer Associate, starting with
Module GA1 (Foundations), as a single whole-module batch.**

Why:

- It's the stated preference and Phase 1 of `CERTIFICATION-ROADMAP.md`.
- It's directly on the Databricks track that matches day-to-day work.
- **GA1 is the right entry point** because it's the primer: it establishes the
  voice and the reusable diagrams (embedding space, the retrieve-then-generate
  loop) that GA2–GA8 keep referring back to.
- Doing it as a module batch **pilots the B3 workflow**. If it works on 4
  lessons, it works for the remaining 55.

**Then GA4 (Building RAG Applications)** — Application Development is 30% of the
exam and GA4 is the spine the rest hangs off.

**GH-300 waits on C3.** Its source material needs refreshing before it deserves
more investment; that's an independent argument for doing GenAI first.

---

## E. Suggested order of work

- ~~**B2** — add `CLAUDE.md`~~ ✅ *done (v1.3.0), including the authoring loop.*
- ~~**D** — author GenAI Module GA1 as the pilot batch~~ ✅ *done (v1.3.0):
  4 lessons, 48 cards. The loop worked; documentation research caught three
  factual errors that memory alone would have shipped (see C5).*

- ~~**C5** — term tracking~~ ✅ *done (v1.4.0): glossary data, in-app popovers,
  `npm run glossary`, and the *Lakeflow* lesson that closes the biggest hole.*
- ~~**C2** — normalize `src_material`~~ ✅ *done (v1.5.0).*
- ~~**C5.1** — *Lakeflow Pipelines* for the DE Associate~~ ✅ *done (v1.5.0),
  along with the *What Databricks actually is* orientation lesson.*
- ~~**Intro course**~~ ✅ *done (v1.7.0): *Introduction to Data Engineering with
  Databricks*, 10 lessons. Not on the exam ladder — it is the orientation the
  ladder assumes. It also made `examFacts` optional, so a non-exam track no
  longer has to invent exam numbers.*
- ~~**Module quizzes**~~ ✅ *done (v1.8.0): practice/exam modes, a results screen
  that re-renders each question with what you picked, and a per-certification
  targeted review built from misses. Assembled from existing lesson checks — 175
  questions, all 31 complete modules covered — so no new content type and no
  authored bank was needed. The design doc is `docs/quiz-design.md`; §9 there
  lists what was deliberately left out.*

Remaining:

1. **B1** — generate `CONTENT.md`, wire into `check`. *(Stops the docs being
   manual work before 55 lessons land on top of them.)*
2. **B3** — promote the loop into an `author-module` skill. GA1 proved the
   workflow by hand; it is not yet codified.
3. **GA2** — continue the GenAI cert at *Designing GenAI Applications*, plus the
   orientation lesson it is missing.
4. **B4** — objective verification + coverage report. **Now unblocked** — C2 is done.
5. **C3** — refresh GH-300 source material, then resume it at Module 2.

**Queued on top of the quiz** (each is a clean follow-up, none is blocking):

- **Timed cert-wide mock exam.** The substrate is done — an attempt already owns
  its `questionIds`, so this is a different pool plus a clock.
- **`?card=` deep links** into the exact teaching card. Results currently link to
  the lesson, not the card. Note the hazard before starting: the card tracker
  marks whatever passes the viewport midpoint as viewed, so a *smooth* scroll to
  card 7 would mark cards 0–7 read and inflate progress. Jump, don't animate;
  gate the tracker until the jump lands.
- **Authored question banks** per module, layered on the generated pool.
  `ReviewRef` is already a real content type, which is the groundwork.
- **Quiz stats in `useStats.ts`**, and surfacing `useLessonStats.accuracy` —
  which is computed today and displayed nowhere. Phrase it "4/5 checks", not a
  score, so it reads as a teaching signal.
- **Option-order shuffling.** Verified safe (every option id is `a`–`d` in order
  and no content text references option letters) but it needs a positional-badge
  change in the most-used renderer for a marginal gain.

**Pre-existing, noticed while reviewing the quiz:** `ProgressContext` exposes
`resetAll`, `resetLesson` and `resetModuleQuiz`, and **no UI calls any of them**.
There is no way for a learner to clear progress. Worth a small settings surface,
and it needs a confirm dialog — nothing like one exists in the app yet.

**Also worth doing:** wire `npm run glossary` into `npm run check` so a new ❌
fails CI, the same way B1 proposes for `CONTENT.md`. Held back only until the
one known ❌ is cleared.

`B5`, `B6`, and the `C1` decision slot in opportunistically.

---

## F. What the GA1 pilot proved

Recorded because it justifies the research step's cost on every future module.

Three claims that would have been **written confidently and wrongly** from model
knowledge alone, all caught by targeted documentation lookups:

1. **Vector Search is now "Databricks AI Search."** The exam guide still says
   *Mosaic AI Vector Search*.
2. **There are four index types**, not the two the exam guide implies — Delta
   Sync (Databricks-computed), Delta Sync (self-managed), Direct Vector Access,
   and Full-Text Search.
3. **It uses HNSW with L2 distance, not cosine.** Cosine requires normalizing
   embeddings first. "Vector Search uses cosine similarity" is the intuitive
   answer and it is conditionally wrong — which made it a `mistake` card.

Also: Foundation Model APIs has **three** modes, not two (the guide omits
*AI Functions optimized models* for batch inference).

**Cost:** ~6 lookups for a 4-lesson module. Cheap, and non-optional — the
research step stays in the loop.

**Reassuring finding:** the 55 previously authored Data Engineer lessons have
**not** decayed. Zero "Delta Live Tables" references; Lakeflow naming already in
use throughout.
