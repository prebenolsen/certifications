import type { Card, Certification, DiagramSpec, Lesson, Module } from '@/types/content'

/**
 * How long a lesson or a course takes, calculated from the text on its cards.
 *
 * Nothing here is typed in by an author, so the time follows every content edit.
 * The three rates below are the only assumptions.
 */

/**
 * Average silent reading of English non-fiction is about 238 words per minute
 * (Brysbaert 2019). Technical text read in a second language is slower.
 */
const PROSE_WORDS_PER_MINUTE = 180
/** Code is studied, not skimmed. */
const CODE_WORDS_PER_MINUTE = 80
/** Time to think before answering a question, on top of reading the question. */
const SECONDS_TO_THINK_PER_QUESTION = 20

function countWords(texts: Array<string | null | undefined>): number {
  return texts.reduce<number>(
    // A token needs a letter or digit, so bullets, dashes and arrows are not words.
    (total, text) =>
      total + (text ?? '').split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length,
    0,
  )
}

function diagramTexts(spec: DiagramSpec): Array<string | null | undefined> {
  switch (spec.kind) {
    case 'flow':
      return [...spec.steps.flatMap((s) => [s.label, s.sublabel]), ...(spec.arrows ?? [])]
    case 'compare':
      return [spec.left, spec.right].flatMap((p) => [p.label, p.sublabel, ...p.items])
    case 'layers':
      return spec.layers.flatMap((l) => [l.label, l.sublabel])
  }
}

/** Everything the learner reads on a card, except code. */
function proseTexts(card: Card): Array<string | null | undefined> {
  switch (card.type) {
    case 'concept':
      return [card.title, card.body, ...(card.takeaways ?? [])]
    case 'analogy':
      return [card.title, card.body, ...(card.mapping ?? []).flatMap((m) => [m.from, m.to])]
    case 'diagram':
      return [card.title, card.caption, ...(card.spec ? diagramTexts(card.spec) : [])]
    case 'example':
      return [card.title, card.intro, card.explanation]
    case 'scenario':
      return [card.title, card.body, card.atWork]
    case 'mistake':
      return [card.title, card.myth, card.reality]
    case 'flashcard':
      return [card.front, card.back]
    case 'truefalse':
      return [card.statement, card.explanation]
    case 'mcq':
      return [
        card.question,
        ...card.options.map((o) => o.text),
        card.explanation,
        ...Object.values(card.optionFeedback ?? {}),
      ]
    case 'summary':
      return [card.title, ...card.points]
    case 'recap':
      return [card.title, ...card.points, card.closing]
  }
}

function cardMinutes(card: Card): number {
  const prose = countWords(proseTexts(card)) / PROSE_WORDS_PER_MINUTE
  const code =
    card.type === 'example' ? countWords([card.code?.content]) / CODE_WORDS_PER_MINUTE : 0
  const asksQuestion =
    card.type === 'mcq' || card.type === 'truefalse' || card.type === 'flashcard'
  return prose + code + (asksQuestion ? SECONDS_TO_THINK_PER_QUESTION / 60 : 0)
}

/** Whole minutes for one lesson. A planned lesson has no cards, so it is 0. */
export function lessonMinutes(lesson: Lesson): number {
  return Math.round(lesson.cards.reduce((total, card) => total + cardMinutes(card), 0))
}

/** Whole minutes for a module: the sum of the times shown per lesson. */
export function moduleMinutes(module: Pick<Module, 'lessons'>): number {
  return module.lessons.reduce((total, lesson) => total + lessonMinutes(lesson), 0)
}

/** Whole minutes for a course: the sum of the times shown per module. */
export function courseMinutes(cert: Certification): number {
  return cert.modules.reduce((total, module) => total + moduleMinutes(module), 0)
}

/** `45 min`, `7 h`, `7 h 20 min`. */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}
